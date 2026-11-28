import {ExperimentLedger,hash} from './experiment-ledger.mjs';
import {existsSync,unlinkSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
// A committed evidence record is the progress publication. Pending intent is retained until that publication is durable.
export class CompactExperimentLedger extends ExperimentLedger {
 async open(runtime,state){
  if(!existsSync(this.path))this.write(this.path,{contract:this.contract,seq:0,state:hash(state),ticks:state.timeline.tick,wins:0,business:0,batches:0,head:null});
  this.progress=this.read(this.path);if(hash(this.progress.contract)!==hash(this.contract)||this.progress.seq!==0)throw Error('compact ledger genesis');
  for(const record of this.records()){this.progress=this.advance(record);}
  if(existsSync(this.pending)){const p=this.read(this.pending);if(p.seq===this.progress.seq){if(this.progress.head!==hash(p)||this.progress.state!==hash(state))throw Error('retired intent mismatch');}else{if(p.seq!==this.progress.seq+1||p.previous!==this.progress.head||p.before!==this.progress.state)throw Error('intent chain');state=await runtime.submit(p.rows);this.finish(p,state);}unlinkSync(this.pending);this.sync();}
  if(this.progress.state!==hash(state))throw Error('unbound state');return state;
 }
 *records(){let n=1;while(existsSync(join(this.root,`evidence-${n}.json`)))yield this.read(join(this.root,`evidence-${n++}.json`));if(readdirSync(this.root).filter(x=>/^evidence-\d+\.json$/.test(x)).length!==n-1)throw Error('evidence gap');}
 advance(record){const {after,...p}=record;const old=this.progress;if(p.seq!==old.seq+1||p.previous!==old.head||p.before!==old.state||!Array.isArray(p.rows)||!p.rows.length||!Number.isSafeInteger(p.version)||p.ticks<old.ticks||p.batches<old.batches||p.wins<old.wins||p.business<old.business||!/^[a-f0-9]{64}$/.test(after))throw Error('evidence chain');return {contract:this.contract,seq:p.seq,state:after,ticks:p.ticks,wins:p.wins,business:p.business,batches:p.batches,head:hash(p)};}
 finish(p,state){if(state.state.version!==p.version||state.timeline.tick!==p.ticks)throw Error('unexpected authority state');const record={...p,after:hash(state)},next=this.advance(record),path=join(this.root,`evidence-${p.seq}.json`);if(existsSync(path))throw Error('evidence already exists');this.write(path,record);this.progress=next;}
}
