import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {FAMILIES,listFamilies,descriptor,verifyDescriptor,generate,familySize,mark,
  submitWorking,createSession,restoreSession} from './adapter.mjs';
import {buildSuccessorMCQ,successorOracle} from './mcq-successor.mjs';
import {buildSgAlgebra,sgAlgebraOracle,buildThTime,thTimeOracle} from './new-families.mjs';
import {buildPercentageChangeLedger} from './preserved/percentage-change-ledger.mjs';
import {buildThMoney} from './preserved/th-money.mjs';
import {exerciseTrustBoundary} from './trust.mjs';

const seed=n=>createHash('sha256').update('pl-core-001-test-seed-'+n).digest();

test('preserved CF012 identities reproduce pinned hashes',()=>{
  assert.equal(buildPercentageChangeLedger().sha256,
    '1c73fb300fa75ff46cdf0e5a919e8e0393461f36b33272a7a49e842537ba6182');
  assert.equal(buildThMoney().sha256,
    '1319701b40bb145ba90fe7299c3228d87aa891a44dbd97c01d17b57b4a5bdbdf');
  assert.equal(familySize('p6-percentage-change'),200);
  assert.equal(familySize('th-p3-money'),200);
});

test('descriptor selection and cross-registry rejection',()=>{
  assert.equal(listFamilies({locale:'th-TH'}).length,2);
  assert.equal(listFamilies({topic:'percentage'}).length,2);
  assert.throws(()=>descriptor('nope'),/unknown family/);
  const sg=descriptor('p6-percentage-change');
  assert.equal(verifyDescriptor(structuredClone(sg)).familyId,sg.familyId);
  const tampered=structuredClone(sg);
  tampered.registry={...tampered.registry,hash:descriptor('th-p3-money').registry.hash};
  assert.throws(()=>verifyDescriptor(tampered),/cross-registry/);
  const wrongVersion=structuredClone(sg);wrongVersion.version=2;
  assert.throws(()=>verifyDescriptor(wrongVersion),/mismatch/);
});

test('public/private separation for every family',()=>{
  for(const f of FAMILIES){
    const {publicItem,privateItem}=generate(f.familyId,{index:0,seed:seed(1)});
    const pub=JSON.stringify(publicItem);
    assert.ok(!('answer' in publicItem)&&!('solution' in publicItem)&&!('privateOptionCodes' in publicItem));
    assert.ok(!pub.includes('M10')&&!pub.includes('"KEY"'));
    assert.ok(privateItem.answer!==undefined&&privateItem.solution);
  }
});

test('successor MCQ invariants: misconception rate, oracle, balance',()=>{
  for(let s=0;s<4;s++){
    const rows=buildSuccessorMCQ(seed(s));
    assert.equal(rows.length,40);
    assert.equal(JSON.stringify(rows),JSON.stringify(buildSuccessorMCQ(seed(s))),'deterministic');
    const positions=[0,0,0,0];
    for(const r of rows){
      const values=r.options.map(o=>Number(o.text));
      assert.equal(new Set(values).size,4);
      assert.equal(successorOracle(r),r.whole);
      assert.equal(Number(r.options.find(o=>o.id===r.answer).text),r.whole);
      positions[r.options.findIndex(o=>o.id===r.answer)]++;
      const codes=Object.values(r.privateOptionCodes).filter(c=>c!=='KEY');
      assert.equal(codes.length,3);
      assert.ok(codes.filter(c=>c!=='M10').length>=2,'at least 2 misconception distractors');
      assert.ok(codes.filter(c=>c==='M10').length<=1,'at most 1 neighbour');
      // Exact misconception values, recomputed independently.
      const A=r.part,W=r.whole,p=r.percent;
      const exact={M1:A,M2:W-A,M4:A*(100+p)/100,M5:p===50?null:100*A/(100-p),
        M6:A+p,M6b:A+100-p,M7:W/10,M8a:2*A,M8b:4*A,M8c:4*A/3,M9:W+A};
      for(const o of r.options){
        const code=r.privateOptionCodes[o.id];
        if(code!=='KEY'&&code!=='M10')assert.equal(Number(o.text),exact[code],code);
      }
    }
    assert.deepEqual(positions,[10,10,10,10]);
  }
});

test('new families: full oracle verification',()=>{
  const algebra=buildSgAlgebra();
  assert.equal(algebra.length,200);
  for(const r of algebra)assert.equal(sgAlgebraOracle(r.stem),Number(r.answer),r.id);
  const time=buildThTime();
  assert.equal(time.length,200);
  for(const r of time){
    assert.equal(thTimeOracle(r.stem),Number(r.answer),r.id);
    assert.ok(/[\u0E00-\u0E7F]/.test(r.stem),'Thai stem');
    assert.ok(!/[A-Za-z]/.test(r.stem),'no Latin in Thai stem');
  }
});

test('marking: correct/wrong/blank/invalid distinct',()=>{
  const sg=generate('p6-percentage-change',{index:0});
  assert.equal(mark(sg.privateItem,'numeric',sg.privateItem.answer),'correct');
  assert.equal(mark(sg.privateItem,'numeric',String(Number(sg.privateItem.answer)+1)),'incorrect');
  assert.equal(mark(sg.privateItem,'numeric',''),'blank');
  assert.equal(mark(sg.privateItem,'numeric',null),'blank');
  assert.equal(mark(sg.privateItem,'numeric','$'+sg.privateItem.answer),'invalid');
  assert.equal(mark(sg.privateItem,'numeric',sg.privateItem.answer+'.0'),'invalid');
  const th=generate('th-p3-money',{index:0});
  assert.equal(mark(th.privateItem,'numeric',th.privateItem.answer+' บาท'),'invalid');
  const mcq=generate('sg-p6-na2-mcq-core',{index:0,seed:seed(2)});
  assert.equal(mark(mcq.privateItem,'single-select',mcq.privateItem.answer),'correct');
  const wrong=mcq.publicItem.options.find(o=>o.id!==mcq.privateItem.answer);
  assert.equal(mark(mcq.privateItem,'single-select',wrong.id),'incorrect');
  assert.throws(()=>mark(sg.privateItem,'essay','x'),/unknown format/);
});

test('session harness: SG+TH, hint, revision, reload replay, duplicate rejection',()=>{
  const requests=[
    {familyId:'p6-percentage-change',index:3},
    {familyId:'th-p3-money',index:5},
    {familyId:buildSgAlgebra()[0].id.startsWith('cf')?'sg-p6-algebra-core':'',index:7},
    {familyId:'th-p3-time-core',index:9},
    {familyId:'sg-p6-na2-mcq-core',index:0,seed:seed(3)},
  ];
  const session=createSession(requests);
  const [a,b,, ,mcq]=session.entries;
  assert.equal(session.attempt(a.publicItem.itemId,a.privateItem.answer).result,'correct');
  const wrong=session.attempt(b.publicItem.itemId,'1');
  assert.equal(wrong.result,'incorrect');
  assert.ok(wrong.hint&&!wrong.solution);
  assert.equal(session.attempt(mcq.publicItem.itemId,'').result,'blank');
  const queue=session.revisionQueue();
  assert.equal(queue.length,2);
  assert.ok(queue.every(q=>q.diagnosis===null),'no diagnosis from a single answer');
  assert.ok(session.reveal(b.publicItem.itemId).solution);
  const restored=restoreSession(session.serialize(),requests);
  assert.equal(restored.serialize(),session.serialize(),'reload replay exact');
  assert.throws(()=>createSession([requests[0],requests[0]]),/duplicate item/);
  assert.throws(()=>restoreSession('not json',requests),/not JSON/);
  assert.throws(()=>generate('p6-percentage-change',{index:999}),/out of range/);
  assert.throws(()=>generate('sg-p6-na2-mcq-core',{index:0}),/seed/);
});

test('structured working is provisional manual rubric only',()=>{
  const {privateItem}=generate('sg-p6-algebra-core',{index:0});
  const review=submitWorking(privateItem,'x = 4 because 3x = 12');
  assert.equal(review.status,'manual-review');
  assert.equal(review.automatedMarks,null);
  assert.equal(review.rubric.length,3);
});

test('trust boundary synthetic exercise: verify, replay and cross-registry rejected',()=>{
  const result=exerciseTrustBoundary();
  assert.equal(result.verified,true);
  assert.equal(result.replayRejected,true);
  assert.equal(result.crossRegistryRejected,true);
});
