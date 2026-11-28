// Opt-in audit trail for counterplay actions and stamina, scoped to one run.
export function recordAction(s){
 const p=s.p,l=s.actionLedger??={next:1,entries:[],pending:null,energy:100};
 const add=(type,data)=>l.entries.push({tick:s.tick,type,...data});
 const kind=p.action?.kind??'idle';
 if(p.stamina!==l.energy)throw Error('unrecorded stamina change');
 if(l.pending&&(kind==='idle'||s.status!=='playing')){add('end',{id:l.pending.id,outcome:s.status==='playing'?'completed':'terminal'});l.pending=null;}
 if(s.status!=='playing'&&p.action){p.action={kind:'idle',remaining:0};p.guard=false;}
}
export function actionStart(s,kind){const l=s.actionLedger??={next:1,entries:[],pending:null,energy:100};if(l.pending){l.entries.push({tick:s.tick,type:'end',id:l.pending.id,outcome:'completed'});l.pending=null;}const id=l.next++;l.pending={id,kind};l.entries.push({tick:s.tick,type:'start',id,kind,cost:kind==='dodge'?35:20});}
export function energyChange(s,reason,before){const l=s.actionLedger??={next:1,entries:[],pending:null,energy:100};if(before!==l.energy)throw Error('energy continuity');const after=s.p.stamina;if(after!==before)l.entries.push({tick:s.tick,type:'energy',reason,before,after,delta:after-before});l.energy=after;}
