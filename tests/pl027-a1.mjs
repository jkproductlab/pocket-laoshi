import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeMCQ,misconceptionOptions} from '../shared/sg-formats.mjs';
import {validateBank,markObjective} from '../shared/engine.mjs';
const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
const gcd=(a,b)=>b?gcd(b,a%b):a;
assert.deepEqual(validateBank(bank,'sg'),[]);
for(let i=10;i<=18;i++){
 const q=bank.find(q=>q.id==='sg-p6-fpr-'+String(i).padStart(3,'0'));
 const [a,b,c,d]=q.calculation.fractionOperands;
 assert.ok(a<b&&c<d&&b!==d&&gcd(a,b)===1&&gcd(c,d)===1);
 assert.equal(q.answer*b*c,a*d);
 assert.equal(q.revision,'2');
 assert.equal(q.qaStatus,'draft');
 assert.equal(markObjective(q,String(q.answer)).earned,q.marks);
 assert.equal(markObjective(q,'').earned,0);
 const raw=[a*c/(b*d),a/b+c/d,a/b];
 const options=misconceptionOptions(q);
 assert.equal(options.length,3);
 for(let j=0;j<3;j++){
  assert.ok(Math.abs(raw[j]-options[j].value)<1e-9);
  assert.ok(options[j].value/q.answer>=0.1&&options[j].value/q.answer<=10);
 }
 for(const m of [1,2]){
  const v=makeMCQ(q,m);
  assert.ok(v);
  assert.equal(new Set(v.options.map(o=>o.label)).size,4);
  assert.equal(Number(v.options.find(o=>o.id===v.answer).label),q.answer);
  assert.equal(markObjective(v,v.answer).earned,m);
  assert.deepEqual(validateBank([v],'sg'),[]);
 }
}
console.log('PASS 9 numeric items and 18 MCQ mark variants; exact distinct options and draft safeguards');
