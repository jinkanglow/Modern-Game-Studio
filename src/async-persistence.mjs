import {Worker} from 'node:worker_threads';
import {isDeepStrictEqual} from 'node:util';
import {applyDelta,bytes} from './state-replication.mjs';
import {resolve} from 'node:path';
// Single in-flight request; bounded FIFO includes the in-flight request.
export class AsyncPersistence {
#backend; #phases=[]; #worker; #timer; #deadline; #budget; #queuedBytes=0; #receivedBytes=0; #queue=[]; #state; #limit; #seq=0; #failed; #closing=false; #ready; #resolveReady; #rejectReady;
 constructor(dir,{limit=4,deadlineMs=30000,maxQueueBytes=1048576,incremental=true,backend="legacy",latencyProfile="none",traceEpoch}={}){
  if(!["none","steady","burst","timeline"].includes(latencyProfile))throw Error("latency profile");if(latencyProfile==="timeline"&&!Number.isFinite(traceEpoch))throw Error("trace epoch");this.#backend=backend;if(!["legacy","v2"].includes(backend))throw Error("backend");
  if(!Number.isSafeInteger(limit)||limit<1||limit>120)throw Error('queue limit');
  if(!Number.isSafeInteger(deadlineMs)||deadlineMs<1||!Number.isSafeInteger(maxQueueBytes)||maxQueueBytes<1||typeof incremental!=='boolean')throw Error('transport policy');this.#deadline=deadlineMs;this.#budget=maxQueueBytes;this.#limit=limit;this.#ready=new Promise((a,b)=>{this.#resolveReady=a;this.#rejectReady=b});
  this.#ready.catch(()=>{});
  this.#worker=new Worker(new URL('./persistence-worker.mjs',import.meta.url),{workerData:{dir:resolve(dir),incremental,backend,latencyProfile,traceEpoch}});
  this.#arm();this.#worker.on('message',m=>this.#message(m));this.#worker.on('error',e=>this.#fail(e));this.#worker.on('exit',code=>{if(!this.#closing)this.#fail(Error(`worker exited ${code}`));});
 }
 ready(){return this.#ready.then(()=>this.snapshot());}
 snapshot(){return structuredClone(this.#state);}
 phaseMetrics(){return structuredClone(this.#phases);}
 get receivedBytes(){return this.#receivedBytes;}
 #arm(){clearTimeout(this.#timer);this.#timer=setTimeout(()=>{this.#fail(Error('worker deadline; outcome unknown'));void this.#worker.terminate();},this.#deadline);}
 get pending(){return this.#queue.length;}
 #fail(e){if(this.#failed)return;clearTimeout(this.#timer);this.#failed=e;this.#queuedBytes=0;this.#rejectReady(e);for(const q of this.#queue.splice(0))q.reject(e);}
 #message(m){const receivedAt=performance.now();if(this.#failed||this.#closing)return;clearTimeout(this.#timer);try{this.#receivedBytes+=bytes(m);if(m.delta)m.state=applyDelta(this.#state,m.delta);}catch(e){this.#fail(e);return;}if(m.type==='ready'&&!this.#state){this.#state=m.state;this.#resolveReady();this.#pump();return;}const q=this.#queue[0];if(!q||m.seq!==q.seq||m.type!=='ack'||!(q.group?Array.isArray(m.receipt)&&m.receipt.length===q.request.length&&m.receipt.every((r,i)=>isDeepStrictEqual(r.request,q.request[i])&&r.version===q.request[i].expectedVersion+1)&&m.state?.version>=m.receipt.at(-1).version:isDeepStrictEqual(m.receipt?.request,q.request)&&m.state?.version>=m.receipt.version)){this.#fail(Error(m.error??'worker protocol'));return;}this.#phases.push({seq:q.seq,...m.phase,sentAt:q.start,receivedAt,roundTripMs:performance.now()-q.start});if(this.#phases.length>2048)this.#phases.shift();this.#state=m.state;this.#queue.shift();this.#queuedBytes-=q.size;q.resolve(structuredClone(m.receipt));this.#pump();}
 #pump(){const q=this.#queue[0];if(!this.#state||!q||q.sent||this.#failed||this.#closing)return;q.sent=true;q.start=performance.now();this.#arm();try{this.#worker.postMessage({seq:q.seq,request:q.request,group:q.group});}catch(e){this.#fail(e);}}
 executeGroup(requests){if(this.#backend!=="v2"||!Array.isArray(requests)||requests.length<2||requests.length>64)return Promise.reject(Error("group protocol"));return this.#enqueue(requests,true);}
 execute(request){return this.#enqueue(request,false);}
 #enqueue(request,group){if(this.#failed||this.#closing)return Promise.reject(Error('worker unavailable; reopen'));if(this.#queue.length>=this.#limit)return Promise.reject(Error('backpressure'));let copy,size;try{copy=structuredClone(request);size=bytes(copy);if(this.#queuedBytes+size>this.#budget)throw Error('queue byte budget');}catch(e){return Promise.reject(e);}return new Promise((resolve,reject)=>{this.#queuedBytes+=size;this.#queue.push({size,seq:++this.#seq,request:copy,group,resolve,reject,sent:false});this.#pump();});}
 async close(){if(this.#queue.length)throw Error('pending requests');clearTimeout(this.#timer);this.#closing=true;this.#rejectReady(Error('closed'));await this.#worker.terminate();}
 // In-flight outcome is ambiguous; reopen and reconcile by stable request ID.
 async abort(){this.#fail(Error('worker aborted; outcome unknown'));this.#closing=true;await this.#worker.terminate();}
}
