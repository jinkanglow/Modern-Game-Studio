import {inventoryV2} from './segments-v2.mjs';
import {ArchiveIntegrity} from './archive-integrity.mjs';
import {writeArchive,readArchive,readSegments,appendSegments} from './receipt-archive.mjs';
import {ReceiptIndex} from './receipt-index.mjs';
import {Journal} from './journal.mjs';
import {CampaignV2,migrationEnvelope,verifyMigration} from './campaign-v2.mjs';
import {withStorageLock} from './storage-lock.mjs';
import {syncDir} from './segments.mjs';
import {readHead,publishHead,assertHead} from './manifest.mjs';
import {createHash,randomUUID} from 'node:crypto';
import {openSync,closeSync,writeFileSync,readFileSync,fsyncSync,linkSync,unlinkSync,readdirSync,renameSync,existsSync,realpathSync,mkdirSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {isDeepStrictEqual as equal} from 'node:util';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const read=p=>{const e=JSON.parse(readFileSync(p,'utf8'));if(hash(e.body)!==e.digest)throw Error('v2 integrity');return e;};
function publish(dir,name,body,fault,replace=false){if(fault!==undefined&&!['beforePublish','afterPublish'].includes(fault))throw Error('fault');const tmp=join(dir,`.${randomUUID()}.tmp`);let fd;try{fd=openSync(tmp,'wx',0o600);writeFileSync(fd,JSON.stringify({body,digest:hash(body)}));fsyncSync(fd);closeSync(fd);fd=undefined;if(fault==='beforePublish')process.kill(process.pid,'SIGKILL');if(replace)renameSync(tmp,join(dir,name));else linkSync(tmp,join(dir,name));syncDir(dir);if(fault==='afterPublish')process.kill(process.pid,'SIGKILL');}finally{if(fd!==undefined)closeSync(fd);if(existsSync(tmp))unlinkSync(tmp);}}
// Offline branch migration: legacy source must remain frozen and available. Never overwrite it.
export function migrateJournal(source,dest,{limit=64,fault}={}){
 source=realpathSync(source);dest=resolve(dest);mkdirSync(dest,{recursive:true});dest=realpathSync(dest);const nested=(a,b)=>{const r=relative(a,b);return !r||(!r.startsWith('../')&&r!=='..');};if(nested(source,dest)||nested(dest,source))throw Error('separate storage required');
 const legacy=new Journal(source,{checkpoint:false}).snapshot();const head=readHead(source);if(head.version!==legacy.version)throw Error('source changed');const envelope=migrationEnvelope(legacy.campaign,limit);
 return withStorageLock(dest,()=>{if(readdirSync(dest).some(n=>!n.startsWith('.')))throw Error('destination not empty');const body={schema:2,source,legacyVersion:legacy.version,legacyHead:head.head,legacyDigest:hash(legacy),legacyReceipts:hash(legacy.receipts),envelope};publish(dest,'migration.json',body,fault);publishHead(dest,legacy.version,hash(body));return body;});
}
export class JournalV2 {
 #dir;#game;#receipts=new Map();#head;#base;#poison=false;#disk=false;#archive;#integrity=new ArchiveIntegrity();
 constructor(dir,{checkpoint=true,diskIndex=false}={}){this.#dir=resolve(dir);withStorageLock(this.#dir,()=>{if(diskIndex){this.#receipts=new ReceiptIndex(this.#dir,[],{staging:true});this.#disk=true;}try{this.#load(checkpoint);if(diskIndex)this.#receipts.publish();}catch(e){if(diskIndex)this.#receipts.close();throw e;}});}
 close(){if(this.#disk){this.#receipts.close();this.#disk=false;}this.#poison=true;}
 receipt(id){if(this.#poison)throw Error('reopen v2');return structuredClone(this.#receipts.get(id));}
 #load(useCheckpoint){
 const e=read(join(this.#dir,'migration.json')),b=e.body;if(b.schema!==2)throw Error('schema');this.#base=b.legacyVersion;this.#head=e.digest;
 const {records}=inventoryV2(this.#dir,this.#base,e.digest);const names={length:records.size};const record=v=>records.get(v);
 const anchor=readHead(this.#dir);const at=v=>v===this.#base?e.digest:v>this.#base&&v<=this.#base+names.length?record(v).digest:undefined;
 if(anchor&&(anchor.version<this.#base||anchor.head!==at(anchor.version)))throw Error('v2 manifest divergence');
 let start=0;const path=join(this.#dir,'.checkpoint-v2.json');
 if(useCheckpoint&&existsSync(path)){
 const cp=read(path).body;const s=cp.state;const archived=cp.schema>=3;const receipts=cp.schema===4?readSegments(this.#dir,cp.archive):archived?readArchive(this.#dir,cp.archive):s.receipts;if(![2,3,4].includes(cp.schema)||cp.migration!==e.digest||!Number.isSafeInteger(s.version)||s.version<this.#base||cp.head!==at(s.version)||(archived?cp.archive?.count!==s.version:!Array.isArray(s.receipts)||s.receipts.length!==s.version))throw Error('v2 checkpoint binding');
 const bound=s.version===this.#base?hash(b.envelope.body.state):record(s.version).body.state;
 if(hash(s.campaign)!==bound)throw Error('v2 checkpoint campaign binding');
 const legacyHash=createHash('sha256');legacyHash.update('[');let i=0;
 for(const r of receipts){if(r.version!==i+1||r.request.expectedVersion!==i||this.#receipts.has(r.request.id))throw Error('v2 checkpoint receipt');if(i>=this.#base&&!equal(r.request,record(i+1).body.request))throw Error('v2 checkpoint receipt binding');if(i<this.#base)legacyHash.update((i?',':'')+JSON.stringify(r));this.#receipts.set(r.request.id,r);i++;}
 if(i!==s.version||legacyHash.update(']').digest('hex')!==cp.legacyReceipts||(b.legacyReceipts!==undefined&&b.legacyReceipts!==cp.legacyReceipts))throw Error('v2 checkpoint legacy receipts');
 if(cp.schema===4)this.#archive=structuredClone(cp.archive);this.#game=CampaignV2.hydrate(s.campaign);this.#head=cp.head;start=s.version-this.#base;
 }else{const legacy=new Journal(b.source,{checkpoint:false}).snapshot();if(hash(legacy)!==b.legacyDigest||legacy.version!==b.legacyVersion||readHead(b.source).head!==b.legacyHead)throw Error('legacy boundary changed');this.#game=verifyMigration(b.envelope,legacy.campaign);for(const r of legacy.receipts)this.#receipts.set(r.request.id,r);}
 for(let i=start+1;i<=names.length;i++){const r=record(this.#base+i);const receipt=this.#apply(r.body.request);if(receipt.version!==r.body.version||hash(this.#game.snapshot())!==r.body.state)throw Error('v2 replay');this.#head=r.digest;}
 if(!anchor||anchor.version!==this.#receipts.size)publishHead(this.#dir,this.#receipts.size,this.#head);
 }
 checkpoint({fault,schema=2,verification="full"}={}){return withStorageLock(this.#dir,()=>{if(!["full","cached"].includes(verification)||verification==="cached"&&schema!==4)throw Error("verification policy");if(![2,3,4].includes(schema))throw Error("checkpoint schema");const state=schema>=3?this.compactSnapshot():this.snapshot();assertHead(this.#dir,state.version,this.#head);const migration=read(join(this.#dir,'migration.json')).digest;if(this.#disk)this.#receipts.assertCurrent();if(schema===4){if(this.#archive){if(verification==="cached")this.#integrity.verify(this.#dir,this.#archive);else for(const _ of readSegments(this.#dir,this.#archive)){}}const start=this.#archive?.count??0;const values=this.#disk?this.#receipts.values(start):Array.from(this.#receipts.values()).slice(start);const archive=appendSegments(this.#dir,this.#archive,values,this.#base,state.version);publish(this.#dir,'.checkpoint-v2.json',{schema:4,migration,head:this.#head,state,archive,legacyReceipts:archive.legacyReceipts},fault,true);this.#archive=archive;return;}if(schema===3){const archive=writeArchive(this.#dir,this.#receipts.values(),this.#base);publish(this.#dir,'.checkpoint-v2.json',{schema:3,migration,head:this.#head,state,archive,legacyReceipts:archive.legacyReceipts},fault,true);return;}publish(this.#dir,'.checkpoint-v2.json',{schema:2,migration,head:this.#head,state,legacyReceipts:hash(state.receipts.slice(0,this.#base))},fault,true);});}
 #apply(r,store=true){if(!r||Object.keys(r).sort().join()!=='command,expectedVersion,id'||typeof r.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(r.id)||r.expectedVersion!==this.#receipts.size||this.#receipts.has(r.id))throw Error('v2 request');const c=r.command;if(c?.kind==='tickBatch'){if(Object.keys(c).sort().join()!=='inputs,kind'||!Array.isArray(c.inputs)||c.inputs.length<1||c.inputs.length>120)throw Error('batch shape');for(const input of c.inputs)this.#game.dispatch({kind:'tick',input});}else this.#game.dispatch(c);const receipt={request:r,version:r.expectedVersion+1};if(store)this.#receipts.set(r.id,receipt);return receipt;}
 compactSnapshot(){if(this.#poison)throw Error("reopen v2");return {version:this.#receipts.size,campaign:this.#game.snapshot()};}
 snapshot(){if(this.#poison)throw Error('reopen v2');return {version:this.#receipts.size,campaign:this.#game.snapshot(),receipts:structuredClone([...this.#receipts.values()])};}
 // Explicit atomic group: contiguous new requests or an exact historical retry.
 executeGroup(requests,{fault}={}){
  if(!Array.isArray(requests)||requests.length<2||requests.length>64||! [undefined,'beforePublish','afterPublish','afterHead','afterIndex'].includes(fault))throw Error('group options');
  return withStorageLock(this.#dir,()=>{
   if(this.#poison)throw Error('reopen v2');
   const base=this.#receipts.size;assertHead(this.#dir,base,this.#head);if(this.#disk)this.#receipts.assertCurrent();
   const rs=JSON.parse(JSON.stringify(requests));if(!equal(rs,requests)||new Set(rs.map(r=>r.id)).size!==rs.length)throw Error('group request');
   const prior=rs.map(r=>this.#receipts.get(r.id));
   if(prior.some(Boolean)){if(!prior.every((p,i)=>p&&equal(p.request,rs[i])&&(i===0||p.version===prior[i-1].version+1)))throw Error('group conflict');return structuredClone(prior);}
   const original=this.#game,store=this.#receipts;let publishing=false;const staged=new Map(),records=[];let head=this.#head;
   this.#game=original.fork();this.#receipts={get size(){return base+staged.size;},has:id=>staged.has(id)||store.has(id)};
   try{
    for(const r of rs){const receipt=this.#apply(r,false);staged.set(r.id,receipt);const body={version:receipt.version,previous:head,request:r,state:hash(this.#game.snapshot())};head=hash(body);records.push({body,digest:head});}
    const start=base+1,end=base+rs.length;publishing=true;
    publish(this.#dir,`segment-v2-${start}-${end}.json`,{schema:1,start,end,records},['beforePublish','afterPublish'].includes(fault)?fault:undefined);
    publishHead(this.#dir,end,head);if(fault==='afterHead')process.kill(process.pid,'SIGKILL');
    this.#receipts=store;if(this.#disk)store.setMany([...staged.values()]);else for(const [id,r] of staged)store.set(id,r);
    if(fault==='afterIndex')process.kill(process.pid,'SIGKILL');this.#head=head;return structuredClone([...staged.values()]);
   }catch(e){this.#game=original;this.#receipts=store;if(publishing)this.#poison=true;throw e;}
  });
 }
 execute(request,{fault,trace}={}){const start=performance.now();let last=start;const mark=name=>{const now=performance.now();if(trace)trace[name]=now-last;last=now;};return withStorageLock(this.#dir,()=>{mark("lockMs");if(this.#poison)throw Error('reopen v2');const r=JSON.parse(JSON.stringify(request));if(!equal(r,request))throw Error('non JSON request');if(this.#disk){assertHead(this.#dir,this.#receipts.size,this.#head);this.#receipts.assertCurrent();}const prior=this.#receipts.get(r.id);if(prior){if(!equal(prior.request,r))throw Error('id conflict');return structuredClone(prior);}assertHead(this.#dir,this.#receipts.size,this.#head);mark("admissionMs");const original=this.#game;const receipts=this.#receipts;this.#game=original.fork();mark("forkMs");let publishing=false;try{const receipt=this.#apply(r,false);mark("applyMs");const body={version:receipt.version,previous:this.#head,request:r,state:hash(this.#game.snapshot())};mark("stateHashMs");publishing=true;publish(this.#dir,`${receipt.version}.json`,body,fault);mark("recordPublishMs");publishHead(this.#dir,receipt.version,hash(body));mark("headPublishMs");this.#head=hash(body);this.#receipts.set(r.id,receipt);mark("indexMs");return structuredClone(receipt);}catch(e){this.#game=original;this.#receipts=receipts;if(publishing)this.#poison=true;throw e;}});}
}
