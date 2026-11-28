import {auditActions} from './action-audit.mjs';
// Independent event projection for authoritative roster + counterplay runs.
export function reconcileCombat(s){
 if(!s.c.roster||!s.c.authoritative||!s.c.counterplay||!s.c.actionLedger)throw Error('unsupported reconciliation profile');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const hp=new Map([['player',s.c.playerHP??5],...s.c.roster.map((r,i)=>[i,r.hp])]);
 const pending=new Map(),seen=new Set(),damageIds=new Set(),hits=new Set();let attack=0,open=false,last=0,guard=null;
 const outcomes={hit:0,miss:0,blocked:0,dodged:0,parried:0,cancelled:0};
 const close=(id,actor,outcome)=>{check(pending.has(id)&&pending.get(id)===actor,'enemy resolution identity');pending.delete(id);outcomes[outcome]++};
 for(const e of s.events){check(Number.isSafeInteger(e.tick)&&e.tick>=last&&e.tick<=s.tick,'event clock');last=e.tick;
 if(guard){check(e.tick===guard.tick&&e.id===guard.id&&['hurt','enemy_blocked'].includes(e.type),'guard resolution adjacency');}
 switch(e.type){
 case 'attack_start':check(!open,'player overlap');open=true;attack++;hits.clear();break;
 case 'attack_resolved':case 'interrupt':check(open,'player closure');open=false;break;
 case 'enemy_telegraph':check(hp.has(e.id)&&e.id!=='player'&&hp.get(e.id)>0&&typeof e.attack==='string'&&e.attack.startsWith(`enemy:${e.id}:`)&&!seen.has(e.attack),'telegraph identity');seen.add(e.attack);pending.set(e.attack,e.id);break;
 case 'guard':check(pending.get(e.attack)===e.id&&e.prevented===1,'guard identity');guard=e;break;
 case 'enemy_miss':case 'enemy_cancelled':case 'enemy_blocked':case 'enemy_countered':{const o=e.type==='enemy_miss'?'miss':e.type==='enemy_cancelled'?'cancelled':e.type==='enemy_blocked'?'blocked':e.outcome;check(['miss','cancelled','blocked','dodged','parried'].includes(o),'outcome');if(o==='blocked')check(guard?.attack===e.attack,'blocked without guard');close(e.attack,e.id,o);guard=null;break;}
 case 'hit':case 'hurt':{const t=e.transaction;check(t&&typeof t.id==='string'&&!damageIds.has(t.id)&&t.tick===e.tick&&hp.get(t.target)===t.before&&Number.isSafeInteger(t.damage)&&t.damage>0&&t.after===t.before-t.damage&&t.after>=0,'damage conservation');damageIds.add(t.id);
 if(e.type==='hit'){check(open&&t.target===e.id&&t.id===`${attack}:${e.id}`&&!hits.has(e.id)&&t.damage===Math.min(t.before,s.c.damage??1),'player hit identity');hits.add(e.id);}else{check(t.target==='player'&&t.damage===Math.min(t.before,s.c.roster[e.id].damage-(guard?.prevented??0)),'enemy damage');if(guard)check(guard.attack===t.id,'guard attack mismatch');close(t.id,e.id,'hit');guard=null;}hp.set(t.target,t.after);break;}
 default:check(!e.transaction,'unexpected transaction');
 }}
 check(!guard&&hp.get('player')===s.p.hp&&s.enemies.every(e=>hp.get(e.id)===e.hp),'health reconciliation');check(open===(s.attack?.status==='pending'),'player pending');check(s.enemies.every(e=>!!e.ai?.attack?.pending===pending.has(e.ai?.attack?.id)),'enemy pending');check(s.status==='playing'||(!open&&!pending.size),'terminal pending');
 const ledger=auditActions(s);const guards=s.events.filter(e=>e.type==='guard').map(e=>e.tick);const debits=s.actionLedger.entries.filter(e=>e.type==='energy'&&e.reason==='guard').map(e=>e.tick);check(JSON.stringify(guards)===JSON.stringify(debits),'guard debit reconciliation');
 return {outcomes,damageTransactions:damageIds.size,playerAttacks:attack,pending:pending.size,ledger};
}
