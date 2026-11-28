import {inventoryRecords} from './segments.mjs';
import {withStorageLock} from './storage-lock.mjs';
import {RecentHistory} from './history-commitment.mjs';
import {Journal} from './journal.mjs';
import {isDeepStrictEqual} from 'node:util';
import {projectHistory} from './history-commitment.mjs';
// Read-only projection of committed commands. Journal inventory verifies the record chain.
export function archiveHistory(dir,{limit=5000}={}) {
 return withStorageLock(dir,()=>{
  const {records}=inventoryRecords(dir);const history=new RecentHistory(limit);
  for(let i=1;i<=records.size;i++){
   const c=records.get(i).body.request.command;
   if(c.kind==='tickBatch'){
    if(!Array.isArray(c.inputs)||c.inputs.length<1||c.inputs.length>120)throw Error('archive batch');
    for(const input of c.inputs)history.append({kind:'tick',input});
   }else history.append(c);
  }
  return {version:records.size,journalHead:records.get(records.size)?.digest??'0'.repeat(64),history:history.snapshot()};
 });
}
// Offline audit: caller must stop writers; separate lock acquisitions are not an atomic read.
export function auditArchive(dir,{limit=5000}={}){
 const archive=archiveHistory(dir,{limit});const state=new Journal(dir,{checkpoint:false}).snapshot();
 if(state.version!==archive.version||!isDeepStrictEqual(projectHistory(state.campaign.history,limit),archive.history))throw Error('archive replay mismatch');
 return archive;
}
