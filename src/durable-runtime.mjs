import {CampaignV2} from './campaign-v2.mjs';
import {isDeepStrictEqual as equal} from 'node:util';
import {PendingRuntime} from './pending-runtime.mjs';
import {InputPipeline} from './input-pipeline.mjs';
import {DurableIntents} from './durable-intents.mjs';
import {AsyncInput} from './async-input.mjs';
// ACK retirement verifies version in InputPipeline; full state comparison at barriers.
export class DurableRuntime extends PendingRuntime {
 constructor(dir,options={}){super(dir,options);this.outbox=new DurableIntents(dir,this.limit);this.failed=false;}
 install(s){this.pipeline=new InputPipeline(this.authority,s,{window:this.limit,before:b=>this.outbox.append(b),ack:id=>this.outbox.retire(id)});}
 async open(){this.authority=new AsyncInput(this.dir,this.options);await this.authority.ready();for(const b of [...this.outbox.rows]){if(b.request)await this.authority.business(b.request);else await this.authority.submit(b.id,b.events,b.count);this.outbox.retire(b.id);}const s=await this.authority.snapshot();this.install(s);this.failed=false;return s;}
 input(id,events,count=1){if(this.busy||this.failed||this.outbox.rows.length>=this.limit)return false;if(this.outbox.rows.some(b=>b.id===id))throw Error('pending identity conflict');return this.pipeline.input(id,events,count);}
 async business(id,command,{fault}={}){if(this.busy||this.failed)throw Error('runtime unavailable');this.busy=true;try{const s=await this.pipeline.flush();const request={id,expectedVersion:s.state.version,command:structuredClone(command)};const draft=CampaignV2.hydrate(s.state.campaign);draft.dispatch(command);this.outbox.append({id,request});if(fault==='intent')process.kill(process.pid,'SIGKILL');const r=await this.authority.call("business",request,{fault});if(r.version!==request.expectedVersion+1)throw Error("business version");const next=await this.authority.snapshot();if(!equal(next.state.campaign,draft.snapshot())||!equal(next.timeline,s.timeline))throw Error("business divergence");this.install(next);this.outbox.retire(id);return r;}catch(e){this.failed=true;throw e;}finally{this.busy=false;}}
 async flush(){if(this.busy)throw Error("runtime busy");this.busy=true;try{return await this.pipeline.flush();}catch(e){this.failed=true;throw e;}finally{this.busy=false;}}
 async recover(){if(this.busy)throw Error('runtime busy');this.busy=true;try{await this.authority.close();return await this.open();}finally{this.busy=false;}}
}
