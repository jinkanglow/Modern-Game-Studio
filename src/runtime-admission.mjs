// Local performance admission; no claim of independent attestation.
export function admit(rows,{rounds=5,scheduled=60,maxP95Ms=1,minCompletion=.99}={}){
 if(!Number.isInteger(rounds)||rounds<5||!Number.isInteger(scheduled)||scheduled<1||!Number.isFinite(maxP95Ms)||maxP95Ms<=0||!Number.isFinite(minCompletion)||minCompletion<=0||minCompletion>1)throw Error('admission policy');
 const policy={rounds,scheduled,maxP95Ms,minCompletion};
 if(!Array.isArray(rows)||rows.length!==rounds*2)return {status:'BLOCKED',policy,reason:'missing pairs'};
 for(let i=0;i<rounds;i++)for(const mode of ['strict','pipeline']){const a=rows.filter(r=>r.round===i&&r.mode===mode);if(a.length!==1)return {status:'BLOCKED',policy,reason:'invalid pair'};const r=a[0];if(r.scheduled!==scheduled||!Number.isInteger(r.ticks)||r.ticks<0||r.ticks>scheduled||r.stalls!==scheduled-r.ticks||!Number.isFinite(r.p95Ms)||r.p95Ms<0||!Number.isFinite(r.elapsedMs)||r.elapsedMs<=0||typeof r.reconciled!=='boolean')return {status:'BLOCKED',policy,reason:'invalid measurement'};}
 const failures=rows.filter(r=>!r.reconciled||(r.mode==='pipeline'&&(r.p95Ms>maxP95Ms||r.ticks/scheduled<minCompletion)));return {status:failures.length?'FAIL':'PASS',policy,failures};
}
