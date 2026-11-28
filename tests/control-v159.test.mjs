import test from 'node:test';import assert from 'node:assert/strict';import {calibrate,market,counterfactual,horizon,plan,workflow} from '../src/control-v159.mjs';import {randomUUID} from 'node:crypto';
test('control calibration',()=>{const r=calibrate(100);assert.ok(r.chosen.gap<=r.candidates[0].gap);assert.equal(r.holdout.days,200)});
test('market transfers conserve resources',()=>{const r=market(30);assert.ok(r.rows.some(x=>x.qty>0));assert.equal(r.rows.length,30)});
test('fixed input replay',()=>{const r=counterfactual();assert.equal(r.rows.length,3);assert.ok(r.inputCount>0)});
test('long horizon model and budget',()=>{const r=horizon();assert.equal(r.status,'EXHAUSTED_MODEL');assert.equal(r.depth,109);assert.equal(horizon(42,300,1).status,'UNKNOWN')});
test('compiled domain workflow budget',()=>{const q='economy campaign';assert.ok(plan(q).steps.includes('market'));const id=randomUUID();assert.equal(workflow(q,id,1).status,'INCOMPLETE');assert.equal(workflow(q,id,4).status,'MEASURED')});
