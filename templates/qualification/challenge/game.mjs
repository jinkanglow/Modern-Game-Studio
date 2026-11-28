export function game(fault='none') {
 let hp=10,gold=0,x=0,seen=new Set(),rewards=new Set(),ticks=0;
 return {attack(id){if(fault==='duplicate-hit'||!seen.has(id)){hp=Math.max(0,hp-2);seen.add(id)}},reward(id){if(fault==='duplicate-reward'||!rewards.has(id)){gold+=5;rewards.add(id)}},move(dx){x=fault==='wall-bypass'?x+dx:Math.max(0,Math.min(3,x+dx));ticks++},state(){return {hp,gold,x,ticks}}};
}
