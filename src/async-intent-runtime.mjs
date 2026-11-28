import {AsyncInput} from './async-input.mjs';
import {CampaignV2} from './campaign-v2.mjs';
import {InputTimeline} from './input-timeline.mjs';
import {createHash} from 'node:crypto';
export const commitment=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
// Explicit asynchronous admission: no host filesystem operations. One group in flight.
export class AsyncIntentRuntime {
 constructor(dir,options={}){this.a=new AsyncInput(dir,options);this.busy=false;this.failed=false;}
 async open(){await this.a.ready();this.state=await this.a.call('recoverIntents');return structuredClone(this.state);}
 async submitGroup(rows){if(this.busy||this.failed||!this.state)throw Error('runtime unavailable');if(!Array.isArray(rows)||rows.length<1||rows.length>8)throw Error('group size');this.busy=true;try{rows=structuredClone(rows);const d=CampaignV2.hydrate(this.state.state.campaign),t=InputTimeline.restore(this.state.timeline);const expected=[];let version=this.state.state.version,seq=this.state.seq;for(const b of rows){if(!/^[\w-]{1,80}$/.test(b.id)||!Array.isArray(b.events)||b.events.length>4096||!Number.isInteger(b.count)||b.count<1||b.count>120)throw Error('batch');for(const e of b.events)t.push(e);for(let i=0;i<b.count;i++){const n=t.status().ticks+1;d.dispatch({kind:'tick',input:t.sample(n)});t.accept(n);}expected.push({id:b.id,version:++version,digest:commitment({seq:++seq,timeline:t.checkpoint(),state:{version,campaign:d.snapshot()}})});}const result=await this.a.call('submitIntents',rows,expected);if(commitment(result.state)!==expected.at(-1).digest||JSON.stringify(result.acks)!==JSON.stringify(expected))throw Error('commitment mismatch');this.state=result.state;return result;}catch(e){this.failed=true;throw e;}finally{this.busy=false;}}
 async close(){await this.a.close();}
}
