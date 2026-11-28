import {test} from 'node:test';import assert from 'node:assert/strict';import {calibration,divergence,certification,predicate,workflow} from '../src/intelligence-v160.mjs';import {randomUUID} from 'node:crypto';
test('multi horizon calibration',()=>{const r=calibration();assert.equal(r.candidates.length,5);assert.equal(r.chosen.rows.length,3);assert.ok(r.chosen.score<=r.candidates[0].score)});
test('fixed input divergence',()=>{const r=divergence();assert.ok(r.first);assert.ok(r.firstHP);assert.equal(r.a.status,'won');assert.equal(r.b.status,'lost');assert.equal(predicate('combat',r),'INVESTIGATE')});
test('long horizon cross check',()=>{const r=certification();assert.equal(r.agreement,true);assert.equal(r.a.depth,109)});
test('budget one progress',()=>{const id=randomUUID();const a=workflow('economy campaign',id,1);const b=workflow('economy campaign',id,1);assert.equal(a.results.length,1);assert.equal(b.results.length,2)});
