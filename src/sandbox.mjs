import {spawnSync} from 'node:child_process';
import {resolve,isAbsolute} from 'node:path';
import {lstatSync,realpathSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {digest} from './trust.mjs';
// Planning only: never launch an untrusted candidate until isolation is independently qualified.
export function plan({image,source,harness,memoryMiB=512,cpus=1,pids=64}={}){
 if(typeof image!=='string'||!/^[-a-zA-Z0-9./:_]+@sha256:[a-f0-9]{64}$/.test(image)||image.startsWith('-'))throw Error('digest-pinned image required');
 if(!Number.isSafeInteger(memoryMiB)||memoryMiB<128||memoryMiB>4096||!Number.isFinite(cpus)||cpus<.25||cpus>4||!Number.isSafeInteger(pids)||pids<16||pids>256)throw Error('invalid limits');
 for(const p of [source,harness])if(typeof p!=='string'||!isAbsolute(p)||/[,\r\n\0]/.test(p)||!lstatSync(p).isDirectory()||realpathSync(p)!==p)throw Error('canonical directory required');
 if(source===harness||source.startsWith(harness+'/')||harness.startsWith(source+'/'))throw Error('separate harness required');
 return ['run','--rm','--pull=never','--network=none','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--user=65534:65534',`--memory=${memoryMiB}m`,`--memory-swap=${memoryMiB}m`,`--cpus=${cpus}`,`--pids-limit=${pids}`,'--tmpfs','/tmp:rw,noexec,nosuid,nodev,size=64m','--mount',`type=bind,src=${source},dst=/candidate,readonly`,'--mount',`type=bind,src=${harness},dst=/harness,readonly`,'--workdir','/candidate','--entrypoint','node',image,'--test','/harness/contract.test.mjs'];
}
export function probe(){return ['docker','podman'].map(engine=>{const r=spawnSync(engine,['--version'],{encoding:'utf8',timeout:3000,maxBuffer:65536});return {engine,available:r.status===0,exitCode:r.status,error:r.error?.code??null,version:r.status===0?r.stdout.trim():null};});}
export function admission(){return {status:'BLOCKED',production:false,executed:false,reason:'OS isolation and external harness qualification not established',engines:probe()};}
export function verifyHarness(path,expected){if(!/^[a-f0-9]{64}$/.test(expected)||!lstatSync(path).isFile()||digest(readFileSync(path))!==expected)throw Error('harness identity mismatch');return true;}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const r=admission();writeFileSync(new URL('../evidence/sandbox.json',import.meta.url),JSON.stringify(r,null,2));console.log(JSON.stringify(r));process.exitCode=1;}
