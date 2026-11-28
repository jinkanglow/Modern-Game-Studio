import {assertFence} from './storage-fence.mjs';
import {openSync,closeSync,fsyncSync,writeFileSync,renameSync,readFileSync,existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Single host owner required. Atomic bounded outbox; local Linux filesystem.
export class DurableIntents {
 constructor(dir,limit=4){assertFence(dir);this.dir=join(dir,'.pending-v114');mkdirSync(this.dir,{recursive:true});this.path=join(this.dir,'outbox.json');this.limit=limit;this.rows=[];if(existsSync(this.path)){const {body,sha}=JSON.parse(readFileSync(this.path,'utf8'));if(digest(body)!==sha||body.schema!==1||!Array.isArray(body.rows)||body.rows.length>limit)throw Error('outbox integrity');this.rows=body.rows;}}
 save(rows){assertFence(this.dir);if(rows.length>this.limit)throw Error('outbox capacity');const body={schema:1,rows:structuredClone(rows)},tmp=join(this.dir,randomUUID()+'.tmp');const fd=openSync(tmp,'wx',0o600);try{writeFileSync(fd,JSON.stringify({body,sha:digest(body)}));fsyncSync(fd);}finally{closeSync(fd);}renameSync(tmp,this.path);const d=openSync(this.dir,'r');try{fsyncSync(d);}finally{closeSync(d);}this.rows=body.rows;}
 append(row){this.save([...this.rows,row]);}
 retire(id){if(this.rows[0]?.id!==id)throw Error('outbox order');this.save(this.rows.slice(1));}
}
