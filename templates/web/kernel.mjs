// Deterministic, synchronous system scheduler. Registration is closed at compile.
export function compileSystems(systems){
 const byId=new Map(); for(const s of systems){if(typeof s.id!=='string'||!s.id||byId.has(s.id)||typeof s.run!=='function'||!Array.isArray(s.after??[]))throw Error('invalid system');byId.set(s.id,s)}
 const ordered=[],done=new Set(),visiting=new Set();function visit(id){if(done.has(id))return;if(visiting.has(id))throw Error('dependency cycle');const s=byId.get(id);if(!s)throw Error('missing system '+id);visiting.add(id);for(const dep of s.after??[])visit(dep);visiting.delete(id);done.add(id);ordered.push({id,run:s.run})}for(const id of byId.keys())visit(id);
 return Object.freeze({order:Object.freeze(ordered.map(s=>s.id)),step(state,input){for(const s of ordered)s.run(state,input);return state}})
}
export class World{
 #next=0;#entities=new Map();
 create(components={}){const id=this.#next++;this.#entities.set(id,new Map(Object.entries(structuredClone(components))));return id}
 get(id,key){return this.#entities.get(id)?.get(key)}
 set(id,key,value){if(!this.#entities.has(id))throw Error('unknown entity');this.#entities.get(id).set(key,structuredClone(value))}
 remove(id){return this.#entities.delete(id)}
 query(...keys){return [...this.#entities].filter(([,c])=>keys.every(k=>c.has(k))).map(([id])=>id)}
 snapshot(){return structuredClone([...this.#entities].map(([id,c])=>[id,Object.fromEntries(c)]))}
}
