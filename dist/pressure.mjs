import {validateRoster} from './gameplay.mjs';
export function pressureRoster(profile){
 if(profile==='classic')return undefined;
 if(!['attrition','burst'].includes(profile))throw Error('pressure profile');
 return validateRoster(Array.from({length:3},(_,i)=>({hp:profile==='burst'?4:3,speed:2,range:1.5,arc:120,damage:profile==='burst'?2:1,windup:profile==='burst'?24:8,recovery:12,cooldown:profile==='burst'?45:18,perception:6,memory:120,cost:2+i})));
}
