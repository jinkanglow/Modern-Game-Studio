import {adapters,candidate} from './assurance.mjs';
import {decide} from './autoplayer.mjs';
import {predictive} from './predictive.mjs';
// Identical exogenous dropout schedule and horizon for both controllers.
export function evaluate(game,contract,actions,{mode='closed',trial=0,delay=3,errorRate=.05,horizon=1200,policy='cautious'}={}){
 if(!Object.hasOwn(adapters,game)||!['open','closed'].includes(mode)||!['objective','aggressive','cautious','tactical'].includes(policy)||!Number.isSafeInteger(trial)||trial<0||trial>0xffffffff||!Number.isSafeInteger(delay)||delay<0||delay>120||!Number.isSafeInteger(horizon)||horizon<1||horizon>36000||!Number.isFinite(errorRate)||errorRate<0||errorRate>1||!Array.isArray(actions)||actions.length>36000)throw Error('feedback contract');
 const a=adapters[game],s=a.create(contract),neutral=game==='arena'?0:{};let rng=trial,omissions=0,decisions=0;const executed=[],dropouts=[];
 for(let i=0;i<horizon&&s.status==='playing';i++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;const drop=rng/2**32<errorRate;dropouts.push(drop);
  let input=neutral;if(i>=delay){if(mode==='closed'){input=game==='arena'?predictive(s).dx:decide(s,policy);decisions++}else input=actions[i-delay]??neutral; if(drop){input=neutral;omissions++}}
  executed.push(structuredClone(input));a.step(s,input);
 }
 return {outcome:s.status==='playing'?'TIMEOUT':s.status.toUpperCase(),ticks:executed.length,omissions,decisions,executed,dropouts,snapshot:a.snapshot(s)};
}
export function paired(game,contract,options={}){const base=candidate(game,contract);if(base.status!=='SOLVABLE')return {status:'UNKNOWN'};return {status:'EVALUATED',open:evaluate(game,contract,base.actions,{...options,mode:'open'}),closed:evaluate(game,contract,base.actions,{...options,mode:'closed'})}}
