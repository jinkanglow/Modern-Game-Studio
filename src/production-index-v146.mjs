import {ExperimentLedger,hash} from './experiment-ledger.mjs';
import {existsSync} from 'node:fs';import {join} from 'node:path';
// Derived append-only index; caller holds exclusive storage ownership.
export class IncrementalProductionIndex extends ExperimentLedger {
 constructor(root){super(root,{});this.file=join(root,'.production-v146.root');}
 append(e,{fault}={}){const r=existsSync(this.file)?this.read(this.file):{head:null,pages:0,count:0,bytes:0,end:0,tail:[]};if(e.end<=r.end)return r;if(e.start!==r.end+1||!Number.isSafeInteger(e.end)||e.end<e.start||!Number.isSafeInteger(e.bytes)||e.bytes<0||! /^[a-f0-9]{64}$/.test(e.content))throw Error('incremental index range');r.tail.push(e);r.count++;r.bytes+=e.bytes;r.end=e.end;if(!Number.isSafeInteger(r.bytes)||!Number.isSafeInteger(r.count))throw Error('index overflow');if(r.tail.length===64){const page={previous:r.head,number:r.pages+1,records:r.tail};r.head=hash(page);this.write(join(this.root,`production-v146-${r.head}.json`),page);if(fault==='indexPage')process.kill(process.pid,'SIGKILL');r.pages++;r.tail=[];}this.write(this.file,r);if(fault==='indexRoot')process.kill(process.pid,'SIGKILL');return r;}
}
