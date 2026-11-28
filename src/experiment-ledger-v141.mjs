import {RecoveryLedger} from './experiment-ledger-v137.mjs';
import {hash} from './experiment-ledger.mjs';
import {existsSync} from 'node:fs';import {join} from 'node:path';
// Derived checkpoint, never a substitute for authoritative evidence validation.
export class ManifestLedger extends RecoveryLedger {
 publishProgress(){const path=join(this.root,'manifest-v141.root');const genesis=hash(this.read(this.path));let old=existsSync(path)?this.read(path):null;if(old&&(old.genesis!==genesis||old.progress.seq>this.progress.seq))throw Error('manifest rollback');if(old?.progress.seq===this.progress.seq){if(hash(old.progress)!==hash(this.progress))throw Error('manifest conflict');return;}const body={previous:old?.head??null,progress:this.progress};const head=hash(body);this.write(join(this.root,`manifest-v141-${head}.json`),body);this.write(path,{genesis,head,progress:this.progress});}
 async open(runtime,state){const result=await super.open(runtime,state);const path=join(this.root,'manifest-v141.root');if(existsSync(path)){const r=this.read(path),p=this.read(join(this.root,`manifest-v141-${r.head}.json`));if(hash(p)!==r.head||hash(p.progress)!==hash(r.progress))throw Error('manifest head');}this.publishProgress();return result;}
 async submit(...args){const result=await super.submit(...args);this.publishProgress();return result;}
}
