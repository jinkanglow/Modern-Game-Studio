import {move,advance,contact} from './predictive.mjs';
import {arena,arenaTick,arenaSnapshot} from './arena.mjs';
// Exact state keys retain IEEE-754 positions; no rounding or approximate merging.
export function solve(seed=42,duration=300,scenario, {width=128,maxExpansions=200000,hold=1,delay=0,observe}={}){
 if(!Number.isSafeInteger(width)||width<1||width>10000||!Number.isSafeInteger(maxExpansions)||maxExpansions<1)throw Error('search budget');
 if(!Number.isSafeInteger(hold)||hold<1||hold>120||!Number.isSafeInteger(delay)||delay<0||delay>120)throw Error('input constraints');
 const initial=arena(seed,duration,scenario), hs=initial.world.query('hazard','position').map(id=>initial.world.get(id,'position').x);
 let frontier=[{x:initial.world.get(initial.player,'position').x,mask:0n,hp:3,path:[]}], expanded=0,pruned=false;
 for(let t=0;t<duration;t++){
  for(let i=0;i<hs.length;i++)hs[i]=advance(hs[i]);
  const next=new Map();let dead=0,duplicates=0,start=expanded;
  for(const s of frontier)for(const dx of t<delay?[0]:(t-delay)%hold===0?[0,-1,1]:[s.path.at(-1)]){
   if(expanded>=maxExpansions)return {status:'UNKNOWN',reason:'budget',expanded,depth:t,pruned};expanded++;
   const x=move(s.x,dx);let mask=s.mask,hp=s.hp,clearance=10;
   for(let i=0;i<hs.length;i++){const bit=1n<<BigInt(i);if(mask&bit)continue;const d=Math.abs(hs[i]-x);if(contact(hs[i],x)){mask|=bit;hp--}else clearance=Math.min(clearance,d)}
   if(hp<=0){dead++;continue;}
   const path=[...s.path,dx];
   if(t+1===duration){const run=arena(seed,duration,scenario);for(const dx of path)arenaTick(run,{dx});if(run.status!=='won'||run.hp!==hp)throw Error('planner replay mismatch');return {status:'SOLVABLE',expanded,depth:t+1,pruned,path,hp,snapshot:arenaSnapshot(run)}}
   const key=`${x}:${mask}:${hold>1?dx:0}`;if(!next.has(key))next.set(key,{x,mask,hp,path,clearance});else duplicates++;
  }
  observe?.({tick:t+1,frontier:frontier.length,expanded:expanded-start,dead,duplicates,unique:next.size,pruned:Math.max(0,next.size-width)});
  if(!next.size)return {status:pruned?'UNKNOWN':'UNSOLVABLE',reason:'frontier exhausted',expanded,depth:t+1,pruned};
  frontier=[...next.values()].sort((a,b)=>b.hp-a.hp||b.clearance-a.clearance);if(frontier.length>width){pruned=true;frontier.length=width}
 }
 throw Error('unreachable');
}
