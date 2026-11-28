// Local deterministic candidate qualification, inspired by EvoSkill. No model runner.
import {run} from './strategy-v168.mjs';
import {Campaign} from '../templates/web/campaign.mjs';
import {pathToFileURL} from 'node:url';
export function evaluate(seeds=[3011,4001,5003]){const rows=[];for(const seed of seeds)for(const profile of ['attrition','burst']){const baseline=run(new Campaign(seed,profile,true,true,true),'parry'),candidate=run(new Campaign(seed,profile,true,true,true),'timed');rows.push({seed,profile,baseline,candidate});}const regressions=rows.filter(r=>r.baseline.status==='won'&&r.candidate.status!=='won');return {candidate:'reserve attack opportunity for timed parry',rows,regressions:regressions.length,status:regressions.length?'REJECTED':'REVIEW_REQUIRED',promotion:'NONE',scope:'local scripted policy evaluation, not independent skill-agent benchmark'};}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(evaluate(),null,2));
