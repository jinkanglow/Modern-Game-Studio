// Derive attack outcomes without modifying legacy replay state.
export function combatTelemetry(events){
 const attacks=[];let current=null;let damageEvents=0;
 for(const e of events){
  if(e.type==='attack_start'){current={id:attacks.length+1,start:e.tick,targets:[],outcome:'pending'};attacks.push(current)}
  if(e.type==='attack_resolved'&&current){current.outcome=current.targets.length?'hit':'miss';current.end=e.tick}
  if(e.type==='hit'){if(!current||current.outcome!=='pending'||current.targets.includes(e.id))throw Error('invalid hit ledger');current.targets.push(e.id)}
  if(e.type==='interrupt'&&current){if(current.outcome!=='pending')throw Error('invalid interrupt');current.outcome='cancelled';current.end=e.tick}
  if(e.type==='hurt')damageEvents++;
 }
 const counts=Object.fromEntries(['hit','miss','cancelled','pending'].map(k=>[k,attacks.filter(a=>a.outcome===k).length]));
 return {started:attacks.length,...counts,damageEvents,hitRate:counts.hit+counts.miss?counts.hit/(counts.hit+counts.miss):null,attacks};
}
