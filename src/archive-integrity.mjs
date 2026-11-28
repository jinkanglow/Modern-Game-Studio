import {lstatSync} from 'node:fs';
import {join} from 'node:path';
import {readArchive} from './receipt-archive.mjs';
// Process-local optimization, not a cryptographic proof of unchanged bytes.
export class ArchiveIntegrity {
 #verified=new Map();
 verify(dir,manifest){
  if(!manifest||!Array.isArray(manifest.segments)||!Number.isSafeInteger(manifest.count)||manifest.count<0)throw Error('segment manifest');
  let end=0,scanned=0,reused=0;const next=new Map();
  for(const seg of manifest.segments){
   if((seg.start??0)!==end||!Number.isSafeInteger(seg.count)||seg.count<=end||!/^[a-f0-9]{64}$/.test(seg.digest))throw Error('segment continuity');
   const path=join(dir,`.receipt-archive-${seg.digest}.ndjson`);
   const identity=()=>{const s=lstatSync(path,{bigint:true});if(!s.isFile())throw Error('archive file type');return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');};
   const before=identity(),key=JSON.stringify([path,end,seg.count,seg.digest]);
   if(this.#verified.get(key)===before)reused+=seg.count-end;
   else{for(const _ of readArchive(dir,seg))scanned++;if(identity()!==before)throw Error('archive changed during verification');}
   next.set(key,before);end=seg.count;
  }
  if(end!==manifest.count)throw Error('segment count');this.#verified=next;return {scanned,reused};
 }
}
