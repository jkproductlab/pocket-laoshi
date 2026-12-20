import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build,evaluate,family} from '../content-factory/fraction-division.mjs';
test('repeatable build and exact coverage ledger',()=>{
 const a=build(),b=build();assert.deepEqual(a,b);
 const c=build('alternate');assert.notEqual(a.sha256,c.sha256);
 assert.deepEqual(a.payload.items.map(i=>[i.id,i.answer]),c.payload.items.map(i=>[i.id,i.answer]));
 const {counts}=a.payload;assert.equal(counts.pairs,counts.numeric+counts.excluded);
 assert.equal(counts.numeric,counts.mcq+counts.mcqExcluded);
 assert.equal(new Set(a.payload.items.map(i=>i.id)).size,counts.numeric);
});
test('nine original bank anchors reproduce exact keys without replacing IDs',()=>{
 const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
 for(const id of family.sourceIds){
   const original=bank.find(q=>q.id===id);assert.ok(original,id);
   const result=evaluate(original.calculation.fractionOperands);
   assert.equal(result.item.answer,String(original.answer),id);
   assert.notEqual(result.item.id,id);
 }
});
test('malformed and out-of-domain inputs rejected explicitly',()=>{
 for(const p of [null,[],[1,2,1],[0,2,1,3],[2,2,1,3],[2,4,1,3],[1,11,1,2],[1,2,0,3],[1,2,1,0],[1,2,1.5,4],['1',2,1,3]])assert.throws(()=>evaluate(p));
 assert.throws(()=>evaluate([1,2,1,3],null));
 assert.equal(evaluate([1,2,1,2]).reason,'like-denominators');
 assert.equal(evaluate([1,2,3,7]).reason,'answer-not-exact-within-display-domain');
});
