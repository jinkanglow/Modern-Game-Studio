import {playSeed} from '../templates/web/autoplayer.mjs';
import {config,replay} from '../templates/web/runtime.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const count=Number(process.argv[2]??20);if(!Number.isInteger(count)||count<1||count>1000)throw Error('count 1..1000');
const profiles={baseline:config, directional:{...config,arc:120}, heavy:{...config,arc:120,damage:2,windup:24}, pressure:{...config,enemyCooldown:20,enemySpeed:2.5}};
const groups=[];for(const [profile,c] of Object.entries(profiles))for(const policy of ['objective','aggressive','cautious']){const runs=[];for(let i=0;i<count;i++){const seed=(Math.imul(i,2654435761)+42)>>>0;const {state,inputs,summary}=playSeed(seed,{config:c,policy,limit:3600});assert.deepEqual(replay(seed,inputs,c),state);runs.push(summary)}groups.push({profile,policy,config:c,wins:runs.filter(r=>r.status==='won').length,losses:runs.filter(r=>r.status==='lost').length,timeouts:runs.filter(r=>r.status==='timeout').length,meanTicks:runs.reduce((a,r)=>a+r.ticks,0)/count,meanDamageTaken:runs.reduce((a,r)=>a+5-r.hp,0)/count,runs})}writeFileSync(new URL('../evidence/balance.json',import.meta.url),JSON.stringify({count,groups},null,2));console.log(process.argv.includes("--json")?JSON.stringify({count,groups:groups.map(({runs,config,...g})=>g)}):groups.map(({runs,config,...g})=>g));
