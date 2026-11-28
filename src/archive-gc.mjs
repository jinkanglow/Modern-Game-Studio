import {readdirSync,readFileSync,lstatSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {withStorageLock} from './storage-lock.mjs';
import {readArchive,readSegments} from './receipt-archive.mjs';
import {syncDir} from './segments.mjs';
import {readHead} from './manifest.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const name=d=>`.receipt-archive-${d}.ndjson`;
// Offline maintenance: no external checkpoint copies or concurrent non-cooperating writers.
export function collectArchives(dir,{dryRun=true}={}){
 return withStorageLock(dir,()=>{
  const read=n=>{const e=JSON.parse(readFileSync(join(dir,n),'utf8'));if(hash(e.body)!==e.digest)throw Error('maintenance integrity');return e;};
  const cp=read('.checkpoint-v2.json').body,m=read('migration.json'),head=readHead(dir);
  if(!head||cp.migration!==m.digest||cp.state.version!==head.version||cp.head!==head.head||![2,3,4].includes(cp.schema))throw Error('maintenance requires current checkpoint');
  const live=new Set();
  if(cp.schema>=3){if(cp.archive.count!==cp.state.version)throw Error('archive count');for(const _ of (cp.schema===4?readSegments(dir,cp.archive):readArchive(dir,cp.archive))){}for(const a of cp.schema===4?cp.archive.segments:[cp.archive])live.add(name(a.digest));}
  const candidates=[];for(const n of readdirSync(dir).sort()){if(!/^\.receipt-archive-[a-f0-9]{64}\.ndjson$/.test(n)||live.has(n))continue;const s=lstatSync(join(dir,n));if(!s.isFile()||s.isSymbolicLink())throw Error('unsafe archive entry');candidates.push({name:n,bytes:s.size});}
  if(!dryRun){for(const c of candidates)unlinkSync(join(dir,c.name));syncDir(dir);}
  return {dryRun,retained:[...live],candidates,bytes:candidates.reduce((n,c)=>n+c.bytes,0)};
 });
}
