// Independent scalar reference; deliberately does not import runtime helpers.
export function referenceStep(s,dx,duration){if(s.status!=='playing')return structuredClone(s);let x=s.x+Math.min(1,Math.max(-1,dx))/10;x=Math.min(10,Math.max(0,x));let hp=s.hp;const hazards=[];for(const h of s.hazards){let y=h+.07;if(y>=10)y-=10;if(Math.abs(y-x)<.15)hp=Math.max(0,hp-1);else hazards.push(y)}const tick=s.tick+1;return {x,hazards,hp,tick,status:hp===0?'lost':tick>=duration?'won':'playing'}}
export function referenceDamage(hp,amount){return hp>amount?hp-amount:0}
export function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
