import {energyChange} from './action-ledger.mjs';
import {counterDamage} from './actions.mjs';
import {resolveGuard} from './defense.mjs';
import {damageTransaction} from './gameplay.mjs';
import {astar,visible,sweptMove} from './systems.mjs';
import {sectorCircle} from './transactions.mjs';
const cell=(m,p)=>Math.floor(p.y)*m.w+Math.floor(p.x);
const center=(m,k)=>({x:k%m.w+.5,y:Math.floor(k/m.w)+.5});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function enemyStep(s,e,emit){
 const p=s.p,m=s.map,c=s.c; if(!e.hp)return; const dfn=c.roster?.[e.id];
 const ai=e.ai??={home:cell(m,e),memory:0,sequence:0,age:0};
 const transition=phase=>{if(e.phase!==phase){e.phase=phase;ai.age=0;emit('enemy_state',{id:e.id,phase})}};
 const sees=distance(e,p)<(dfn?.perception??4)&&visible(m,e,p);e.cool=Math.max(0,e.cool-1);
 if(sees){ai.target=cell(m,p);ai.memory=dfn?.memory??120}else ai.memory=Math.max(0,ai.memory-1);
 if(e.phase==='windup'){
  if(++ai.age<(dfn?.windup??18))return;
  const a=ai.attack;if(dfn)a.pending=false;transition('recovery');e.cool=dfn?.cooldown??c.enemyCooldown??60;
  if(p.hp>0&&s.status==='playing'&&sectorCircle(e,a.facing,dfn?.range??.65,dfn?.arc??100,p,c.radius)&&visible(m,e,p)){
   const raw=dfn?.damage??1;const counter=c.counterplay?counterDamage(p,e,raw):{damage:raw,outcome:'hit'};if(counter.outcome!=='hit'){emit('enemy_countered',{id:e.id,attack:a.id,outcome:counter.outcome});return;}const energy=p.stamina;const damage=c.defense?resolveGuard(p,e,raw):raw;if(c.actionLedger)energyChange(s,'guard',energy);if(damage<raw)emit('guard',{id:e.id,attack:a.id,prevented:raw-damage,stamina:p.stamina});if(!damage){emit(c.counterplay?'enemy_blocked':'enemy_miss',{id:e.id,attack:a.id});return;}const tx=damageTransaction(p,damage,a.id,s.tick,'player');emit('hurt',{id:e.id,transaction:tx});
   if(p.phase==='windup'){p.phase='idle';p.age=0;if(s.attack?.status==='pending'){s.attack.status='cancelled';s.attack.end=s.tick}emit('interrupt')}
   if(!p.hp){s.status='lost';emit('loss')}
  }else emit('enemy_miss',{id:e.id,attack:a.id});
  return;
 }
 if(e.phase==='recovery'&&++ai.age<(dfn?.recovery??18))return;
 if(sees&&distance(e,p)<=(dfn?.range??.65)&&!e.cool){const d=distance(e,p)||1;ai.attack={id:`enemy:${e.id}:${++ai.sequence}`,facing:{x:(p.x-e.x)/d,y:(p.y-e.y)/d}};if(dfn)ai.attack.pending=true;transition('windup');emit('enemy_telegraph',{id:e.id,attack:ai.attack.id});return}
 let goal;if(sees){transition('chase');goal=ai.target}else if(ai.memory&&ai.target!==undefined){transition('search');goal=ai.target}else{transition('patrol');goal=ai.home}
 const k=cell(m,e),path=astar(m,k,goal),t=path.length>1?center(m,path[1]):sees?p:center(m,goal);const dx=t.x-e.x,dy=t.y-e.y,n=Math.hypot(dx,dy);if(n>.025)sweptMove(s,e,dx/n*Math.min(n,(dfn?.speed??c.enemySpeed)/60),dy/n*Math.min(n,(dfn?.speed??c.enemySpeed)/60));
}
