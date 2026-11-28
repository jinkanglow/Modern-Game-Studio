import {dirname} from 'node:path';
import {assertFence} from './storage-fence.mjs';
import {DatabaseSync} from 'node:sqlite';
// Disposable derived index; authoritative records are replayed on startup.
export class InputIndex {
 #db;
 constructor(path,{restore=false}={}){this.path=path;assertFence(dirname(path));this.#db=new DatabaseSync(path);if(!restore)this.#db.exec('PRAGMA journal_mode=DELETE; DROP TABLE IF EXISTS identities; CREATE TABLE identities(id TEXT PRIMARY KEY, seq INTEGER UNIQUE, body TEXT NOT NULL)');}
 get size(){return this.#db.prepare('SELECT count(*) AS n FROM identities').get().n;}
 get(id){const r=this.#db.prepare('SELECT body FROM identities WHERE id=?').get(id);return r&&JSON.parse(r.body);}
 has(id){return !!this.get(id);}
 set(id,b){assertFence(dirname(this.path));this.#db.prepare('INSERT INTO identities VALUES(?,?,?)').run(id,b.seq,JSON.stringify(b));}
 at(seq){const r=this.#db.prepare('SELECT body FROM identities WHERE seq=?').get(seq);return r&&JSON.parse(r.body);}
 *values(){for(const r of this.#db.prepare('SELECT body FROM identities ORDER BY seq').iterate())yield JSON.parse(r.body);}
 backup(path){assertFence(dirname(this.path));assertFence(dirname(path));this.#db.prepare("VACUUM INTO ?").run(path);}
 close(){this.#db.close();}
}
