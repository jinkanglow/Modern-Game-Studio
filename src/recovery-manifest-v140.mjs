import {EvidenceCursor} from './evidence-cursor-v136.mjs';
import {hash} from './experiment-ledger.mjs';
import {existsSync,statSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
// Offline snapshot builder; root is constant size, pages are immutable and chained.
export class RecoveryManifest extends EvidenceCursor {
 build(){if(existsSync(this.pending))throw Error('pending intent');const genesis=this.read(this.path);if(hash(genesis.contract)!==hash(this.contract)||genesis.seq!==0)throw Error('genesis');this.progress=genesis;let page=[],previous=null,pages=0;const flush=()=>{if(!page.length)return;const body={previous,entries:page};previous=hash(body);this.write(join(this.root,`manifest-${previous}.json`),body);pages++;page=[];};for(const record of this.records()){this.progress=this.advance(record);if(page.length===64)flush();page.push({seq:this.progress.seq,head:this.progress.head,state:this.progress.state});}flush();const root={genesis:hash(genesis),pages,head:previous,progress:this.progress};this.write(join(this.root,'manifest.root'),root);return root;}
 *pages(){const root=this.read(join(this.root,'manifest.root'));let head=root.head;for(let i=0;i<root.pages;i++){if(!/^[a-f0-9]{64}$/.test(head))throw Error('manifest link');const p=this.read(join(this.root,`manifest-${head}.json`));if(hash(p)!==head||!p.entries.length||p.entries.length>64)throw Error('manifest page');yield p;head=p.previous;}if(head!==null)throw Error('manifest tail');}
}
