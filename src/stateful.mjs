import {createRun,tick} from '../templates/web/runtime.mjs';
import {decide} from '../templates/web/autoplayer.mjs';
import {reduceSequence} from './geometry-oracle.mjs';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function check(ok,id){if(!ok)throw Error(id)}
export function audit(before,s){
 if(before.status!=='playing'){check(hash(before)===hash(s),'terminal-freeze');return}
 check(s.tick===before.tick+1,'wall-clock');check(s.gameplayTick===before.gameplayTick+(before.hitstop>0?0:1),'game-clock');
 const hp=new Map([['player',before.p.hp],...before.enemies.map(e=>[e.id,e.hp])]);
 const ids=new Set(before.events.filter(e=>e.transaction).map(e=>e.transaction.id));
 const pending=new Set();for(const e of before.events){if(e.type==='enemy_telegraph')pending.add(e.attack);if(e.type==='hurt')pending.delete(e.transaction?.id);if(['enemy_miss','enemy_cancelled'].includes(e.type))pending.delete(e.attack)}
 let attack=before.attack?.status==='pending';
 for(const e of s.events.slice(before.events.length)){
 check(e.tick===s.tick,'event-clock');if(e.type==='attack_start'){check(!attack,'attack-overlap');attack=true}if(e.type==='hit')check(attack,'hit-without-attack');if(['interrupt','attack_resolved'].includes(e.type)){check(attack,'resolve-without-attack');attack=false}
 if(e.type==='enemy_telegraph'){check(!pending.has(e.attack),'telegraph-duplicate');pending.add(e.attack)}
 if(['enemy_miss','enemy_cancelled','hurt'].includes(e.type)){const id=e.transaction?.id??e.attack;check(pending.delete(id),'enemy-without-telegraph')}
 if(e.transaction){const t=e.transaction;check(!ids.has(t.id),'duplicate-damage');ids.add(t.id);check(t.tick===s.tick&&hp.get(t.target)===t.before&&Number.isInteger(t.damage)&&t.damage>0&&t.after===t.before-t.damage&&t.after>=0,'damage-ledger');hp.set(t.target,t.after)}
 }
 check(hp.get('player')===s.p.hp&&s.enemies.every(e=>hp.get(e.id)===e.hp),'health-reconciliation');check(attack===(s.attack?.status==='pending'),'attack-pending');check(s.enemies.every(e=>!!e.ai?.attack?.pending===pending.has(e.ai?.attack?.id)),'enemy-pending');
 if(s.status!=='playing')check(!attack&&pending.size===0,'terminal-pending');
}
export function trace(seed,config,inputs,step=tick){const s=createRun(seed,config);for(let i=0;i<inputs.length;i++){const before=structuredClone(s);try{step(s,inputs[i]);audit(before,s)}catch(e){return {failure:e.message,index:i}}}return {failure:null,status:s.status,ticks:s.tick,events:s.events.length}}
export function capture(dir,seed,config,inputs,step=tick){const result=trace(seed,config,inputs,step);if(!result.failure)return null;const prefix=inputs.slice(0,result.index+1);const reduced=reduceSequence(prefix,x=>trace(seed,config,x,step).failure===result.failure);const record={version:1,seed,config,inputs:reduced.input,failure:result.failure,originalLength:prefix.length};const id=hash(record);mkdirSync(dir,{recursive:true});writeFileSync(join(dir,id+'.json'),JSON.stringify(record,null,2),{flag:'wx'});return {id,record}}
export function corpus(dir,step=tick){return readdirSync(dir).filter(x=>/^[a-f0-9]{64}\.json$/.test(x)).sort().map(file=>{const r=JSON.parse(readFileSync(join(dir,file)));check(r.version===1&&file===hash(r)+'.json','corpus-integrity');const actual=trace(r.seed,r.config,r.inputs,step);return {file,expected:r.failure,actual:actual.failure,status:actual.failure?'FAIL':'PASS'}})}
export function campaign(config,count=20){const rows=[];for(let seed=0;seed<count;seed++){const s=createRun(seed,config),inputs=[];for(let i=0;i<900&&s.status==='playing';i++){const input=decide(s,'tactical');inputs.push(input);tick(s,input)}inputs.push({},{});const r=trace(seed,config,inputs);rows.push({seed,...r,inputs:inputs.length})}return rows}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const {compile}=await import('../templates/web/compiler.mjs');const project=JSON.parse(readFileSync(new URL('../templates/web/project.json',import.meta.url)));const config=compile({...project,active:'mixed'});const rows=campaign(config);writeFileSync(new URL('../evidence/stateful.json',import.meta.url),JSON.stringify({version:'4.7.0',rows},null,2));console.log(rows);process.exitCode=rows.some(r=>r.failure)?1:0}
