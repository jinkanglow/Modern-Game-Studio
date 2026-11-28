// Bounded adaptive batching. Age is a dispatch target, not a durability guarantee.
export class CommitScheduler {
 constructor({batch=4,maxGroup=4,maxAgeMs=50}={}){if(!Number.isInteger(batch)||batch<1||batch>120||!Number.isInteger(maxGroup)||maxGroup<1||maxGroup>64||!Number.isFinite(maxAgeMs)||maxAgeMs<=0)throw Error('scheduler policy');Object.assign(this,{batch,maxGroup,maxAgeMs,target:1});}
 observe({pending,roundTripMs}){if(!Number.isFinite(roundTripMs)||roundTripMs<0||!Number.isInteger(pending)||pending<0)throw Error('scheduler sample');this.target=pending>=this.batch&&roundTripMs>this.maxAgeMs/2?Math.min(this.maxGroup,this.target+1):Math.max(1,this.target-1);}
 due(count,age,barrier=false){return count>0&&(barrier||count>=this.batch*this.target||age>=this.maxAgeMs);}
 split(inputs,version,id){if(!inputs.length||inputs.length>this.batch*this.maxGroup)throw Error('group capacity');const rs=[];for(let i=0;i<inputs.length;i+=this.batch)rs.push({id:id+'-'+rs.length,expectedVersion:version+rs.length,command:{kind:'tickBatch',inputs:inputs.slice(i,i+this.batch)}});return rs;}
}
