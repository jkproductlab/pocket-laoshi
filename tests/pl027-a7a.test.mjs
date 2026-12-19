import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeMCQ,misconceptionOptions} from '../shared/sg-formats.mjs';
const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
const qFor=id=>bank.find(q=>q.id==='sg-p6-fpr-'+id);
for(const id of ['046','047','048','049','050','051','054'])test('A7a percentage-of-whole feasible exact options '+id,()=>{
 const q=qFor(id),[,pText,nText]=q.stem.match(/Find (\d+)% of (\d+)/),p=Number(pText),n=Number(nText),key=n*p/100;
 assert.equal(q.answer,key);
 const formula={
  'Find complementary percentage':n*(1-p/100),
  'Add percentage points to the calculated part':key+p,
  'Subtract percentage points as an amount':n-p,
  'Apply the percentage twice':key*p/100,
  'Use percentage alone':p,
  'Add percentage points to the 1% value instead of multiplying':p+n/100
 };
 const check=(x,reason)=>{assert.ok(x>0&&x<n&&x!==key);assert.ok(Object.hasOwn(formula,reason));assert.ok(Math.abs(x-formula[reason])<1e-9,reason)};
 for(const d of misconceptionOptions(q))check(d.value,d.reason);
 const m=makeMCQ(q,1),two=makeMCQ(q,2);assert.ok(m&&two);assert.deepEqual(m.options,two.options);assert.equal(m.answer,two.answer);
 assert.equal(Number(m.options.find(o=>o.id===m.answer).label),key);
 assert.equal(new Set(m.options.map(o=>o.label)).size,4);
 for(const o of m.options.filter(o=>o.id!==m.answer))check(Number(o.label),o.reason);
});
for(const id of ['058','061'])test('A7a distinct percentage-whole error types '+id,()=>{
 const q=qFor(id),part=Number(q.stem.match(/has (\d+) pupils/)[1]),p=Number(q.stem.match(/This is (\d+)%/)[1]);
 const key=100*part/p;assert.equal(key,q.answer);
 const a=makeMCQ(q,1),b=makeMCQ(q,2);assert.deepEqual(a.options,b.options);
 assert.equal(new Set(a.options.map(x=>x.label)).size,4);
 assert.ok(a.options.every(x=>Number.isInteger(Number(x.label))&&Number(x.label)>part&&Number(x.label)<=2*key));
 assert.equal(a.options.filter(x=>/percentage points as pupil count/.test(x.reason)).length,1);
 assert.equal(Number(a.options.find(x=>x.id===a.answer).label),key);
});
test('A7a 032 mixed-rank authentic whole options; 053 remains feasible without forced distractor',()=>{
 const q=qFor('032'),m=makeMCQ(q,1);assert.equal(q.answer,75);
 const vals=m.options.map(o=>Number(o.label));assert.ok(vals.every(x=>Number.isInteger(x)&&x>30));
 assert.ok(vals.some(x=>x>75)&&vals.some(x=>x<75));
 const p=qFor('053'),v=makeMCQ(p,1);assert.equal(p.answer,180);
 assert.ok(v.options.every(o=>Number(o.label)>0&&Number(o.label)<240));
 assert.equal(new Set(v.options.map(o=>o.label)).size,4);
});
test('A7a unchanged percentage-of-whole and percentage-whole rank distribution',()=>{
 const items=bank.filter(q=>q.topic==='Percentage'&&q.ao!=='AO3'&&Number(q.id.slice(-3))<64);assert.equal(items.length,18);
 const ranks=[0,0,0,0];for(const q of items){const m=makeMCQ(q,1);assert.ok(m);ranks[m.options.map(x=>Number(x.label)).sort((a,b)=>a-b).indexOf(q.answer)]++;}
 assert.deepEqual(ranks,[0,9,7,2]); // A7a-controlled subset; A7b checks the full topic separately.
});
