import {AsyncPersistence} from './async-persistence.mjs';
import {CampaignV2} from './campaign-v2.mjs';
import {Campaign} from '../templates/web/campaign.mjs';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {performance} from 'node:perf_hooks';
export class AsyncSimulation {
 #dir; #backend; #store; #draft; #pending=[]; #request; #busy=false; #blocked=false; #closed=false; #limit; #age; #clock; #since;
 constructor(dir,{limit=30,maxAgeMs=500,clock=()=>performance.now(),backend="legacy"}={}){if(!Number.isInteger(limit)||limit<1||limit>120||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||typeof clock!=='function')throw Error('buffer policy');this.#dir=dir;this.#backend=backend;this.#limit=limit;this.#age=maxAgeMs;this.#clock=clock;this.#store=new AsyncPersistence(dir,{limit:1,backend});}
 async ready(){if(this.#closed)throw Error('closed');if(!this.#draft){const s=await this.#store.ready();this.#draft??=this.#hydrate(s.campaign);}return this.snapshot();}
 #hydrate(s){return this.#backend==="v2"?CampaignV2.hydrate(s):Campaign.hydrate(s);}
 #view(s){return this.#backend==="v2"?s.state:s;}
 snapshot(){return {durable:this.#store.snapshot(),speculative:this.#draft?.snapshot(),pending:this.#pending.length,inFlight:this.#busy,blocked:this.#blocked};}
 #admit(){if(this.#closed||!this.#draft||this.#blocked)throw Error('not ready or recover required');if(this.#busy)throw Error('backpressure');}
 #now(){const n=this.#clock();if(!Number.isFinite(n))throw Error('clock');return n;}
 input(input){this.#admit();const now=this.#now(),copy=structuredClone(input),before=this.#draft.snapshot(),draft=this.#draft.fork();draft.dispatch({kind:'tick',input:copy});if(!this.#pending.length)this.#since=now;this.#pending.push(copy);this.#draft=draft;const after=this.#view(draft.snapshot()),prior=this.#view(before);if(this.#pending.length>=this.#limit||now-this.#since>=this.#age||after.world.status!==prior.world.status||!isDeepStrictEqual(prior.economy,after.economy))return this.flush();return null;}
 poll(){this.#admit();return this.#pending.length&&this.#now()-this.#since>=this.#age?this.flush():null;}
 async #commit(id,command){this.#request={id,expectedVersion:this.#store.snapshot().version,command};try{const receipt=await this.#store.execute(this.#request);if(!isDeepStrictEqual(this.#store.snapshot().campaign,this.#draft.snapshot()))throw Error('speculative divergence');this.#pending=[];this.#request=undefined;return receipt;}catch(e){this.#blocked=true;throw e;}}
 async #flush(){if(!this.#pending.length)return null;return this.#commit(randomUUID(),{kind:'tickBatch',inputs:structuredClone(this.#pending)});}
 async flush(){this.#admit();this.#busy=true;try{return await this.#flush();}finally{this.#busy=false;}}
 async business(id,command){this.#admit();if(!['forge','buy','advance'].includes(command?.kind))throw Error('business command');const copy=structuredClone(command);this.#busy=true;try{await this.#flush();const draft=this.#draft.fork();draft.dispatch(copy);this.#draft=draft;return await this.#commit(id,copy);}finally{this.#busy=false;}}
 async recover(){if(this.#busy||this.#closed)throw Error('busy or closed');this.#busy=true;this.#blocked=true;try{await this.#store.abort();this.#store=new AsyncPersistence(this.#dir,{limit:1,backend:this.#backend});const s=await this.#store.ready();let receipt;if(this.#request){if(this.#backend==="v2"){if(s.version>=this.#request.expectedVersion+1){receipt=await this.#store.execute(this.#request);if(receipt.version!==this.#request.expectedVersion+1)throw Error('recovery version conflict');}}else receipt=s.receipts.find(r=>r.request.id===this.#request.id);}if(receipt&&!isDeepStrictEqual(receipt.request,this.#request))throw Error('recovery identity conflict');this.#draft=this.#hydrate(this.#store.snapshot().campaign);this.#pending=[];this.#request=undefined;this.#blocked=false;return {version:this.#store.snapshot().version,receipt};}finally{this.#busy=false;}}
 async close(){this.#admit();this.#busy=true;try{await this.#flush();await this.#store.close();this.#closed=true;}finally{this.#busy=false;}}
 async abort(){this.#closed=true;await this.#store.abort();}
}
