import {randomBytes} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,openSync,closeSync,fsyncSync,linkSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {digest,verifyAttestation,canonical} from './trust.mjs';
import {inventory,validateContract,memoryGate,decision} from './release.mjs';
import {evaluateControls} from './controls.mjs';
import {verifyPipeline} from './pipeline.mjs';
import {verifyBuild} from './build-verify.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const json=x=>JSON.parse(x.toString());
// Registry directory must be owned by the authorization service, not the candidate.
export class ChallengeRegistry {
 constructor(dir){this.dir=dir;mkdirSync(dir,{recursive:true,mode:0o700});}
 path(id,suffix){if(!hex(id))throw Error('invalid challenge');return join(this.dir,id+'.'+suffix);}
 issue(source,contract,ttl=3600000,now=Date.now()){
  if(!hex(source)||!hex(contract)||!Number.isSafeInteger(now)||!Number.isSafeInteger(ttl)||ttl<1||ttl>86400000)throw Error('invalid request');
  const challenge=randomBytes(32).toString('hex'),record={challenge,source,contract,issuedAt:now,expiresAt:now+ttl};
  writeFileSync(this.path(challenge,'request'),JSON.stringify(record),{flag:'wx',mode:0o600});return record;
 }
 request(id,now=Date.now()){const r=json(readFileSync(this.path(id,'request')));if(r.challenge!==id||!Number.isSafeInteger(now)||now<r.issuedAt||now>=r.expiresAt)throw Error('expired or invalid request');return r;}
 consume(id,receipt,now=Date.now()){
  this.request(id,now);const target=this.path(id,'receipt'),tmp=this.path(randomBytes(32).toString('hex'),'tmp');
  const fd=openSync(tmp,'wx',0o600);try{writeFileSync(fd,JSON.stringify({challenge:id,consumedAt:now,receipt}));fsyncSync(fd);}finally{closeSync(fd);}
  try{linkSync(tmp,target);}finally{unlinkSync(tmp);}return receipt;
 }
}
export function sourceIdentity(root){return digest(JSON.stringify(inventory(root,['src','tests','templates','schemas','package.json','release-contract.json'])));}
export function collect(root){return {core:readFileSync(join(root,'evidence/report.json')),design:readFileSync(join(root,'evidence/pipeline.json')),memory:readFileSync(join(root,'evidence/memory.json')),build:Buffer.from(JSON.stringify(inventory(root,['dist'])))};}
export function derive(root,artifacts,contractBytes,now=Date.now()){
 const c=validateContract(json(contractBytes)),r=json(artifacts.core),design=json(artifacts.design),memory=json(artifacts.memory);
 const expected=inventory(root,['src','tests','templates','schemas','package.json']);
 const expectedHashes=Object.fromEntries(Object.entries(expected).filter(([p])=>p==='package.json'||/^(src|tests|templates\/web|schemas)\/[^/]+\.(mjs|py|json|html)$/.test(p)));
 const hashMatch=canonical(expectedHashes)===canonical(r.hashes);
 const controls=Array.from(r.core.log.matchAll(/^(not ok|ok) \d+ - ([^\n]+)$/gm),m=>({name:m[2],status:m[1]==='ok'?'PASS':'FAIL'}));
 const browser='BLOCKED'; // No independently authenticated browser execution adapter yet.
 const gates=evaluateControls(controls,browser);
 const core=controls.length>0&&controls.every(x=>x.status==='PASS')&&hashMatch&&r.unchanged===true&&r.core.status==='PASS'&&canonical(controls)===canonical(r.controls)&&gates.filter(g=>g.id!=='WEB-001').every(g=>g.status==='PASS')?'PASS':'FAIL';
 let d='BLOCKED';if(Array.isArray(design)&&design.length===6){for(const x of design)verifyPipeline(x);d=decision(design.map(x=>({status:x.contentGate==='INCONCLUSIVE'?'BLOCKED':x.contentGate})));}
 let build='PASS';try{verifyBuild(join(root,'dist'));if(canonical(json(artifacts.build))!==canonical(inventory(root,['dist'])))throw Error('inventory mismatch');for(const [p,h] of Object.entries(inventory(root,['templates/web'])))if(digest(readFileSync(join(root,'dist',p.slice('templates/web/'.length))))!==h)throw Error('source mismatch');}catch{build='FAIL';}
 const t=Date.parse(r.timestamp);const freshness=Number.isFinite(t)&&t<=now&&now-t<=c.maxAgeHours*3600000?'PASS':'BLOCKED';
 return Object.entries({core,browser,design:d,memory:memoryGate(memory,c.budgets),build,freshness,source:hashMatch?'PASS':'FAIL',human:'BLOCKED'}).map(([id,status])=>({id,status}));
}
export function buildManifest(root,artifacts,contractBytes,request,runner,now=Date.now()){
 if(request.source!==sourceIdentity(root)||request.contract!==digest(contractBytes)||now<request.issuedAt||now>=request.expiresAt)throw Error('request mismatch');
 return {version:1,runner,challenge:request.challenge,source:request.source,contract:request.contract,issuedAt:now,gates:derive(root,artifacts,contractBytes,now),artifacts:Object.fromEntries(Object.entries(artifacts).map(([k,v])=>[k,digest(v)]))};
}
export function authorize(root,registry,envelope,policy,contractBytes,artifacts,now=Date.now()){
 const req=registry.request(envelope.manifest.challenge,now);if(req.source!==sourceIdentity(root)||req.contract!==digest(contractBytes))throw Error('request identity mismatch');
 if(envelope.manifest.issuedAt<req.issuedAt)throw Error('signature predates request');
 const result=verifyAttestation(envelope,policy,{source:req.source,challenge:req.challenge},artifacts,now);
 const actual=derive(root,artifacts,contractBytes,now);if(canonical(actual.sort((a,b)=>a.id.localeCompare(b.id)))!==canonical([...envelope.manifest.gates].sort((a,b)=>a.id.localeCompare(b.id))))throw Error('semantic gate mismatch');
 return registry.consume(req.challenge,{...result,manifest:digest(canonical(envelope.manifest))},now);
}
