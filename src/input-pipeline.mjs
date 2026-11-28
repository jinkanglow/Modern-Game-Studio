import {CampaignV2} from './campaign-v2.mjs';
import {InputTimeline} from './input-timeline.mjs';
import {isDeepStrictEqual as equal} from 'node:util';
// Opt-in bounded speculative adapter. One exclusive AsyncInput owner; no legacy writers.
export class InputPipeline {
 #a; #draft; #timeline; #version; #queue=[]; #error; #limit; #busy=false; #peak=0; #lat=[]; #before; #ack;
 constructor(a,initial,{window=4,before=()=>{},ack=()=>{}}={}){if(!Number.isInteger(window)||window<1||window>8)throw Error('window');this.#a=a;this.#draft=CampaignV2.hydrate(initial.state.campaign);this.#timeline=initial.timeline;this.#version=initial.state.version;this.#limit=window;this.#before=before;this.#ack=ack;}
 get canInput(){if(this.#error)throw this.#error;return !this.#error&&!this.#busy&&this.#queue.length<this.#limit;}
 aiView(){return this.#draft.aiView();} marker(){return this.#draft.marker();} cursor(){return structuredClone(this.#timeline);}
 metrics(){return {peak:this.#peak,latencies:[...this.#lat],pending:this.#queue.length};}
 input(id,events,count){if(!this.canInput)return false;if(!Number.isInteger(count)||count<1||count>120||!Array.isArray(events)||events.length>4096)throw Error('batch');const t=InputTimeline.restore(this.#timeline),d=this.#draft.fork();for(const e of events)t.push(e);for(let i=0;i<count;i++){const n=t.status().ticks+1;d.dispatch({kind:'tick',input:t.sample(n)});t.accept(n);}const cursor=t.checkpoint(),version=this.#version+1;this.#before({id,events,count});const start=performance.now();const p=this.#a.submit(id,events,count).then(r=>{if(r.version!==version)throw Error('version mismatch');if(this.#error)throw this.#error;this.#ack(id);if(this.#lat.length===4096)this.#lat.shift();this.#lat.push(performance.now()-start);},e=>{throw e;}).catch(e=>{this.#error=e;});this.#queue.push(p);this.#peak=Math.max(this.#peak,this.#queue.length);p.finally(()=>{this.#queue.splice(this.#queue.indexOf(p),1);});this.#draft=d;this.#timeline=cursor;this.#version=version;return true;}
 async flush(){await Promise.all([...this.#queue]);if(this.#error)throw this.#error;const s=await this.#a.snapshot();if(s.state.version!==this.#version||!equal(s.state.campaign,this.#draft.snapshot())||!equal(s.timeline,this.#timeline))throw Error('state divergence');return s;}
 async business(id,command){if(this.#busy)throw Error('barrier busy');this.#busy=true;try{await this.flush();const d=this.#draft.fork();d.dispatch(command);const r=await this.#a.business({id,expectedVersion:this.#version,command});if(r.version!==this.#version+1)throw Error('business version');this.#version++;this.#draft=d;await this.flush();return r;}catch(e){this.#error=e;throw e;}finally{this.#busy=false;}}
}
