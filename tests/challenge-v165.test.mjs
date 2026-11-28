import test from 'node:test';import assert from 'node:assert/strict';import {benchmark,diagnoseState} from '../src/challenge-v165.mjs';
test('challenge probes distinguish three defects and healthy control',()=>{const r=benchmark();assert.equal(r.correct,4);assert.equal(r.baselineCorrect,1);assert.ok(r.rows.every(x=>x.corrected.hp===8&&x.corrected.gold===5&&x.corrected.x===3))});
test('multiple failures abstain from single root cause',()=>assert.equal(diagnoseState({hp:6,gold:10,x:3}).status,'INVESTIGATE'));
