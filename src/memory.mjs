import {PerformanceObserver,performance} from 'node:perf_hooks';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {EntityStore} from '../templates/web/data-store.mjs';
import {queue} from '../templates/web/spatial.mjs';
import {describe} from '../templates/web/performance.mjs';
import {createHash} from 'node:crypto';
export async function measure(mode,n=5000,rounds=120){
 if(!['object','linear','indexed'].includes(mode)||!Number.isSafeInteger(n)||n<1||n>20000||!Number.isSafeInteger(rounds)||rounds<1||rounds>1000)throw Error('workload');
 const gc=[];const observer=new PerformanceObserver(list=>{for(const e of list.getEntries())gc.push(e.duration);});observer.observe({entryTypes:['gc']});
 try{const before=process.memoryUsage(),start=performance.now(),items=Array.from({length:n},(_,id)=>({id,x:id*17%997/10,y:id*31%991/10,r:.3,layer:id%2})),store=mode==='object'?null:new EntityStore(n,8,mode==='indexed');if(store)for(const i of items)store.upsert(i);const build=performance.now()-start, times=[],hash=createHash('sha256'),out=[];let peak=process.memoryUsage().heapUsed;const initialKeys=store?.keyBuilds??0;
 for(let j=0;j<rounds+30;j++){const t=performance.now();for(let k=0;k<Math.ceil(n*.01);k++){const i=items[(j*Math.ceil(n*.01)+k)%n];i.x=(i.x+.17)%100;store?.upsert(i);}const results=[];for(let k=0;k<8;k++){const c={x:(j+k*11)%90,y:(j*3+k*7)%90,vw:10,vh:10};results.push(store?[...store.query(c,mode,out).ids]:queue(c,items).map(i=>i.id));}if(j>=30)times.push(performance.now()-t);hash.update(JSON.stringify(results));peak=Math.max(peak,process.memoryUsage().heapUsed);if(j%10===0)await new Promise(r=>setImmediate(r));}
 await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));return {mode,n,rounds,build,total:describe(times),digest:hash.digest('hex'),before,after:process.memoryUsage(),sampledHeapPeak:peak,gc:{count:gc.length,ms:gc.reduce((a,b)=>a+b,0)},keyBuilds:(store?.keyBuilds??0)-initialKeys,typedBytes:store?.bytes??0};}finally{observer.disconnect();}}
export function compare(rows){if(!Array.isArray(rows)||rows.length!==3||new Set(rows.map(r=>r.mode)).size!==3||!['object','linear','indexed'].every(m=>rows.some(r=>r.mode===m))||rows.some(r=>r.digest!==rows[0].digest||r.n!==rows[0].n||r.rounds!==rows[0].rounds))throw Error('incomparable evidence');return true;}
if(process.argv[1]===fileURLToPath(import.meta.url)){if(process.argv[2]==='worker'){console.log(JSON.stringify(await measure(process.argv[3],Number(process.argv[4]))));}else{const groups=[];for(const n of [500,5000,20000])for(let repeat=0;repeat<3;repeat++){const rows=['object','linear','indexed'].map(mode=>{const p=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'worker',mode,String(n)],{encoding:'utf8',timeout:60000});if(p.status!==0)throw Error(p.stderr||'worker failed');return JSON.parse(p.stdout);});compare(rows);groups.push({n,repeat,rows});}writeFileSync(new URL('../evidence/memory.json',import.meta.url),JSON.stringify({version:'4.0.0',node:process.version,groups},null,2));console.log('27 isolated workers; 9 matching groups');}}
