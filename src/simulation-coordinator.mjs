import {Journal} from './journal.mjs';
import {Campaign} from '../templates/web/campaign.mjs';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {performance} from 'node:perf_hooks';
// Synchronous, caller-driven scheduler. Unacknowledged inputs are volatile.
export class SimulationCoordinator {
 #dir; #journal; #draft; #pending=[]; #request; #failed=false; #limit; #age; #since; #clock;
 constructor(dir,{limit=30,maxAgeMs=500,clock=()=>performance.now()}={}){if(!Number.isInteger(limit)||limit<1||limit>120||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||typeof clock!=='function')throw Error('buffer policy');this.#dir=dir;this.#limit=limit;this.#age=maxAgeMs;this.#clock=clock;this.#journal=new Journal(dir);this.#draft=Campaign.hydrate(this.#journal.snapshot().campaign);}
 snapshot(){return {durable:this.#journal.snapshot(),speculative:this.#draft.snapshot(),pending:this.#pending.length,blocked:this.#failed};}
 #ready(){if(this.#failed)throw Error('recover required');}
 input(input){this.#ready();if(this.#pending.length>=this.#limit)throw Error('backpressure');const now=this.#clock();if(!Number.isFinite(now))throw Error('clock');const before=this.#draft.snapshot();const draft=this.#draft.fork();draft.dispatch({kind:'tick',input});if(!this.#pending.length)this.#since=now;this.#pending.push(structuredClone(input));this.#draft=draft;const after=draft.snapshot();if(after.world.status!==before.world.status||!isDeepStrictEqual(before.economy,after.economy)||this.#pending.length>=this.#limit)return this.flush();return this.poll();}
 poll(){this.#ready();const now=this.#clock();if(!Number.isFinite(now))throw Error('clock');return this.#pending.length&&now-this.#since>=this.#age?this.flush():null;}
 flush(){this.#ready();if(!this.#pending.length)return null;this.#request={id:randomUUID(),expectedVersion:this.#journal.snapshot().version,command:{kind:'tickBatch',inputs:structuredClone(this.#pending)}};return this.#commit();}
 #commit(){try{const receipt=this.#journal.execute(this.#request);if(!isDeepStrictEqual(this.#journal.snapshot().campaign,this.#draft.snapshot()))throw Error('speculative divergence');this.#pending=[];this.#request=undefined;return receipt;}catch(e){this.#failed=true;throw e;}}
 business(id,command){this.#ready();if(!['forge','buy','advance'].includes(command?.kind))throw Error('business command');this.flush();const draft=this.#draft.fork();draft.dispatch(command);this.#request={id,expectedVersion:this.#journal.snapshot().version,command:structuredClone(command)};this.#draft=draft;return this.#commit();}
 // Explicitly abandon volatile state; durable journal decides ambiguous outcomes.
 recover(){const journal=new Journal(this.#dir);const state=journal.snapshot();const receipt=this.#request?state.receipts.find(r=>r.request.id===this.#request.id):undefined;if(receipt&&!isDeepStrictEqual(receipt.request,this.#request))throw Error('recovery identity conflict');this.#journal=journal;this.#draft=Campaign.hydrate(state.campaign);this.#pending=[];this.#request=undefined;this.#failed=false;return {receipt:structuredClone(receipt),version:state.version};}
}
