import {Campaign,definition} from '../templates/web/campaign.mjs';
import {auditEconomy} from './economy-oracle.mjs';
import {reconcileCombat} from './combat-reconcile.mjs';
import {isDeepStrictEqual} from 'node:util';
const clone=structuredClone;
export class GameplayTransaction {
 #state; #receipts=new Map(); #busy=false;
 constructor(campaign=new Campaign()){this.#state=Campaign.restore(campaign.snapshot());}
 static hydrate(s){const g=new GameplayTransaction();if(!Array.isArray(s.receipts)||s.version!==s.receipts.length)throw Error("checkpoint receipts");g.#state=Campaign.hydrate(s.campaign);for(const [i,r] of s.receipts.entries()){if(r.version!==i+1||r.request.expectedVersion!==i||g.#receipts.has(r.request.id))throw Error("checkpoint receipt sequence");g.#receipts.set(r.request.id,clone(r));}if(!isDeepStrictEqual(g.snapshot(),s))throw Error("checkpoint mismatch");auditEconomy(definition,s.campaign.economy);return g;}
 fork(){const g=new GameplayTransaction();g.#state=this.#state.fork();g.#receipts=new Map(clone([...this.#receipts]));return g;}
 receipt(id){return clone(this.#receipts.get(id));}
 snapshot(){return {version:this.#receipts.size,campaign:this.#state.snapshot(),receipts:clone([...this.#receipts.values()])};}
 execute(request,{fault}={}){
 if(this.#busy)throw Error('reentrant transaction');
 const r=clone(request);if(!r||Object.keys(r).sort().join()!=='command,expectedVersion,id'||typeof r.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(r.id)||!Number.isSafeInteger(r.expectedVersion)||r.expectedVersion<0)throw Error('request');
 const prior=this.#receipts.get(r.id);if(prior){if(!isDeepStrictEqual(prior.request,r))throw Error('id conflict');return clone(prior);}
 if(r.expectedVersion!==this.#receipts.size)throw Error('version conflict');
 this.#busy=true;try{
 const inject=phase=>{if(fault===phase)throw Error('injected '+phase);};
 if(fault!==undefined&&!['prepare','execute','verify','commit'].includes(fault))throw Error('fault phase');
 const draft=this.#state.fork();inject('prepare');if(r.command?.kind==='tickBatch'){
 const c=r.command;if(Object.keys(c).sort().join()!=='inputs,kind'||!Array.isArray(c.inputs)||c.inputs.length<1||c.inputs.length>120)throw Error('batch shape');
 for(const input of c.inputs)draft.dispatch({kind:'tick',input});
 }else draft.dispatch(r.command);inject('execute');
 const s=draft.snapshot();auditEconomy(definition,s.economy);if(s.world.c.roster&&s.world.c.actionLedger)reconcileCombat(s.world);inject('verify');
 const receipt={request:r,version:r.expectedVersion+1};const next=new Map(this.#receipts);next.set(r.id,receipt);const result=clone(receipt);inject('commit');this.#state=draft;this.#receipts=next;return result;
 }finally{this.#busy=false;}
 }
}
