import {isMainThread,workerData} from 'node:worker_threads';
import {existsSync,readFileSync,realpathSync,writeFileSync,renameSync,openSync,fsyncSync,closeSync,constants} from 'node:fs';
import {join,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {acquireRuntimeLease} from './runtime-lease.mjs';
const tokens=new Map();
let scope=null;
// Only the owned worker may reuse a validated lease during a synchronous RPC.
export function withWorkerAuthority(dir,fn){
 if(isMainThread||!workerData?.token||workerData.options?.scopedAuthority===false)return fn();
 const root=realpathSync(dir);if(root!==realpathSync(workerData.dir)||tokens.get(root)!==workerData.token||scope)throw Error("invalid authority scope");
 assertFence(root);scope=root;try{const result=fn();if(result&&typeof result.then==='function')throw Error("async authority scope");return result;}finally{scope=null;}
}

export function installFence(dir,token){tokens.set(realpathSync(dir),token);}
export function assertFence(dir){let p=realpathSync(dir);for(;;){if(p===scope)return;const f=join(p,'.managed-authority.json');if(existsSync(f)){const b=JSON.parse(readFileSync(f));if(tokens.get(p)!==b.token||!leaseHeld(p))throw Error('storage writer fenced');return;}const parent=dirname(p);if(parent===p)return;p=parent;}}
function leaseHeld(root){const fd=openSync(join(root,'.runtime-lease'),constants.O_RDWR|constants.O_NOFOLLOW);try{const r=spawnSync('/usr/bin/flock',['-n','-E','75','3'],{stdio:['ignore','ignore','pipe',fd],timeout:5000});return r.status===75;}finally{closeSync(fd);}}
// Opt-in migration: caller must quiesce all legacy writers before enrollment.
export function acquireManaged(dir){const release=acquireRuntimeLease(dir);try{const root=realpathSync(dir);const lock=openSync(join(root,'.authority.lock'),constants.O_CREAT|constants.O_RDWR|constants.O_NOFOLLOW,0o600);try{const r=spawnSync('/usr/bin/flock',['-n','-E','75','3'],{stdio:['ignore','ignore','pipe',lock],timeout:5000});if(r.status!==0)throw Error('enrollment storage busy');const path=join(root,'.managed-authority.json'),old=existsSync(path)?JSON.parse(readFileSync(path)):null;const generation=(old?.generation??0)+1;if(!Number.isSafeInteger(generation))throw Error('generation exhausted');const token=randomUUID(),tmp=path+'.'+token;const fd=openSync(tmp,'wx',0o600);try{writeFileSync(fd,JSON.stringify({generation,token}));fsyncSync(fd);}finally{closeSync(fd);}renameSync(tmp,path);const d=openSync(root,'r');try{fsyncSync(d);}finally{closeSync(d);}return {token,release};}finally{closeSync(lock);}}catch(e){release();throw e;}}
