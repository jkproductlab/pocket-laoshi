import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeStructured,makeMCQ,structuredReviewEligibility,reviewStructured} from '../shared/sg-formats.mjs';
const bank=['whole-algebra-rate','fractions-percentage-ratio','measurement-geometry','statistics'].flatMap(f=>JSON.parse(readFileSync(new URL('../sg/drafts/'+f+'.json',import.meta.url))));
const structured=bank.filter(q=>q.ao==='AO3');
const keys={
 reverseRemainder:c=>c.left*c.e*c.d/((c.e-c.l)*(c.d-c.k)),
 reversePercent:c=>c.end*10000/((100+c.q)*(100-c.p)),
 ratioAdd:c=>(c.a+c.b)*c.delta/(c.b-c.a)+2*c.k,
 rectSemiPerim:c=>11*c.w/7+c.w+2*c.h,
 waterRise:c=>c.start+c.vol/(c.l*c.w),
 exterior:c=>90+c.apex/2,
 combined:c=>(c.n1*c.m1+c.n2*c.m2)/(c.n1+c.n2),
 increase:c=>100*(c.values[c.a]-c.values[c.b])/c.values[c.b],
 pieReverse:c=>c.known*c.values[c.index]/c.values[c.knownIndex]
};
test('A8 58 structured and 242 distinct MCQ source families preserved',()=>{
 assert.equal(bank.length,300);assert.equal(new Set(bank.map(q=>q.id)).size,300);
 assert.equal(structured.length,58);assert.equal(bank.filter(q=>makeMCQ(q,1)).length,242);
});
for(const q of structured)test('A8 structured evidence and eligibility '+q.id,()=>{
 const c=q.calculation,s=makeStructured(q),answer=String(q.answer);
 assert.ok(Math.abs(keys[c.op](c)-q.answer)<1e-9);
 assert.equal(s.answer,q.answer);assert.equal(s.sourceId,q.id);assert.equal(s.marks,4);assert.equal(s.qaStatus,'draft');
 assert.deepEqual(s.rubric.map(r=>r.id),['r1','r2','r3','r4']);
 assert.deepEqual(s.rubric.map(r=>r.marks),[1,1,1,1]);
 const [r1,r2,r3,r4]=s.rubric.map(r=>r.criterion);
 assert.equal(new Set([r1,r2,r3,r4]).size,4);
 assert.ok(r4.includes(answer));
 switch(c.op){
 case 'ratioAdd':assert.match(r1,/equal additions cancel/);assert.match(r1,/Do not award for stating the one-unit value alone/);assert.ok(r2.includes(String(c.delta/(c.b-c.a))));assert.match(r3,/both additions/);assert.match(r3,/follow-through/);break;
 case 'rectSemiPerim':assert.match(r1,/half a circumference/);assert.match(r1,/Do not require a separate radius calculation/);assert.ok(r2.includes(String(11*c.w/7)));assert.match(r2,/follow-through/);assert.match(r3,/exclude the shared diameter/);break;
 case 'waterRise':assert.ok(r1.includes(String(c.l*c.w)));assert.match(r2,/1 ml = 1 cm³/);assert.match(r2,/Do not award for base area alone/);assert.match(r3,/total-volume method/);assert.match(r3,/follow-through/);break;
 case 'exterior':assert.match(r1,/triangle angle sum/);assert.match(r2,/equality of base angles/);assert.match(r3,/opposite interior angles/);assert.match(r3,/follow-through/);break;
 case 'combined':assert.ok(r1.includes(String(c.n1*c.m1)));assert.ok(r2.includes(String(c.n2*c.m2)));assert.match(r3,/weighted average/);assert.match(r3,/follow-through/);break;
 }
 assert.deepEqual(structuredReviewEligibility(s,{answer}),['r4']);
 assert.equal(reviewStructured(s,['r4'],{answer}),1);
 const wrong={answer:String(q.answer+1),working:'human review required'};
 assert.deepEqual(structuredReviewEligibility(s,wrong),['r1','r2','r3']);
 assert.throws(()=>reviewStructured(s,['r4'],wrong));
 assert.throws(()=>reviewStructured(s,['r1','r4'],{answer}));
 assert.equal(reviewStructured(s,['r1','r3'],wrong),2);
 // Eligibility is not correctness: human reviewers must inspect working.
});
