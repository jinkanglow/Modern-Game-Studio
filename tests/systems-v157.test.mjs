import test from 'node:test';import assert from 'node:assert/strict';import {dynamic,crafting,combat,equivalence,run} from '../src/systems-v157.mjs';import {spawnSync} from 'node:child_process';import {randomUUID} from 'node:crypto';
test('dynamic ledger',()=>{const r=dynamic(100).rows;assert.ok(r.at(-1).level>1);assert.ok(r.every(x=>x.balance===x.minted-x.burned));});
test('craft gain witness and bounded negative',()=>{const recipe={id:'r',inputs:[{resource:'a',amount:1}],outputs:[{resource:'a',amount:2}]};assert.equal(crafting([recipe],{a:1}).status,'GAIN_WITNESS');assert.equal(crafting([recipe],{a:0}).status,'NO_WITNESS_WITHIN_BOUND');});
test('combat temporal replay',()=>{const r=combat();assert.ok(r.intervals.length);assert.ok(r.intervals.every(x=>x.gap===null||x.gap>=0));});
test('bounded solver comparison',()=>{assert.ok(equivalence(5).every(x=>x.status==='AGREEMENT'));});
test('crash after durable step',()=>{const id=randomUUID();const p=spawnSync(process.execPath,['--input-type=module','-e',`import {run} from './src/systems-v157.mjs';run('${id}',{fault:'economy'})`]);assert.equal(p.signal,'SIGKILL');assert.equal(run(id).results.length,3);});
