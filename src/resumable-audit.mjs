import {assertFence} from './storage-fence.mjs';
import {openSync,closeSync,readSync,fstatSync,readFileSync,writeFileSync,fsyncSync,renameSync,existsSync,constants} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const identity=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].map(String);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Offline, cooperating owner only. Audit evidence is not a reclamation authorization.
export function auditSegment(dir,name,{maxBytes=65536,startSeq=0,startHead=null,endSeq,endHead,linked=false,requireComplete=false,profile=false}={}){
 const started=performance.now();assertFence(dir);
 if(!/^\.intent-sealed-\d+-\d+\.ndjson$/.test(name)||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>1048576||!Number.isSafeInteger(startSeq)||startSeq<0||!Number.isSafeInteger(endSeq)||endSeq<=startSeq||!((linked&&endHead===null)||/^[a-f0-9]{64}$/.test(endHead)))throw Error('audit contract');
 const path=join(dir,name),cursor=join(dir,name+'.audit.json'),fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const stat=fstatSync(fd,{bigint:true});if(!stat.isFile()||stat.size>BigInt(Number.MAX_SAFE_INTEGER))throw Error('audit file');const id=identity(stat),contract={name,startSeq,startHead,endSeq,endHead,id};let b={contract,offset:0,seq:startSeq,head:startHead,tail:'',done:false};
 if(existsSync(cursor)){const e=JSON.parse(readFileSync(cursor,'utf8'));if(hash(e.body)!==e.digest||!same(e.body.contract,contract))throw Error('audit cursor identity');b=e.body;}
 if(requireComplete){if(!b.done||b.offset!==Number(stat.size)||b.tail!==''||b.seq!==endSeq||! /^[a-f0-9]{64}$/.test(b.head))throw Error("completed audit required");return {bytes:0,offset:b.offset,seq:b.seq,head:b.head,done:true};}
 const setupMs=performance.now()-started,readStart=performance.now();const buf=Buffer.alloc(Math.min(maxBytes,Number(stat.size)-b.offset));const n=readSync(fd,buf,0,buf.length,b.offset);const readMs=performance.now()-readStart,verifyStart=performance.now();let data=Buffer.concat([Buffer.from(b.tail,'base64'),buf.subarray(0,n)]),start=0;
 for(let i=0;i<data.length;i++)if(data[i]===10){if(i-start>16*1024*1024)throw Error('audit record limit');const e=JSON.parse(data.subarray(start,i).toString('utf8'));if(hash(e.body)!==e.digest||e.body.seq!==b.seq+1||e.body.previous!==b.head)throw Error('audit chain');b.seq=e.body.seq;b.head=e.digest;start=i+1;}
 const tail=data.subarray(start);if(tail.length>16*1024*1024)throw Error('audit record limit');b.tail=tail.toString('base64');b.offset+=n;b.done=b.offset===Number(stat.size);if(b.done&&(tail.length||b.seq!==endSeq||(endHead!==null&&b.head!==endHead)))throw Error('audit anchor');if(!same(identity(fstatSync(fd,{bigint:true})),id))throw Error('archive changed');
 const verifyMs=performance.now()-verifyStart,publishStart=performance.now();const tmp=cursor+'.'+randomUUID()+'.tmp',out=openSync(tmp,'wx',0o600);try{writeFileSync(out,JSON.stringify({body:b,digest:hash(b)}));fsyncSync(out);}finally{closeSync(out);}renameSync(tmp,cursor);const d=openSync(dir,'r');try{fsyncSync(d);}finally{closeSync(d);}return {bytes:n,offset:b.offset,seq:b.seq,head:b.head,done:b.done,...(profile?{phases:{setupMs,readMs,verifyMs,publishMs:performance.now()-publishStart}}:{})};
 }finally{closeSync(fd);}
}
