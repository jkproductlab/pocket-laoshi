import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeStructured,makeMCQ,reviewStructured} from '../shared/sg-formats.mjs';
import {validateBank,markObjective} from '../shared/engine.mjs';
const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
const gcd=(a,b)=>b?gcd(b,a%b):a;
assert.deepEqual(validateBank(bank,'sg'),[]);
const byId=id=>bank.find(q=>q.id===id);
// A2b redesigns: simplest-form fractions/ratios, exact keys, draft, revision 2
const redesigned=['020','024','026','029','033','040','042','083','085','086','097','099','101'].map(n=>'sg-p6-fpr-'+n);
const answers=new Set();
for(const id of redesigned){
 const q=byId(id),c=q.calculation;
 assert.ok(Number(q.revision)>=2,id);assert.equal(q.qaStatus,'draft',id);
 const key={fractionRemaining:()=>c.n*(c.d-c.k)/c.d,whole:()=>c.n*c.d/c.k,reverseRemainder:()=>c.left*c.e/(c.e-c.l)*c.d/(c.d-c.k),ratioMissing:()=>c.known*c.b/c.a,ratioShare:()=>c.n*c.b/(c.a+c.b+c.c)}[c.op]();
 assert.equal(key,q.answer,id);answers.add(q.answer);
 if(c.op==='fractionRemaining'||c.op==='whole')assert.equal(gcd(c.k,c.d),1,id+' fraction simplest');
 if(c.op==='reverseRemainder'){assert.equal(gcd(c.k,c.d),1,id);assert.equal(gcd(c.l,c.e),1,id)}
 if(c.op==='ratioMissing')assert.equal(gcd(c.a,c.b),1,id+' ratio simplest');
 if(c.op==='ratioShare')assert.equal(gcd(gcd(c.a,c.b),c.c),1,id+' ratio simplest');
 assert.equal(markObjective(q,String(q.answer)).earned,2,id);
 const mcq=makeMCQ(q,q.ao==='AO1'?1:2);
 if(q.ao==='AO3'){assert.equal(mcq,null,id);const s=makeStructured(q);assert.deepEqual(validateBank([s],'sg'),[],id);assert.equal(s.rubric.length,4,id);assert.equal(reviewStructured(s,['r4'],{answer:String(s.answer)}),1,id)}
 else{assert.ok(mcq,id+' MCQ generated');assert.equal(new Set(mcq.options.map(o=>o.label)).size,4,id+' distinct options');assert.equal(mcq.numericAnswer,q.answer,id)}
}
assert.equal(answers.size,redesigned.length,'distinct redesigned answers');
// A2a ratio invariance items: less revealing varied hints, grammar, rubric preserved
const hints=new Set();
for(let i=102;i<=111;i++){
 const q=byId('sg-p6-fpr-'+i),c=q.calculation;
 assert.ok(Number(q.revision)>=3);assert.equal(q.qaStatus,'draft');
 assert.ok(c.differenceAfter&&gcd(c.a,c.b)===1);
 assert.equal(c.delta*(c.a+c.b)/(c.b-c.a)+2*c.k,q.answer);
 assert.doesNotMatch(q.hint,/stays the same|is unchanged|difference stays/i,'hint must not state invariance');
 hints.add(q.hint);
 const s=makeStructured(q);
 assert.match(s.rubric[0].criterion,/unchanged difference/);
 assert.equal(s.rubric[3].criterion,'Correct final combined amount: '+q.answer);
 assert.equal(reviewStructured(s,['r4'],{answer:String(s.answer)}),1);
}
assert.equal(hints.size,10,'varied hints');
assert.doesNotMatch(byId('sg-p6-fpr-105').steps.join(' '),/1 units/);
console.log('PASS PL-027 A2b: 13 redesigned simplest-form items, 10 ratio hints/grammar, variants and rubrics');
