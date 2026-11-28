import {readFileSync} from 'node:fs';
// Local evidence only. No production approval without independently verified missing gates.
const log=readFileSync(new URL('../evidence/core-v120.log',import.meta.url),'utf8');
const complete=/^# tests (\d+)$/m.exec(log),passed=/^# pass (\d+)$/m.exec(log),failed=/^# fail (\d+)$/m.exec(log);
const regression=complete&&passed&&failed&&complete[1]===passed[1]&&failed[1]==='0'?'PASS':'BLOCKED';
const gates={regression,universalAuthority:'BLOCKED',mutationGraph:'BLOCKED',maintenanceTimeBudget:'BLOCKED',longDurationGameplay:'BLOCKED',independentEvidence:'BLOCKED'};
console.log(JSON.stringify({release:'12.0.0',status:'BLOCKED',gates},null,2));process.exitCode=1;
