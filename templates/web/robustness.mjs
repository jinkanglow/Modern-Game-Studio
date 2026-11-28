import {arena,arenaTick} from './arena.mjs';
export function replay(seed,duration,scenario,path,{delay=0,errorRate=0,jitter=0,trial=0}={}){
 if(!Array.isArray(path)||path.length!==duration||path.some(a=>![0,-1,1].includes(a))||!Number.isSafeInteger(delay)||delay<0||delay>120||!Number.isFinite(errorRate)||errorRate<0||errorRate>1||!Number.isFinite(jitter)||jitter<0||jitter>1||!Number.isSafeInteger(trial))throw Error('perturbation config');
 let n=trial>>>0;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/2**32};
 const base=arena(seed,duration,scenario);const initial={playerX:Math.max(0,Math.min(10,base.world.get(base.player,'position').x+(random()*2-1)*jitter)),hazards:base.world.query('hazard','position').map(id=>base.world.get(id,'position').x)};
 const s=arena(seed,duration,initial);let errors=0;for(let t=0;t<duration&&s.status==='playing';t++){let dx=path[t-delay]??0;if(random()<errorRate){dx=dx===0?(random()<.5?-1:1):0;errors++}arenaTick(s,{dx})}return {status:s.status,hp:s.hp,tick:s.tick,errors};
}
export function qualityGate(rows,threshold=.9){if(!Array.isArray(rows)||!rows.length||!Number.isFinite(threshold)||threshold<0||threshold>1||rows.some(r=>!['SOLVABLE','UNSOLVABLE','UNKNOWN'].includes(r.status)))throw Error('gate input');const lower=rows.filter(r=>r.status==='SOLVABLE').length/rows.length,upper=1-rows.filter(r=>r.status==='UNSOLVABLE').length/rows.length;return {lower,upper,status:lower>=threshold?'PASS':upper<threshold?'FAIL':'INCONCLUSIVE'}}
