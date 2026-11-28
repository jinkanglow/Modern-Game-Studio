import {readFileSync,existsSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {catalog,execute} from './skill-engine.mjs';
import {executeDomain,verifyDomain} from './knowledge-v150.mjs';
import {fileURLToPath} from 'node:url';
export function productionPlan(id,target='.') {const {roles,tools}=catalog(),r=roles.find(x=>x.id===id);if(!r)throw Error('unknown skill');const c=JSON.parse(readFileSync('agents/production-skills.json'))[id];if(!c||!r.required.includes(c.baseline)||c.tools.some(t=>!r.tools.includes(t)||!Object.hasOwn(tools,t)))throw Error('invalid contract');const path=realpathSync(target),pkg=existsSync(join(path,'package.json'))?JSON.parse(readFileSync(join(path,'package.json'))):{},deps={...pkg.dependencies,...pkg.devDependencies};return {id,...c,target:{path,engine:existsSync(join(path,'project.godot'))?'godot':deps.phaser?'phaser':deps.three?'threejs':pkg.name==='game-studio-os'?'gso':'unknown',scripts:Object.keys(pkg.scripts??{}),execution:'NOT_AUTHORIZED'},scope:'OS tools test OS fixtures, not external target'};}
export function check(id){const p=productionPlan(id);const report=executeDomain(p.baseline);return {id,report,status:verifyDomain(report),scope:p.scope};}
export function diagnose(id,tool){const p=productionPlan(id);if(!p.tools.includes(tool))throw Error('tool not allowed for skill');return {...execute(tool),scope:p.scope};}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [cmd,id,arg]=process.argv.slice(2);const r=cmd==='plan'?productionPlan(id,arg):cmd==='check'?check(id):cmd==='diagnose'?diagnose(id,arg):(()=>{throw Error('command')})();console.log(JSON.stringify(r,null,2));if(['FAILED','BLOCKED','INVALID','SOURCE_DRIFT'].includes(r.status))process.exitCode=1;}
