import test from 'node:test';import assert from 'node:assert/strict';import {createRun,tick,replay,clear,clock,validate,config} from '../templates/web/runtime.mjs';
test('fixed clock independent of frame partition',()=>{let a=0,b=0;const x=clock(()=>a++),y=clock(()=>b++);for(let i=0;i<100;i++)x(10);for(let i=0;i<20;i++)y(50);assert.equal(a,b);assert.ok(a>=59&&a<=60)});
test('collision and deterministic replay',()=>{const inputs=Array.from({length:600},(_,i)=>({right:i<300,up:i>=300,attack:i%40===0}));const a=replay(42,inputs);assert.deepEqual(a,replay(42,inputs));assert.ok(clear(a.map,a.p.x,a.p.y,a.c.radius))});
test('combat phases and single hit',()=>{const s=createRun();s.enemies=[{id:0,x:s.p.x+.8,y:s.p.y,hp:2,cool:100}];tick(s,{attack:true});assert.equal(s.p.phase,'windup');for(let i=1;i<12;i++)tick(s);assert.equal(s.p.phase,'active');assert.equal(s.enemies[0].hp,1);for(let i=0;i<27;i++)tick(s);assert.equal(s.p.phase,'idle');assert.equal(s.enemies[0].hp,1)});
test('invalid config rejected',()=>assert.throws(()=>validate({...config,speed:NaN})));
test('terminal immutable',()=>{const s=createRun();s.status='won';s.key=true;const before=structuredClone(s);tick(s,{attack:true});assert.deepEqual(s,before)});
test('enemy chases and damages',()=>{const s=createRun();s.enemies=[{id:0,x:s.p.x+.8,y:s.p.y,hp:2,cool:0}];for(let i=0;i<30;i++)tick(s);assert.ok(s.p.hp<5)});
