import {parentPort,workerData} from 'node:worker_threads';
import {JournalV2} from './journal-v2.mjs';
import {Journal} from './journal.mjs';
import {injectedDelay,timelineDelay} from './latency-injection.mjs';
import {delta} from './state-replication.mjs';
const v2=workerData.backend==="v2";const journal=v2?new JournalV2(workerData.dir,{diskIndex:true}):new Journal(workerData.dir);const snapshot=()=>v2?journal.compactSnapshot():journal.snapshot();let state=snapshot();
parentPort.postMessage({type:'ready',state});
parentPort.on('message',({seq,request,group})=>{
 try {const trace={},start=performance.now(),delayMs=workerData.latencyProfile==="timeline"?timelineDelay(performance.timeOrigin+start-workerData.traceEpoch):injectedDelay(workerData.latencyProfile??"none",seq);if(delayMs)Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,delayMs);const receipt=group?journal.executeGroup(request):journal.execute(request,v2?{trace}:undefined),committed=performance.now(),next=snapshot(),end=performance.now();parentPort.postMessage({type:'ack',seq,receipt,phase:{requestId:group?request[0].id:request.id,kind:group?"group":request.command.kind,groupSize:group?request.length:1,workerStart:start,workerEnd:end,delayMs,trace,executeMs:committed-start,snapshotMs:end-committed},...(workerData.incremental&&!v2?{delta:delta(state,next)}:{state:next})});state=next;}
 catch(e){parentPort.postMessage({type:'failure',seq,error:e.message});}
});
