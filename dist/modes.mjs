import {outcome} from './services.mjs';
export function objective(s,mode='escape',duration=600){
 if(s.p.hp<=0)return outcome(s.p.hp,false);
 if(mode==='escape')return s.key&&Math.hypot(s.p.x-(s.map.exit%s.map.w+.5),s.p.y-(Math.floor(s.map.exit/s.map.w)+.5))<.5?'won':'playing';
 if(mode==='eliminate')return s.enemies.every(e=>e.hp<=0)?'won':'playing';
 if(mode==='survive')return outcome(s.p.hp,s.gameplayTick>=duration);
 throw Error('unknown mode');
}
