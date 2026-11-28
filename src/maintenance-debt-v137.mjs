import {ExperimentLedger,hash} from './experiment-ledger.mjs';import {existsSync} from 'node:fs';import {join} from 'node:path';
export class MaintenanceDebt extends ExperimentLedger{
 constructor(root,contract){super(root,contract);this.file=join(root,'maintenance-debt.json');this.debt=existsSync(this.file)?this.read(this.file):{contract,dueSince:null,attempts:0,removed:0,bytes:0};if(hash(this.debt.contract)!==hash(contract))throw Error('maintenance contract');}
 save(){this.write(this.file,this.debt);}
 due(tick){if(this.debt.dueSince===null)this.debt.dueSince=tick;this.debt.attempts++;this.save();}
 complete(result){this.debt.removed+=result.removed;this.debt.bytes+=result.bytes??0;this.debt.dueSince=null;this.save();}
}
