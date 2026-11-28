import {assertFence} from './storage-fence.mjs';
import {mkdirSync,realpathSync,openSync,closeSync,existsSync,constants} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
// Linux local filesystem only. flock operates on the inherited open file description.
// Never unlink the lock inode. Legacy directory locks require offline migration.
export function withStorageLock(dir,fn){
 if(process.platform!=='linux')throw Error('storage authority requires Linux flock');
 mkdirSync(dir,{recursive:true});const root=realpathSync(dir);
 if(existsSync(join(root,'.writer-lock')))throw Error('storage busy or abandoned lock: legacy migration required');
 const fd=openSync(join(root,'.authority.lock'),constants.O_CREAT|constants.O_RDWR|constants.O_NOFOLLOW,0o600);
 try{
  const p=spawnSync('/usr/bin/flock',['-n','-E','75','3'],{stdio:['ignore','ignore','pipe',fd],timeout:5000});
  if(p.status===75)throw Error('storage busy');
  if(p.error||p.status!==0)throw Error('storage authority unavailable');
  assertFence(root);const result=fn();if(result&&typeof result.then==='function')throw Error('synchronous storage operation required');return result;
 }finally{closeSync(fd);}
}
