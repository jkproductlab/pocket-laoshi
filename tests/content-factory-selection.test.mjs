import test from 'node:test';import assert from 'node:assert/strict';
import {build} from '../content-factory/fraction-division.mjs';
import {select} from '../content-factory/rank-selection.mjs';
test('balanced selection uses genuine alternatives and reconciles all eligible families',()=>{
 for(const seed of ['cf002','alternate']){
  const result=select(seed),p=result.payload,source=build(seed);
  assert.deepEqual(select(seed),result);assert.equal(p.sourceHash,source.sha256);
  const items=new Map(source.payload.items.filter(i=>i.mcq).map(i=>[i.id,i]));
  const seen=new Set();const rank=[0,0,0,0],letter=[0,0,0,0];
  for(const i of p.selection){
   const original=items.get(i.id);assert.ok(original);assert.ok(!seen.has(i.id));seen.add(i.id);
   assert.equal(i.options.length,4);assert.equal(new Set(i.options.map(o=>o.value)).size,4);
   assert.equal(i.options[i.correctIndex].value,original.answer);
   assert.equal(i.options.filter(o=>o.reason==='correct').length,1);
   for(const opt of i.options.filter(o=>o.reason!=='correct'))assert.ok(original.alternatives.some(o=>o.reason===opt.reason&&o.value===opt.value));
   const r=i.options.filter(o=>Number(o.value)<Number(original.answer)).length;assert.equal(i.rank,r);rank[r]++;letter[i.correctIndex]++;
  }
  for(const i of p.notSelected){assert.ok(items.has(i.id));assert.ok(!seen.has(i.id));seen.add(i.id);}
  assert.equal(seen.size,items.size);assert.equal(items.size,76);
  assert.deepEqual(rank,[p.quota,p.quota,p.quota,p.quota]);assert.deepEqual(letter,rank);
  assert.deepEqual(p.counts.rank,rank);assert.deepEqual(p.counts.letters,letter);
  // Achieves mathematical upper bound: at most nine eligible families can
  // actually have the smallest key with three genuine alternatives.
  assert.equal(p.quota,Math.min(...p.rankCapacity));assert.equal(p.quota,9);
 }
});
