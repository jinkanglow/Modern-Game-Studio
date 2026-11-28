import {assertFence} from './storage-fence.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {renameSync,rmSync,statSync} from 'node:fs';
import {syncDir} from './segments.mjs';
// Derived index, rebuilt from verified authoritative receipts on every open.
export class ReceiptIndex {
 #db; #size=0; #path; #identity; #staging;
 constructor(dir,receipts=[],{staging=false}={}){
  assertFence(dir);const tmp=join(dir,`.receipts-${randomUUID()}.sqlite`),path=join(dir,'.receipts.sqlite');
  const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(tmp);
  try{db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE receipts(id TEXT PRIMARY KEY, version INTEGER UNIQUE NOT NULL, data TEXT NOT NULL); BEGIN');
   const put=db.prepare('INSERT INTO receipts VALUES(?,?,?)');for(const r of receipts){put.run(r.request.id,r.version,JSON.stringify(r));this.#size++;}db.exec('COMMIT');
  }catch(e){db.close();rmSync(tmp,{force:true});throw e;}db.close();
  if(staging){this.#staging=tmp;this.#path=path;this.#db=new DatabaseSync(tmp);this.#db.exec("BEGIN");}else{renameSync(tmp,path);syncDir(dir);this.#db=new DatabaseSync(path);this.#path=path;this.#identity=statSync(path);}
 }
 assertCurrent(){const s=statSync(this.#path);if(s.ino!==this.#identity.ino||s.dev!==this.#identity.dev)throw Error("stale receipt index; reopen v2");}
 get size(){return this.#size;}
 get(id){if(typeof id!=='string')return undefined;const r=this.#db.prepare('SELECT data FROM receipts WHERE id=?').get(id);return r?JSON.parse(r.data):undefined;}
 has(id){return this.get(id)!==undefined;}
 set(id,r){assertFence(join(this.#path,".."));this.#db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(id,r.version,JSON.stringify(r));this.#size++;}
 setMany(rows){assertFence(join(this.#path,".."));this.#db.exec('BEGIN');try{const put=this.#db.prepare('INSERT INTO receipts VALUES(?,?,?)');for(const r of rows)put.run(r.request.id,r.version,JSON.stringify(r));this.#db.exec('COMMIT');this.#size+=rows.length;}catch(e){this.#db.exec('ROLLBACK');throw e;}}
 *values(after=0){for(const r of this.#db.prepare('SELECT data FROM receipts WHERE version > ? ORDER BY version').iterate(after))yield JSON.parse(r.data);}
 publish(){assertFence(join(this.#path,".."));if(!this.#staging)throw Error("not staging");this.#db.exec("COMMIT");this.#db.close();renameSync(this.#staging,this.#path);this.#staging=undefined;syncDir(join(this.#path,".."));this.#db=new (require("node:sqlite").DatabaseSync)(this.#path);this.#identity=statSync(this.#path);}
 close(){this.#db.close();if(this.#staging){rmSync(this.#staging,{force:true});this.#staging=undefined;}}
}
