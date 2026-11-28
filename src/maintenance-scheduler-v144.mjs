import {ExperimentLedger,hash} from './experiment-ledger.mjs';
import {existsSync} from 'node:fs';import {join} from 'node:path';
// Single leased host; retries only idempotent maintenance operations.
export class MaintenanceScheduler extends ExperimentLedger {
 constructor(root,contract){super(root,contract);this.file=join(root,'maintenance-scheduler.json');this.s=existsSync(this.file)?this.read(this.file):{contract,phase:0,cycle:0,attempts:0};if(hash(this.s.contract)!==hash(contract)||!Number.isInteger(this.s.phase)||this.s.phase<0||this.s.phase>3)throw Error('scheduler contract');}
 async step(runtime,{budgetMs=10,estimateMs=5}={}){if(!Number.isFinite(budgetMs)||!Number.isFinite(estimateMs)||budgetMs<0||estimateMs<0)throw Error('budget');if(budgetMs<estimateMs)return {deferred:true,phase:this.s.phase};const start=performance.now(),phase=this.s.phase;this.s.attempts++;this.write(this.file,this.s);const opts=[{compactOnly:true},{auditOnly:true,maxBytes:65536},{authorizeOnly:true,verifiedOnly:true},{receiptOnly:true}][phase];const result=await runtime.maintain({...opts,skipCompact:phase!==0,profile:true});if(phase!==1||result.done){this.s.phase=(phase+1)%4;if(this.s.phase===0)this.s.cycle++;}this.write(this.file,this.s);const ms=performance.now()-start;return {phase,result,ms,overBudget:ms>budgetMs};}
}
