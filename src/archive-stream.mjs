import {openSync,readSync,closeSync,constants} from 'node:fs';
// Bounded byte buffer; reject oversized or unterminated records.
export function* archiveLines(path,{maxRecordBytes=16*1024*1024}={}){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);const buf=Buffer.alloc(65536);let tail=Buffer.alloc(0);
 try{let n;while((n=readSync(fd,buf,0,buf.length,null))>0){let start=0;for(let i=0;i<n;i++)if(buf[i]===10){const part=buf.subarray(start,i);if(tail.length+part.length>maxRecordBytes)throw Error('archive record limit');yield Buffer.concat([tail,part]).toString('utf8');tail=Buffer.alloc(0);start=i+1;}if(tail.length+n-start>maxRecordBytes)throw Error('archive record limit');tail=Buffer.concat([tail,buf.subarray(start,n)]);}if(tail.length)throw Error('archive torn');}finally{closeSync(fd);}
}
