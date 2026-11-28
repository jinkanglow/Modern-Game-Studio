import {Campaign,definition} from '../templates/web/campaign.mjs';
import {decide} from '../templates/web/autoplayer.mjs';
import {auditEconomy} from './economy-oracle.mjs';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function longitudinal({seeds=[0,1,2,3],stages=6,limit=1800}={}){
 if(!Array.isArray(seeds)||!seeds.length||seeds.length>100||new Set(seeds).size!==seeds.length||seeds.some(s=>!Number.isInteger(s)||s<0||s>0xffffffff)||!Number.isInteger(stages)||stages<1||stages>40||!Number.isInteger(limit)||limit<1||limit>2400)throw Error('experiment budget');
 const runs=[];
 for(const seed of seeds)for(const policy of ['save','forge']){
  const g=new Campaign(seed),rows=[];let total=0;
  for(let stage=0;stage<stages;stage++){
   let w=g.worldView();for(let i=0;i<limit&&w.status==='playing';i++){g.dispatch({kind:'tick',input:decide(w,'tactical')});w=g.worldView();}
   total+=w.tick;const s=g.view();auditEconomy(definition,s.economy);const b=Object.fromEntries(s.economy.balances[0][1]);
   rows.push({stage:stage+1,status:w.status==='playing'?'TIMEOUT':w.status.toUpperCase(),ticks:w.tick,hp:w.p.hp,kills:w.enemies.filter(e=>!e.hp).length,ore:b.ore||0,xp:b.xp||0,damage:w.c.damage});
   if(w.status!=='won'||stage===stages-1)break;
   if(policy==='forge'&&!s.equipped&&(b.ore||0)>=2)g.dispatch({kind:'forge'});
   g.dispatch({kind:'advance'});
  }
  const snapshot=g.snapshot();const restored=Campaign.restore(snapshot);if(JSON.stringify(restored.snapshot())!==JSON.stringify(snapshot))throw Error('replay');
  runs.push({seed,policy,completed:rows.filter(r=>r.status==='WON').length,ticks:total,rows,replay:true});
 }
 const groups=['save','forge'].map(policy=>{const r=runs.filter(x=>x.policy===policy);return {policy,runs:r.length,completed:r.reduce((n,x)=>n+x.completed,0),full:r.filter(x=>x.completed===stages).length,ticks:r.reduce((n,x)=>n+x.ticks,0),finalOre:r.reduce((n,x)=>n+x.rows.at(-1).ore,0)/r.length};});
 return {version:'5.1.0',seeds,stages,limit,runs,groups};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const r=longitudinal();writeFileSync(new URL('../evidence/longitudinal.json',import.meta.url),JSON.stringify(r,null,2));console.log(JSON.stringify(r.groups));}
