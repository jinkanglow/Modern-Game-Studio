// Opt-in directional guard; integer stamina, one point of mitigation per block.
export function guardTick(p,input){
 p.guard=p.phase==='idle'&&input.guard===true;
 if(!p.guard)p.stamina=Math.min(100,p.stamina+1);
}
export function resolveGuard(p,enemy,damage){
 const dx=enemy.x-p.x,dy=enemy.y-p.y,n=Math.hypot(dx,dy),f=p.facing??{x:1,y:0};
 if(!p.guard||p.phase!=='idle'||p.stamina<25||!n||(dx*f.x+dy*f.y)/n<.5)return damage;
 p.stamina-=25;return Math.max(0,damage-1);
}
