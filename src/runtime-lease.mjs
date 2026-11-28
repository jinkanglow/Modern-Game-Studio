import {openSync,closeSync,constants,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
// Lifetime lock for cooperating input workers; never unlink the inode.
export function acquireRuntimeLease(dir){
 if(process.platform!=='linux')throw Error('runtime lease requires Linux');
 mkdirSync(dir,{recursive:true});const fd=openSync(join(dir,'.runtime-lease'),constants.O_CREAT|constants.O_RDWR|constants.O_NOFOLLOW,0o600);
 try{const p=spawnSync('/usr/bin/flock',['-n','-E','75','3'],{stdio:['ignore','ignore','pipe',fd],timeout:5000});if(p.status!==0)throw Error('runtime lease unavailable');}catch(e){closeSync(fd);throw e;}
 let closed=false;return ()=>{if(!closed){closed=true;closeSync(fd);}};
}
