import {Journal} from './journal.mjs';
import {compact} from './segments.mjs';
export class PersistencePolicy {
 #journal; #dir; #interval; #limit; #retain;
 constructor(dir,{interval=100,limit=256,retain=20}={}){if(!Number.isSafeInteger(interval)||interval<1||!Number.isSafeInteger(limit)||limit<2||limit>4096||!Number.isSafeInteger(retain)||retain<0)throw Error('policy options');this.#dir=dir;this.#journal=new Journal(dir);this.#interval=interval;this.#limit=limit;this.#retain=retain;}
 snapshot(){return this.#journal.snapshot();}
 execute(request){const before=this.snapshot().version;const receipt=this.#journal.execute(request);let maintenance='NOT_DUE';if(receipt.version>before&&receipt.version%this.#interval===0){try{this.#journal.checkpoint();compact(this.#dir,{limit:this.#limit,retain:this.#retain});maintenance='PASS';}catch(e){maintenance='FAILED: '+e.message;}}return {receipt,maintenance};}
}
