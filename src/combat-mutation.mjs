import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));const hash=x=>createHash('sha256').update(x).digest('hex');
export const mutants=[
 ['free-action','actions.mjs','p.stamina-=actions[kind].cost','p.stamina-=0'],
 ['double-debit','actions.mjs','p.stamina-=actions[kind].cost','p.stamina-=2*actions[kind].cost'],
 ['ignore-stamina','actions.mjs','p.stamina>=actions[kind].cost','true'],
 ['infinite-window','actions.mjs','a.remaining--','a.remaining-=0'],
 ['rear-parry','actions.mjs','(dx*f.x+dy*f.y)/n>=.5','true'],
 ['repeat-parry','actions.mjs',"p.action={kind:'recovery',remaining:actions.parry.recovery};",''],
 ['free-guard','defense.mjs','p.stamina-=25','p.stamina-=0'],
 ['rear-guard','defense.mjs','(dx*f.x+dy*f.y)/n<.5','false'],
 ['uncapped-energy','defense.mjs','Math.min(100,p.stamina+1)','p.stamina+1'],
 ['duplicate-id','action-ledger.mjs','const id=l.next++','const id=l.next'],
 ['missing-end','action-ledger.mjs',"add('end',{id:l.pending.id,outcome:s.status==='playing'?'completed':'terminal'});",''],
 ['missing-debit','action-ledger.mjs',"if(after!==before)l.entries.push","if(false)l.entries.push"]];
export function classify(r){if(r.error||r.signal)return 'INCONCLUSIVE';if(r.status===0&&/# pass 9\b/.test(r.stdout)&&/# fail 0\b/.test(r.stdout))return 'SURVIVED';if(r.status===1&&/not ok \d+ - (ACT|PHY|LED|INT)-\d+/.test(r.stdout)&&/# fail [1-9]\b/.test(r.stdout)&&! /not ok \d+ - tests\//.test(r.stdout))return 'KILLED';return 'INCONCLUSIVE'}
export function campaign(){const dir=mkdtempSync(join(tmpdir(),'combat-mut-'));try{for(const d of ['templates','src','tests'])cpSync(join(root,d),join(dir,d),{recursive:true});const tests=['actions','action-physics','action-ledger','combat-integrity'].map(x=>`tests/${x}.test.mjs`);const run=()=>spawnSync(process.execPath,['--test','--test-reporter=tap',...tests],{cwd:dir,encoding:'utf8',timeout:30000,maxBuffer:2**20});const base=run();if(classify(base)!=='SURVIVED')throw Error('baseline failed '+base.stdout);const rows=[];for(const [id,file,from,to] of mutants){const p=join(dir,'templates/web',file),original=readFileSync(p,'utf8');if(original.split(from).length!==2)throw Error('ambiguous mutation '+id);const changed=original.replace(from,to);writeFileSync(p,changed);try{const r=run();rows.push({id,file,original:hash(original),mutated:hash(changed),status:classify(r),exitCode:r.status,log:r.stdout+r.stderr});}finally{writeFileSync(p,original)}}const counts=Object.fromEntries(['KILLED','SURVIVED','INCONCLUSIVE'].map(k=>[k,rows.filter(r=>r.status===k).length]));return {version:'5.8.0',baseline:base.stdout,testHashes:Object.fromEntries(tests.map(f=>[f,hash(readFileSync(join(dir,f)))])),auditHash:hash(readFileSync(join(dir,'src/action-audit.mjs'))),counts,rows};}finally{rmSync(dir,{recursive:true,force:true})}}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const r=campaign();writeFileSync(join(root,'evidence/combat-mutation.json'),JSON.stringify(r,null,2));console.log(r.counts);process.exitCode=r.counts.KILLED===mutants.length?0:1;}
