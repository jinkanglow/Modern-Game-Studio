import {verifyRegression} from './regression-evidence.mjs';
import {readFileSync} from 'node:fs';
let regression='BLOCKED';try{if(verifyRegression(JSON.parse(readFileSync('evidence/regression-v150.json','utf8')),'evidence/regression-v150'))regression='PASS';}catch{}
const gates={regression,universalAuthority:'BLOCKED',mutationGraph:'BLOCKED',maintenanceTimeBudget:'BLOCKED',longDurationGameplay:'BLOCKED',independentEvidence:'BLOCKED'};console.log(JSON.stringify({release:'15.0.0',status:'BLOCKED',gates,evidenceScope:'local reports only; not independent attestation'},null,2));process.exitCode=1;
