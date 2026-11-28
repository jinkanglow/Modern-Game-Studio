import test from 'node:test';import assert from 'node:assert/strict';import {solve} from '../templates/web/planner.mjs';
test('PLAN-001 witness replay and deterministic search',()=>{const a=solve(42,20,{playerX:5,hazards:[]});assert.equal(a.status,'SOLVABLE');assert.equal(a.path.length,20);assert.deepEqual(a,solve(42,20,{playerX:5,hazards:[]}))});
test('PLAN-002 exhaustive forced loss and budget uncertainty',()=>{const scenario={playerX:5,hazards:[4.93,4.93,4.93]};assert.equal(solve(0,1,scenario).status,'UNSOLVABLE');assert.equal(solve(0,1,scenario,{maxExpansions:1}).status,'UNKNOWN')});
test('PLAN-003 pruning never proves impossibility',()=>{const r=solve(0,300,undefined,{width:1});assert.notEqual(r.status,'UNSOLVABLE');assert.equal(r.pruned,true)});
