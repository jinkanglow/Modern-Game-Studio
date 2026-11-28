import {Economy} from './economy.mjs';
const valid=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,30}$/.test(x);
// Trusted caller supplies completed objective identities, never client-selected rewards.
export function loot(seed,table){if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!Array.isArray(table)||!table.length)throw Error('loot');let total=0;for(const r of table){if(!valid(r.resource)||!Number.isSafeInteger(r.amount)||r.amount<1||!Number.isSafeInteger(r.weight)||r.weight<1)throw Error('loot row');total+=r.weight;}if(total>0xffffffff)throw Error('weight total');let x=seed>>>0;const bound=Math.floor(4294967296/total)*total;do{x=(Math.imul(x,1664525)+1013904223)>>>0;}while(x>=bound);let n=x%total;for(const r of table){if(n<r.weight)return {resource:r.resource,amount:r.amount};n-=r.weight;}}
export function level(xp,thresholds){if(!Number.isSafeInteger(xp)||xp<0||!Array.isArray(thresholds)||thresholds[0]!==0||thresholds.some((n,i)=>!Number.isSafeInteger(n)||n<0||(i&&n<=thresholds[i-1])))throw Error('progression');return thresholds.filter(n=>n<=xp).length;}
export function restoreEconomy(def,snapshot){const e=new Economy(def);if(!snapshot||!Array.isArray(snapshot.ledger)||snapshot.ledger.length>100000)throw Error('snapshot');for(const r of snapshot.ledger){if(e.execute(r.command).status!=='COMMITTED')throw Error('duplicate record');}if(JSON.stringify(e.snapshot())!==JSON.stringify(snapshot))throw Error('snapshot mismatch');return e;}
export class Rewards{
 #economy; #rules; #eligible=new Set();
 constructor(economy,rules){this.#economy=economy;this.#rules=new Map();for(const r of rules){if(!valid(r.id)||this.#rules.has(r.id)||!valid(r.resource)||!Number.isSafeInteger(r.amount)||r.amount<1)throw Error('reward rule');this.#rules.set(r.id,structuredClone(r));}}
 qualify(account,objective){if(!valid(account)||!this.#rules.has(objective))throw Error('eligibility');this.#eligible.add(`${account}:${objective}`);}
 claim(account,objective){if(!this.#eligible.has(`${account}:${objective}`))throw Error('not eligible');const r=this.#rules.get(objective);return this.#economy.execute({id:`reward_${account.length}_${account}_${objective}`,kind:'mint',account,resource:r.resource,amount:r.amount});}
}
