import {RecoveryLedger} from './experiment-ledger-v137.mjs';
import {hash} from './experiment-ledger.mjs';
import {existsSync} from 'node:fs';import {join} from 'node:path';
// Derived checkpoint: authoritative recovery always precedes publication.
export class BatchedManifestLedger extends RecoveryLedger {
 publishProgress({force=false,fault}={}){const path=join(this.root,'manifest-v142.root'),genesis=hash(this.read(this.path)),old=existsSync(path)?this.read(path):null;if(old){const p=this.read(join(this.root,`manifest-v142-${old.head}.json`));if(hash(p)!==old.head||hash(p.progress)!==hash(old.progress)||old.genesis!==genesis||old.progress.seq>this.progress.seq)throw Error('manifest conflict');if(old.progress.seq===this.progress.seq){if(hash(old.progress)!==hash(this.progress))throw Error('manifest conflict');return false;}}if(!force&&this.progress.seq-(old?.progress.seq??0)<64)return false;const body={previous:old?.head??null,progress:this.progress},head=hash(body);this.write(join(this.root,`manifest-v142-${head}.json`),body);if(fault==='page')process.kill(process.pid,'SIGKILL');this.write(path,{genesis,head,progress:this.progress});if(fault==='root')process.kill(process.pid,'SIGKILL');return true;}
 async open(runtime,state){const result=await super.open(runtime,state);this.publishProgress({force:true});return result;}
 async submit(...args){const result=await super.submit(...args);this.publishProgress();return result;}
}
