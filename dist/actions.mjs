// Optional counterplay controller; gameplay ticks only.
export const actions=Object.freeze({dodge:Object.freeze({cost:35,active:6,recovery:12}),parry:Object.freeze({cost:20,active:3,recovery:15})});
export function actionTick(p,input){
 const a=p.action??={kind:'idle',remaining:0};
 if(a.remaining>0){a.remaining--;if(!a.remaining){if(a.kind==='recovery')a.kind='idle';else{a.remaining=actions[a.kind].recovery;a.kind='recovery';}}}
 if(a.kind==='idle'&&p.phase==='idle'){
  const kind=input.dodge?'dodge':input.parry?'parry':null;
  if(kind&&p.stamina>=actions[kind].cost){p.stamina-=actions[kind].cost;a.kind=kind;a.remaining=actions[kind].active;}
 }
 if(a.kind!=='idle'){p.guard=false;p.buffer=0;return true;}
 return false;
}
export function counterDamage(p,e,raw){
 if(p.action?.kind==='dodge')return {damage:0,outcome:'dodged'};
 const dx=e.x-p.x,dy=e.y-p.y,n=Math.hypot(dx,dy),f=p.facing??{x:1,y:0};
 if(p.action?.kind==='parry'&&n&&(dx*f.x+dy*f.y)/n>=.5){p.action={kind:'recovery',remaining:actions.parry.recovery};return {damage:0,outcome:'parried'};}
 return {damage:raw,outcome:'hit'};
}
