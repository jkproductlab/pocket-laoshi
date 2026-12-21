import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPercentageChange} from './percentage-change.mjs';
test('deterministic 200 unique original candidates',()=>{
 const rows=buildPercentageChange();
 assert.deepEqual(rows,buildPercentageChange());
 assert.equal(rows.length,200);
 assert.equal(new Set(rows.map(r=>r.id)).size,200);
 assert.equal(new Set(rows.map(r=>r.stem)).size,200);
 for(let t=0;t<4;t++)assert.equal(rows.filter(r=>r.template===t).length,50);
});
test('independent BigInt arithmetic from rendered stems',()=>{
 for(const r of buildPercentageChange()){
  const nums=r.stem.match(/\d+/g).map(BigInt);
  assert.equal(nums.length,2);
  const [n,p]=nums;
  const increase=/^Increase |increases by/.test(r.stem);
  const decrease=/^Decrease |reduced by/.test(r.stem);
  assert.notEqual(increase,decrease);
  assert.equal(n*p%100n,0n);
  const delta=n*p/100n;
  assert.equal(r.answer,String(increase?n+delta:n-delta));
  assert.equal(r.direction,increase?'increase':'decrease');
  assert.equal(r.answerMode,'integer-only');
  assert.equal(r.unit,r.template<2?'number':'SGD');
 }
});
