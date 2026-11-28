import {InputPipeline} from './input-pipeline.mjs';
import {DebtClock} from './host-stability.mjs';
import {AsyncInput} from './async-input.mjs';
// Host-resident pending intents survive worker replacement, not host process death.
export class PendingRuntime {
 constructor(dir,options={}){this.dir=dir;this.options=options;this.pending=[];this.clock=new DebtClock();this.busy=false;this.limit=options.window??4;}
 async open(){this.authority=new AsyncInput(this.dir,this.options);const s=await this.authority.ready();this.pipeline=new InputPipeline(this.authority,s,{window:this.limit});return s;}
 input(id,events,count=1){if(this.busy||this.pending.length>=this.limit)return false;const intent=structuredClone({id,events,count});if(!this.pipeline.input(id,events,count))return false;this.pending.push(intent);return true;}
 frame(now,next){return this.clock.frame(now,()=>{if(this.busy||this.pending.length>=this.limit||!this.pipeline.canInput)return false;const b=next(this.pipeline.cursor());if((b.count??1)!==1)throw Error("frame requires one tick");return this.input(b.id,b.events,1);});}
 async flush(){if(this.busy)throw Error('runtime busy');this.busy=true;try{const s=await this.pipeline.flush();this.pending=[];return s;}finally{this.busy=false;}}
 async business(id,command){await this.flush();this.busy=true;try{const s=await this.authority.snapshot();const request={id,expectedVersion:s.state.version,command:structuredClone(command)};this.pending.push({request});const r=await this.pipeline.business(id,command);this.pending=[];return r;}finally{this.busy=false;}}
 async recover(){if(this.busy)throw Error('runtime busy');this.busy=true;try{await this.authority.close();await this.open();for(const b of this.pending){if(b.request)await this.authority.business(b.request);else await this.authority.submit(b.id,b.events,b.count);}const s=await this.authority.snapshot();this.pipeline=new InputPipeline(this.authority,s,{window:this.limit});this.pending=[];return s;}finally{this.busy=false;}}
 async close(){await this.authority.close();}
}
