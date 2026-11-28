import {acquireManaged} from './storage-fence.mjs';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {acquireRuntimeLease} from './runtime-lease.mjs';
import {Worker} from 'node:worker_threads';
export class AsyncInput {
 #worker;#pending=new Map();#seq=0;#closed=false;#ready;#reject;#limit;#release;#deadline;#startup;#closing;
 constructor(dir,{limit=8,hz=60,scalable=false,incremental=false,timeoutMs=30000,managed=false,scopedAuthority=true,workerURL=new URL('./input-worker.mjs',import.meta.url)}={}){if(!Number.isSafeInteger(limit)||limit<1||limit>64)throw Error('queue limit');if(!Number.isSafeInteger(timeoutMs)||timeoutMs<100)throw Error("timeout");this.#deadline=timeoutMs;this.#limit=limit;const lease=managed||existsSync(join(dir,".managed-authority.json"))?acquireManaged(dir):{release:acquireRuntimeLease(dir)};this.#release=lease.release;try{this.#worker=new Worker(workerURL,{execArgv:[],workerData:{dir,token:lease.token,options:{hz,scalable,incremental,scopedAuthority}}});}catch(e){this.#release();throw e;}this.#ready=new Promise((resolve,reject)=>{this.#reject=reject;this.#worker.on('message',m=>{if(m.ready){clearTimeout(this.#startup);resolve(m.state);return;}const p=this.#pending.get(m.id);if(!p)return;this.#pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error)):p.resolve(m.result);});});this.#ready.catch(()=>{});this.#startup=setTimeout(()=>this.#abort(Error("worker startup timeout")),this.#deadline);this.#worker.on('error',e=>this.#fail(e));this.#worker.on('exit',()=>{this.#release();this.#fail(Error('input worker exited; outcome unknown'));});}
 #abort(e){this.#fail(e);void this.#worker.terminate().catch(()=>{});}
 #fail(e){clearTimeout(this.#startup);this.#closed=true;this.#reject(e);for(const p of this.#pending.values()){clearTimeout(p.timer);p.reject(e); }this.#pending.clear();}
 ready(){return this.#ready;}
 async call(method,...args){await this.#ready;if(this.#closed||this.#pending.size>=this.#limit)throw Error('input worker unavailable or full');if(Buffer.byteLength(JSON.stringify(args))>1024*1024)throw Error('input byte budget');const id=++this.#seq;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>this.#abort(Error("worker request timeout; outcome unknown")),this.#deadline);this.#pending.set(id,{resolve,reject,timer});try{this.#worker.postMessage({id,method,args});}catch(e){clearTimeout(timer);this.#pending.delete(id);reject(e);}});}
 submit(id,events,count){return this.call('submit',id,events,count);}
 business(request){return this.call("business",request);}
 snapshot(){return this.call('snapshot');}
 compact(){return this.call('compact');}
 close(){return this.#closing??=this.#close();}
 async #close(){try{if(!this.#closed&&this.#pending.size===0)await this.call("close");}finally{this.#fail(Error('input worker closed; outcome unknown'));await this.#worker.terminate();}}
}
