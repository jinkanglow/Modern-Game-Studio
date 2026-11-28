import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Journal} from '../src/journal.mjs';
import {compact} from '../src/segments.mjs';
import {archiveHistory,auditArchive} from '../src/history-archive.mjs';
import {projectHistory} from '../src/history-commitment.mjs';
test('ARCH-001 archive projection matches replay across batches checkpoints and segments',()=>{
 const dir=mkdtempSync(join(tmpdir(),'gso-archive-'));try{
 const j=new Journal(dir);assert.equal(archiveHistory(dir).history.count,0);
 for(let i=0;i<8;i++)j.execute({id:`batch_${i}`,expectedVersion:i,command:{kind:'tickBatch',inputs:Array.from({length:10},()=>({}))}});
 j.checkpoint();const expected=j.snapshot();const before=auditArchive(dir,{limit:7});assert.equal(before.history.count,80);assert.equal(before.history.recent.length,7);assert.deepEqual(before.history,projectHistory(expected.campaign.history,7));
 compact(dir,{limit:4});assert.deepEqual(auditArchive(dir,{limit:7}),before);assert.deepEqual(new Journal(dir).snapshot(),expected);
 const reopened=new Journal(dir);assert.deepEqual(reopened.execute(expected.receipts[0].request),expected.receipts[0]);assert.deepEqual(archiveHistory(dir,{limit:7}),before);
 reopened.execute({id:'tail',expectedVersion:8,command:{kind:'tick',input:{}}});assert.equal(auditArchive(dir,{limit:7}).history.count,81);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
