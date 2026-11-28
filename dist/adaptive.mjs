import {solve} from './planner.mjs';
import {replay} from './robustness.mjs';
import {arena,arenaTick} from './arena.mjs';
// Offline content admission; never modifies the live game or its defaults.
export function calibrate(seed,{durations=[300,200,150,100,60],threshold=.9,trials=20,hold=6,delay=3,width=128,maxExpansions=200000}={}){
 if(!Number.isSafeInteger(seed)||!Array.isArray(durations)||!durations.length||durations.length>20||durations.some((d,i)=>!Number.isSafeInteger(d)||d<1||d>36000||(i>0&&d>=durations[i-1]))||!Number.isFinite(threshold)||threshold<=0||threshold>1||!Number.isSafeInteger(trials)||trials<1||trials>100)throw Error('design contract');
 const base=arena(seed,1),scenario={playerX:5,hazards:base.world.query('hazard','position').map(id=>base.world.get(id,'position').x)},attempts=[];
 for(const duration of durations){const {snapshot,...plan}=solve(seed,duration,scenario,{hold,delay,width,maxExpansions});const attempt={duration,plan};attempts.push(attempt);if(plan.status!=='SOLVABLE')continue;
 const results=Array.from({length:trials},(_,i)=>replay(seed,duration,scenario,plan.path,{delay:3,errorRate:.05,jitter:.2,trial:(Math.imul(seed+1,2654435761)+i)>>>0}));const wins=results.filter(r=>r.status==='won').length;attempt.robustness={wins,trials,rate:wins/trials,results};if(wins/trials>=threshold)return {status:'ACCEPTED',seed,scenario,contract:{durations,threshold,trials,hold,delay,width,maxExpansions},duration,path:plan.path,attempts};}
 return {status:'NOT_ADMITTED',seed,scenario,attempts};
}
// Exact replay of a supplied alternative suffix; no claim of exhaustive recovery.
export function verifyRecovery(seed,duration,scenario,prefix,suffix){if(!Array.isArray(prefix)||!Array.isArray(suffix)||prefix.length+suffix.length!==duration||[...prefix,...suffix].some(a=>![-1,0,1].includes(a)))throw Error('recovery inputs');const s=arena(seed,duration,scenario);for(const dx of prefix)arenaTick(s,{dx});const checkpoint={tick:s.tick,hp:s.hp,status:s.status};for(const dx of suffix)arenaTick(s,{dx});return {checkpoint,status:s.status,hp:s.hp,tick:s.tick};}
