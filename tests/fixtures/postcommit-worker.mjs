import {parentPort} from 'node:worker_threads';
const send=parentPort.postMessage.bind(parentPort);let drop=null;
parentPort.on('message',m=>{if(m.method==='submit116')drop=m.id;});
parentPort.postMessage=(m,...args)=>{if(m.id===drop&&!m.error)return;return send(m,...args);};
await import('../../src/input-worker.mjs');
