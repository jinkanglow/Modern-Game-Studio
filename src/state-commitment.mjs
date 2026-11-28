import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const parts=s=>({seq:s.seq,timeline:s.timeline,version:s.state.version,...Object.fromEntries(Object.entries(s.state.campaign).map(([k,v])=>['campaign:'+k,v]))});
export function componentCommitment(s){return hash(Object.entries(parts(s)).map(([k,v])=>[k,hash(v)]));}
export class CommitmentCache{#cache=new Map();update(s){const entries=Object.entries(parts(s)).map(([k,v])=>{let c=this.#cache.get(k);if(!c||!isDeepStrictEqual(c.value,v)){c={value:structuredClone(v),digest:hash(v)};this.#cache.set(k,c);}return [k,c.digest];});return hash(entries);}}
// Explicit dirty contract. Callers must mark every changed component; verify is a full oracle.
export class DirtyCommitment {
 #digests=new Map();
 update(s,dirty){const entries=Object.entries(parts(s));const keys=new Set(entries.map(([k])=>k));for(const k of this.#digests.keys())if(!keys.has(k))this.#digests.delete(k);for(const [k,v] of entries)if(!this.#digests.has(k)||dirty.has(k))this.#digests.set(k,hash(v));return hash(entries.map(([k])=>[k,this.#digests.get(k)]));}
 verify(s,root){if(componentCommitment(s)!==root)throw Error('dirty commitment mismatch');return root;}
}
