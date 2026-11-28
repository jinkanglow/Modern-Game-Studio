import test from 'node:test';import assert from 'node:assert/strict';import {hit} from './combat.mjs';
test('duplicate attack does not damage twice',()=>{const s=hit({hp:10,seen:[]},1);assert.deepEqual(hit(s,1),s);assert.equal(hit(s,2).hp,6)});
test('health never negative',()=>{assert.equal(hit({hp:1,seen:[]},2).hp,0)});
