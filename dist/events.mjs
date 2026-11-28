// Run-local, synchronous event journal. No subscriber can mutate stored records.
export class EventBus {
 #records=[]; #listeners=new Set(); #busy=false;
 constructor(capacity=100000){if(!Number.isSafeInteger(capacity)||capacity<1)throw Error('capacity');this.capacity=capacity;Object.freeze(this)}
 subscribe(fn){if(typeof fn!=='function')throw Error('listener');this.#listeners.add(fn);return ()=>this.#listeners.delete(fn)}
 publish(tick,type,data={}){if(this.#busy)throw Error('reentrant publish');if(!Number.isSafeInteger(tick)||tick<0||tick<(this.#records.at(-1)?.tick??0)||typeof type!=='string'||!type)throw Error('event order');if(this.#records.length>=this.capacity)throw Error('event capacity');const record=structuredClone({id:this.#records.length+1,tick,type,data});this.#records.push(record);const errors=[];this.#busy=true;try{for(const fn of [...this.#listeners])try{fn(structuredClone(record))}catch(e){errors.push(String(e))}}finally{this.#busy=false}return {id:record.id,errors}}
 snapshot(){return structuredClone(this.#records)}
}
export function assertEvents(records){let tick=0;for(let i=0;i<records.length;i++){const e=records[i];if(e.id!==i+1||!Number.isSafeInteger(e.tick)||e.tick<tick||typeof e.type!=='string'||!e.type)throw Error('event invariant');tick=e.tick}}
