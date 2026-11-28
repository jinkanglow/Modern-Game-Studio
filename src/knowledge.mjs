import {readFileSync} from 'node:fs';
const registry=JSON.parse(readFileSync(new URL('../knowledge/principles.json',import.meta.url)));
const bindings={'PCG-001':'1000 seeds: all floor connected and objectives reachable','RUN-001':'terminal immutable'};
export function compile(){return registry.map(p=>({id:p.id,principle:p.principle,sources:p.sources,testName:bindings[p.id]??null,status:'NOT RUN',requiredEvidence:bindings[p.id]?['test execution log']:['runtime audio capture']}))}
if(process.argv[1]&&process.argv[1].endsWith('knowledge.mjs'))console.log(JSON.stringify(compile(),null,2));
