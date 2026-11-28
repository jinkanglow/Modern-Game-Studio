import {spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory} from './release.mjs';
import {digest,canonical} from './trust.mjs';
const paths=['src','tests','templates','schemas','package.json','release-contract.json'];
// This adapter is deliberately restricted to reviewed local code. It is NOT a sandbox.
export function runReviewed(root,{reviewed=false,timeout=120000,maxBuffer=8*1024*1024}={}){
 if(!Number.isSafeInteger(timeout)||timeout<1||timeout>180000||!Number.isSafeInteger(maxBuffer)||maxBuffer<1024||maxBuffer>16*1024*1024)throw Error('invalid execution budget');
 if(reviewed!==true)return {status:'BLOCKED',reason:'no deployed trusted isolation adapter',production:false};
 const before=inventory(root,paths),source=digest(canonical(before)),work=mkdtempSync(join(tmpdir(),'studio-run-'));
 try{
  for(const d of paths.slice(0,4))mkdirSync(join(work,d),{recursive:true});
  for(const [p,h] of Object.entries(before)){const dest=join(work,p);mkdirSync(dirname(dest),{recursive:true});copyFileSync(join(root,p),dest);if(digest(readFileSync(dest))!==h)throw Error('snapshot changed');}
  const tests=Object.keys(before).filter(p=>/^tests\/[^/]+\.test\.mjs$/.test(p));if(!tests.length)throw Error('no tests');
  const started=Date.now();const r=spawnSync(process.execPath,['--test','--test-reporter=tap',...tests],{cwd:work,env:{PATH:process.env.PATH||'',HOME:work,TMPDIR:work,TEMP:work,TMP:work},encoding:'utf8',timeout,maxBuffer});
  const ended=Date.now(),unchanged=canonical(inventory(work,paths))===canonical(before)&&canonical(inventory(root,paths))===canonical(before);
  const stdout=r.stdout||'',stderr=r.stderr||'';
  return {status:r.error?'BLOCKED':r.status===0&&unchanged?'PASS':'FAIL',production:false,source,started,ended,exitCode:r.status,signal:r.signal,error:r.error?.code??null,unchanged,stdout,stderr,stdoutDigest:digest(stdout),stderrDigest:digest(stderr),limits:{timeout,maxBuffer},scope:'reviewed local code; no OS isolation'};
 }finally{rmSync(work,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fileURLToPath(new URL('../',import.meta.url));const r=runReviewed(root,{reviewed:process.argv.includes('--reviewed-local')});writeFileSync(join(root,'evidence/runner.json'),JSON.stringify(r,null,2));console.log(JSON.stringify({status:r.status,production:r.production,exitCode:r.exitCode}));process.exitCode=r.status==='PASS'?0:1;
}
