import {readFileSync,openSync,writeFileSync,fsyncSync,closeSync,renameSync,unlinkSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {syncDir} from './segments.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function readHead(dir){let x;try{x=JSON.parse(readFileSync(join(dir,'.head.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}if(!x.body||x.body.schema!==1||!Number.isSafeInteger(x.body.version)||x.body.version<0||! /^[a-f0-9]{64}$/.test(x.body.head)||hash(x.body)!==x.digest)throw Error('manifest integrity');return x.body;}
export function publishHead(dir,version,head){const body={schema:1,version,head},tmp=join(dir,`.${randomUUID()}.tmp`);let fd;try{fd=openSync(tmp,'wx',0o600);writeFileSync(fd,JSON.stringify({body,digest:hash(body)}));fsyncSync(fd);closeSync(fd);fd=undefined;renameSync(tmp,join(dir,'.head.json'));syncDir(dir);}finally{if(fd!==undefined)closeSync(fd);if(existsSync(tmp))unlinkSync(tmp);}}
export function reconcileHead(dir,records){const old=readHead(dir),version=records.size,head=records.get(version)?.digest??'0'.repeat(64);if(old&&(old.version>version||old.head!==(records.get(old.version)?.digest??'0'.repeat(64))))throw Error('manifest divergence');if(!old||old.version!==version)publishHead(dir,version,head);}
export function assertHead(dir,version,head){const old=readHead(dir);if(!old||old.version!==version||old.head!==head||existsSync(join(dir,`${version+1}.json`))||readdirSync(dir).some(n=>{const m=/^segment-v2-(\d+)-(\d+)\.json$/.exec(n);return m&&Number(m[2])>version;}))throw Error('stale journal writer; reopen journal');}
