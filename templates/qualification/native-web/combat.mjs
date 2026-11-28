export function hit(s,id){if(s.seen.includes(id))return s;return {hp:Math.max(0,s.hp-2),seen:[...s.seen,id]};}
