import {CommitScheduler} from './commit-scheduler.mjs';
export const policies=['single','fixed','adaptive','workload'];
// Deadline is a dispatch target, not a durable ACK guarantee.
export class WorkloadScheduler extends CommitScheduler {
 constructor(options){super(options);this.policy=options.policy;if(!policies.includes(this.policy))throw Error('commit policy');this.arrival=1000/60;this.service=0;this.last=undefined;}
 arrivalAt(t){if(!Number.isFinite(t)||this.last!==undefined&&t<this.last)throw Error('arrival clock');if(this.last!==undefined)this.arrival=.8*this.arrival+.2*(t-this.last);this.last=t;}
 observe(sample){super.observe(sample);this.service=.8*this.service+.2*sample.roundTripMs;}
 due(count,age,barrier=false){if(!count)return false;if(barrier||age>=this.maxAgeMs)return true;if(this.policy==='single')return count>=this.batch;if(this.policy==='fixed')return count>=this.batch*this.maxGroup;if(this.policy==='adaptive')return super.due(count,age);const slack=Math.max(0,this.maxAgeMs-age-this.service);const target=Math.min(this.batch*this.maxGroup,Math.max(this.batch, count+Math.floor(slack/Math.max(1,this.arrival))));return count>=target;}
 split(inputs,version,id){if(this.policy!=='workload')return super.split(inputs,version,id);if(!inputs.length||inputs.length>this.batch*this.maxGroup)throw Error('group capacity');const size=Math.min(120,this.batch*this.maxGroup);return [{id:id+'-0',expectedVersion:version,command:{kind:'tickBatch',inputs:inputs.slice(0,size)}},...Array.from({length:Math.ceil(inputs.length/size)-1},(_,i)=>({id:id+'-'+(i+1),expectedVersion:version+i+1,command:{kind:'tickBatch',inputs:inputs.slice((i+1)*size,(i+2)*size)}}))];}
}
