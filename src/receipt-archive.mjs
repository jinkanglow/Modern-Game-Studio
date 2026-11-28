import {createHash,randomUUID} from 'node:crypto';
import {openSync,closeSync,writeSync,readSync,fsyncSync,linkSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {syncDir} from './segments.mjs';
const max=8*1024*1024;
// Immutable content-addressed NDJSON; caller holds storage authority.
export function writeArchive(dir,receipts,base,start=0){
 const tmp=join(dir,`.archive-${randomUUID()}.tmp`),fd=openSync(tmp,'wx',0o600);const h=createHash('sha256'),legacy=createHash('sha256');legacy.update('[');let count=start;
 try{for(const r of receipts){const json=JSON.stringify(r),line=Buffer.from(json+'\n');if(line.length>max)throw Error('archive record too large');if(r.version!==++count)throw Error('archive order');if(count<=base)legacy.update((count===1?'':',')+json);let offset=0;while(offset<line.length)offset+=writeSync(fd,line,offset,line.length-offset);h.update(line);}fsyncSync(fd);const digest=h.digest('hex'),name=`.receipt-archive-${digest}.ndjson`;try{linkSync(tmp,join(dir,name));}catch(e){if(e.code!=='EEXIST')throw e;}const result={count,...(start?{start}:{}),digest,legacyReceipts:legacy.update(']').digest('hex')};for(const _ of readArchive(dir,result)){}syncDir(dir);return result;}finally{closeSync(fd);unlinkSync(tmp);}
}
export function* readArchive(dir,a){if(!a||!Number.isSafeInteger(a.count)||a.count<0||!Number.isSafeInteger(a.start??0)||(a.start??0)<0||(a.start??0)>a.count||typeof a.digest!=='string'||!/^[a-f0-9]{64}$/.test(a.digest))throw Error('archive descriptor');const fd=openSync(join(dir,`.receipt-archive-${a.digest}.ndjson`),'r'),buf=Buffer.alloc(65536),h=createHash('sha256');let pending=Buffer.alloc(0),count=a.start??0;try{let n;while((n=readSync(fd,buf,0,buf.length,null))){const chunk=buf.subarray(0,n);h.update(chunk);pending=Buffer.concat([pending,chunk]);let end;while((end=pending.indexOf(10))>=0){if(end>=max)throw Error('archive record too large');const r=JSON.parse(pending.subarray(0,end).toString('utf8'));pending=pending.subarray(end+1);if(r.version!==++count||count>a.count)throw Error('archive order');yield r;}if(pending.length>=max)throw Error('archive record too large');}if(pending.length||count!==a.count||h.digest('hex')!==a.digest)throw Error('archive integrity');}finally{closeSync(fd);}}

// Manifest order is verified independently of the checkpoint digest.
export function* readSegments(dir,a){
 if(!a||!Array.isArray(a.segments)||!Number.isSafeInteger(a.count)||a.count<0)throw Error('segment manifest');
 let end=0;for(const seg of a.segments){if((seg.start??0)!==end||seg.count<=end)throw Error('segment continuity');yield* readArchive(dir,seg);end=seg.count;}if(end!==a.count)throw Error('segment count');
}
export function appendSegments(dir,prior,receipts,base,version){
 const segments=prior?structuredClone(prior.segments):[];const start=prior?.count??0;
 if(start>version||start<base&&prior)throw Error('segment boundary');
 if(version>start)segments.push(writeArchive(dir,receipts,base,start));
 return {count:version,segments,legacyReceipts:prior?.legacyReceipts??segments[0]?.legacyReceipts??createHash('sha256').update('[]').digest('hex')};
}
