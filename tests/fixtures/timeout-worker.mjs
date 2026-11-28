import {parentPort,workerData} from 'node:worker_threads';
if(workerData.options.hz!==1)parentPort.postMessage({ready:true,state:{}});
parentPort.on('message',m=>{if(m.method==='close')parentPort.postMessage({id:m.id,result:null});});
