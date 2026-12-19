import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeMCQ,misconceptionOptions,makeStructured,reviewStructured} from '../shared/sg-formats.mjs';
const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
const get=id=>bank.find(q=>q.id==='sg-p6-fpr-'+id);
for(const id of ['029','032','033','052','053'])test('A6c exact feasible and distinct distractors '+id,()=>{
 const q=get(id),frac=['029','032','033'].includes(id);let key,valid,expected;
 if(frac){
  const [,num,den]=q.stem.match(/(\d+)\/(\d+)/);
  const [,part]=q.stem.match(/(\d+) (?:pages|stickers|seedlings)/);
  const k=Number(num),d=Number(den),n=Number(part);key=n*d/k;
  valid=x=>Number.isInteger(x)&&x>n&&x<=2*key;
  expected={
   'Find the remaining part instead of the whole':key-n,
   'Treat the given part as the complementary fraction':n/(1-k/d),
   'Treat the given part as whole when finding the remaining fraction, then add it':n+n*(1-k/d),
   'Add only one equal part to the given part':n+n/k,
   'Count the given part again after finding the whole':key+n,
   'Count the remaining part again after finding the whole':key+(key-n)
  };
 }else{
  const [,pct,whole]=q.stem.match(/Find (\d+)% of (\d+)/);const p=Number(pct)/100,n=Number(whole);key=n*p;
  valid=x=>x>0&&x<n;
  expected={
   'Find complementary percentage':n*(1-p),
   'Subtract percentage points as an amount':n-100*p,
   'Apply the percentage twice':n*p*p,
   'Use percentage alone':100*p,
   'Add percentage points to the 1% value instead of multiplying':100*p+n/100
  };
 }
 assert.equal(q.answer,key);
 const check=(value,reason)=>{assert.ok(valid(value)&&value!==key);assert.ok(Object.hasOwn(expected,reason),reason);assert.ok(Math.abs(value-expected[reason])<1e-9,reason)};
 const pool=misconceptionOptions(q);assert.ok(pool.length>=3);for(const d of pool)check(d.value,d.reason);
 const one=makeMCQ(q,1),two=makeMCQ(q,2);assert.ok(one&&two);assert.deepEqual(one.options,two.options);
 for(const m of [one,two]){
  assert.equal(m.sourceId,q.id);assert.equal(m.numericAnswer,key);
  assert.equal(new Set(m.options.map(o=>o.label)).size,4);
  assert.equal(Number(m.options.find(o=>o.id===m.answer).label),key);
  for(const o of m.options.filter(o=>o.id!==m.answer))check(Number(o.label),o.reason);
 }
});
test('FPR-105 distinct method criteria and independently gated final accuracy',()=>{
 const q=get('105'),s=makeStructured(q);assert.equal(q.answer,71);
 assert.equal(s.rubric.length,4);assert.deepEqual(s.rubric.map(x=>x.marks),[1,1,1,1]);
 assert.match(s.rubric[0].criterion,/equal additions cancel/);
 assert.match(s.rubric[0].criterion,/Do not award for stating the one-unit value alone/);
 assert.match(s.rubric[1].criterion,/1 original unit represents 11/);
 assert.match(s.rubric[2].criterion,/\(2 \+ 3\) × 11 \+ 2 × 8/);
 assert.match(s.rubric[2].criterion,/follow-through/);
 assert.equal(s.rubric[3].criterion,'Correct final combined amount: 71');
 assert.match(s.reviewGuidance,/equivalent methods/);
 // Human reviewer selects only demonstrated achievements; software gates evidence/accuracy, not semantic correctness.
 assert.equal(reviewStructured(s,['r4'],{answer:'71'}),1);
 assert.throws(()=>reviewStructured(s,['r1','r4'],{answer:'71'}));
 assert.equal(reviewStructured(s,['r2'],{working:'1 unit = 11'}),1);
 assert.equal(reviewStructured(s,['r1','r3'],{answer:'66',working:'equal additions cancel, 1 unit = 10; 5×10+16=66'}),2);
 assert.throws(()=>reviewStructured(s,['r1','r3','r4'],{answer:'66',working:'method'}));
 assert.equal(reviewStructured(s,['r1','r2','r3','r4'],{answer:'71',working:'(3u+8)-(2u+8)=11; u=11; 5u+16=71'}),4);
});
