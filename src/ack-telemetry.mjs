// Bounded diagnostics: eviction is explicit, never silently qualifies incomplete evidence.
export class AckTelemetry {
 #rows=[]; #next=0; #count=0; #capacity;
 constructor(capacity=4096){if(!Number.isSafeInteger(capacity)||capacity<1||capacity>100000)throw Error('ACK capacity');this.#capacity=capacity;}
 push(row){this.#rows[this.#next]=structuredClone(row);this.#next=(this.#next+1)%this.#capacity;this.#count++;}
 snapshot(){const rows=this.#count<=this.#capacity?this.#rows:[...this.#rows.slice(this.#next),...this.#rows.slice(0,this.#next)];return structuredClone(rows);}
 status(){return {capacity:this.#capacity,total:this.#count,dropped:Math.max(0,this.#count-this.#capacity)};}
}
export function attribute(samples,acks){if(samples.length!==acks.length)throw Error('incomplete attribution');return samples.map((s,i)=>{const a=acks[i];if(a.ordinal!==i+1)throw Error('ordinal');const values={acceptance:s.acceptedAt-s.scheduled,postAcceptance:a.ackMs-s.acceptedAt};if(Object.values(values).some(v=>!Number.isFinite(v)||v<0))throw Error('time order');if(a.submittedAt!==undefined){values.queue=a.submittedAt-(s.attemptAt??s.acceptedAt);values.transportToAck=a.ackMs-a.submittedAt;if(values.queue<0||values.transportToAck<0||!Number.isFinite(values.queue)||!Number.isFinite(values.transportToAck))throw Error('phase order');}return {ordinal:a.ordinal,requestId:a.requestId,total:a.ackMs-s.scheduled,...values};});}
