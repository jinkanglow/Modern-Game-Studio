import {visible} from './systems.mjs';
export function hitbox(attacker, target, map, {range=1.25,arc=360}={}) {
 const dx=target.x-attacker.x,dy=target.y-attacker.y,d=Math.hypot(dx,dy);
 if(target.hp<=0||d>=range||!visible(map,attacker,target))return false;
 if(arc===360||d===0)return true;
 const f=attacker.facing??{x:1,y:0};return (dx*f.x+dy*f.y)/d>=Math.cos(arc*Math.PI/360)-1e-12;
}
