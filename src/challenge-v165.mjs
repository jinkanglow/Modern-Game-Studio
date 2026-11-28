import {game} from '../templates/qualification/challenge/game.mjs';
import {route} from './project-qualification.mjs';
import {productionPlan} from './production-skills.mjs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export function observe(fault){const g=game(fault);g.attack('a');g.attack('a');g.reward('r');g.reward('r');for(let i=0;i<5;i++)g.move(1);return g.state()}
export function diagnoseState(s){const hits=[];if(s.hp!==8)hits.push({cause:'duplicate-hit',skill:'gameplay',tool:'combat:divergence'});if(s.gold!==5)hits.push({cause:'duplicate-reward',skill:'economy-campaign',tool:'economy:adaptive'});if(s.x!==3)hits.push({cause:'wall-bypass',skill:'gameplay',tool:'autoplay'});for(const h of hits)if(!productionPlan(h.skill).tools.includes(h.tool))throw Error('unregistered diagnostic');return {status:hits.length===1?'HYPOTHESIS':hits.length?'INVESTIGATE':'NO_OBSERVED_FAILURE',hits}}
export function benchmark(){const cases=['duplicate-hit','duplicate-reward','wall-bypass','none'];const rows=cases.map(fault=>{const observed=observe(fault),diagnosis=diagnoseState(observed),expected=fault==='none'?[]:[fault],actual=diagnosis.hits.map(x=>x.cause);return {fault,observed,diagnosis,correct:JSON.stringify(expected)===JSON.stringify(actual),baselineCorrect:fault==='none',corrected:observe('none')}});return {rows,correct:rows.filter(r=>r.correct).length,baselineCorrect:rows.filter(r=>r.baselineCorrect).length,scope:'authored deterministic cases; baseline always abstains; not agent comparison or independent holdout'}}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(benchmark(),null,2));
