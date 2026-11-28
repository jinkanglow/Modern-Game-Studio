import {openSync,closeSync,writeFileSync,readFileSync,fsyncSync,linkSync,unlinkSync,existsSync} from 'node:fs';import {join} from 'node:path';import {randomUUID,createHash} from 'node:crypto';import {withStorageLock} from './storage-lock.mjs';import {isDeepStrictEqual as equal} from 'node:util';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Single outstanding intent, local filesystem, explicit recovery by exclusive owner.
export class BusinessOutbox {
 constructor(dir){this.dir=dir;this.path=join(dir,'.business-intent.json');}
 sync(){const fd=openSync(this.dir,'r');try{fsyncSync(fd);}finally{closeSync(fd);}}
 read(){if(!existsSync(this.path))return null;const e=JSON.parse(readFileSync(this.path,'utf8'));if(e.digest!==hash(e.body)||e.body.schema!==1)throw Error('outbox integrity');return e.body.intent;}
 prepare(intent){return withStorageLock(this.dir,()=>{const prior=this.read();if(prior){if(!equal(prior,intent))throw Error('outbox occupied');return;}const body={schema:1,intent},tmp=join(this.dir,`.intent-${randomUUID()}`);const fd=openSync(tmp,'wx',0o600);try{writeFileSync(fd,JSON.stringify({body,digest:hash(body)}));fsyncSync(fd);}finally{closeSync(fd);}try{linkSync(tmp,this.path);this.sync();}finally{unlinkSync(tmp);}});}
 clear(intent){return withStorageLock(this.dir,()=>{if(!equal(this.read(),intent))throw Error('outbox mismatch');unlinkSync(this.path);this.sync();});}
}
