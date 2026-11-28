import {performance,monitorEventLoopDelay,PerformanceObserver} from 'node:perf_hooks';
export class HostMonitor {
 #hist; #observer; #gc=[]; #dropped=0; #capacity; #start; #cpu; #elu;
 constructor(capacity=4096){if(!Number.isSafeInteger(capacity)||capacity<1||capacity>100000)throw Error('capacity');this.#capacity=capacity;this.#hist=monitorEventLoopDelay({resolution:10});this.#observer=new PerformanceObserver(list=>{for(const e of list.getEntries()){if(this.#gc.length===this.#capacity){this.#gc.shift();this.#dropped++;}this.#gc.push({start:e.startTime,end:e.startTime+e.duration,kind:e.detail.kind});}});this.#start=performance.now();this.#cpu=process.cpuUsage();this.#elu=performance.eventLoopUtilization();this.#observer.observe({entryTypes:['gc']});this.#hist.enable();}
 stop(){this.#hist.disable();this.#observer.disconnect();return {elapsed:performance.now()-this.#start,cpu:process.cpuUsage(this.#cpu),elu:performance.eventLoopUtilization(this.#elu),eventLoop:{count:this.#hist.count,p95Ms:this.#hist.count?this.#hist.percentile(95)/1e6:null,maxMs:this.#hist.count?this.#hist.max/1e6:null},gc:structuredClone(this.#gc),dropped:this.#dropped};}
}
export function debt(scheduled,attempt,accepted,ack,gc=[]){if(![scheduled,attempt,accepted,ack].every(Number.isFinite)||scheduled>attempt||attempt>accepted||accepted>ack)throw Error('time order');return {host:attempt-scheduled,acceptance:accepted-attempt,durable:ack-accepted,total:ack-scheduled,gcOverlap:gc.filter(e=>e.start<attempt&&e.end>scheduled).length};}
export function stall(ms){if(!Number.isFinite(ms)||ms<0||ms>3000)throw Error('stall');const start=performance.now();while(performance.now()-start<ms){}return {start,end:performance.now()};}
// Experimental lossless clock: bounded work per frame, never discards debt.
export class DebtClock {
 #last; #step; #cap; #debt=0; #ticks=0;
 constructor({hz=60,cap=5}={}){if(!Number.isFinite(hz)||hz<=0||hz>240||!Number.isInteger(cap)||cap<1||cap>120)throw Error('clock policy');this.#step=1000/hz;this.#cap=cap;}
 frame(now,accept){if(!Number.isFinite(now)||now<(this.#last??now))throw Error('clock');this.#debt+=now-(this.#last??now);this.#last=now;let n=0;while(n<this.#cap&&this.#debt+1e-9>=this.#step){if(accept()!==true)break;this.#debt=Math.max(0,this.#debt-this.#step);n++;this.#ticks++;}return n;}
 metrics(){return {ticks:this.#ticks,debtMs:this.#debt};}
}
