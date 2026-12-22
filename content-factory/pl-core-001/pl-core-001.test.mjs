import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {FAMILIES,QUARANTINED,R8_FIXTURE_ID,QUARANTINED_FAMILY_ID,listFamilies,descriptor,
  verifyDescriptor,verifyRegistryPins,generate,familySize,mark,
  submitWorking,createSession,restoreSession} from './adapter.mjs';
import {readFileSync} from 'node:fs';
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
  // Round 2 Major 4: sourceCommit tamper (40 zeros) must be rejected.
  const zeroCommit=structuredClone(sg);
  zeroCommit.registry={...zeroCommit.registry,sourceCommit:'0'.repeat(40)};
  assert.throws(()=>verifyDescriptor(zeroCommit),/sourceCommit mismatch/);
  const extraKey=structuredClone(sg);extraKey.extra=true;
  assert.throws(()=>verifyDescriptor(extraKey),/unknown key/);
  const extraReg=structuredClone(sg);extraReg.registry={...extraReg.registry,extra:1};
  assert.throws(()=>verifyDescriptor(extraReg),/unknown key/);
  assert.throws(()=>verifyDescriptor({}),/missing key/);
  assert.throws(()=>verifyDescriptor(null),/must be an object/);
  // Local families carry non-null deterministic digests, verified by recompute.
  for(const id of ['sg-p6-algebra-core','th-p3-time-core',R8_FIXTURE_ID]){
    const d=descriptor(id);
    assert.match(d.registry.hash,/^[0-9a-f]{64}$/);
    assert.match(d.registry.sourceHash,/^[0-9a-f]{64}$/);
    assert.equal(verifyDescriptor(structuredClone(d)).familyId,id);
    const tampered=structuredClone(d);
    tampered.registry={...tampered.registry,sourceHash:'0'.repeat(64)};
    assert.throws(()=>verifyDescriptor(tampered),/sourceHash mismatch/);
  }
  assert.ok(verifyRegistryPins().every(r=>r.verified));
  // R8 sourceHash is the frozen generator file hash (generator untouched).
  assert.equal(createHash('sha256').update(readFileSync(new URL('../percentage-mcq.mjs',import.meta.url))).digest('hex'),
    descriptor(R8_FIXTURE_ID).registry.sourceHash);
});

test('public/private separation for every family',()=>{
  for(const f of FAMILIES){
    const {publicItem,privateItem}=generate(f.familyId,f.format==='single-select'?{index:0,seed:seed(1)}:{index:0});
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
  assert.equal(new Set(time.map(r=>r.stem)).size,200,'TH time v2 distinct stems');
  assert.equal(new Set(algebra.map(r=>r.stem)).size,200,'algebra distinct stems');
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
  const mcq=generate(R8_FIXTURE_ID,{index:0,seed:seed(2)});
  assert.equal(mark(mcq.privateItem,'single-select',mcq.privateItem.answer),'correct');
  const wrong=mcq.publicItem.options.find(o=>o.id!==mcq.privateItem.answer);
  assert.equal(mark(mcq.privateItem,'single-select',wrong.id),'incorrect');
  assert.throws(()=>mark(sg.privateItem,'essay','x'),/unknown format/);
  // Round 2 Major 5: arbitrary non-option string is invalid, not incorrect.
  assert.equal(mark(mcq.privateItem,'single-select','not-one-of-the-options'),'invalid');
  assert.equal(mark(mcq.privateItem,'single-select',42),'invalid');
  assert.equal(mark(mcq.privateItem,'single-select',''),'blank');
  // Unknown format rejected even with blank input.
  assert.throws(()=>mark(sg.privateItem,'essay',''),/unknown format/);
  assert.throws(()=>mark(sg.privateItem,'essay',null),/unknown format/);
  // Numeric formatting contract.
  assert.equal(mark(sg.privateItem,'numeric',' '+sg.privateItem.answer+' '),'correct');
  assert.equal(mark(sg.privateItem,'numeric','0'+sg.privateItem.answer),'correct');
  assert.equal(mark(sg.privateItem,'numeric','1,000'),'invalid');
  assert.equal(mark(sg.privateItem,'numeric','1e3'),'invalid');
  assert.equal(mark(sg.privateItem,'numeric',123),'invalid');
  assert.equal(mark(sg.privateItem,'numeric','9'.repeat(300)),'invalid');
});

test('session harness: SG+TH, hint, revision, reload replay, duplicate rejection',()=>{
  const requests=[
    {familyId:'p6-percentage-change',index:3},
    {familyId:'th-p3-money',index:5},
    {familyId:buildSgAlgebra()[0].id.startsWith('cf')?'sg-p6-algebra-core':'',index:7},
    {familyId:'th-p3-time-core',index:9},
    {familyId:R8_FIXTURE_ID,index:0,seed:seed(3)},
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
  assert.throws(()=>generate(R8_FIXTURE_ID,{index:0}),/seed/);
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

test('Round 3 Major 1: successor quarantined, R8 technical fixture exposed',()=>{
  assert.ok(!listFamilies().some(f=>f.familyId===QUARANTINED_FAMILY_ID));
  assert.equal(QUARANTINED[0].status,'quarantined-research-only-no-go');
  assert.throws(()=>descriptor(QUARANTINED_FAMILY_ID),/quarantined research-only/);
  assert.throws(()=>generate(QUARANTINED_FAMILY_ID,{index:0,seed:seed(1)}),/quarantined/);
  assert.throws(()=>familySize(QUARANTINED_FAMILY_ID),/quarantined/);
  assert.throws(()=>createSession([{familyId:QUARANTINED_FAMILY_ID,index:0,seed:seed(1)}]),/quarantined/);
  const r8=generate(R8_FIXTURE_ID,{index:0,seed:seed(1)});
  assert.equal(r8.publicItem.status,'technical-fixture-only-non-educator-experimental');
  assert.equal(r8.publicItem.options.length,4);
  assert.equal(familySize(R8_FIXTURE_ID),40);
  // Independent stem oracle for the fixture item.
  const m=/^(\d+)% of a number is (\d+)\. What is the number\?$/.exec(r8.publicItem.stem);
  const whole=100*Number(m[2])/Number(m[1]);
  assert.equal(Number(r8.publicItem.options.find(o=>o.id===r8.privateItem.answer).text),whole);
});

test('Round 3 Major 3: content-derived identity across seeds and versions',()=>{
  const a=generate(R8_FIXTURE_ID,{index:0,seed:createHash('sha256').update('independent-a').digest()});
  const b=generate(R8_FIXTURE_ID,{index:0,seed:createHash('sha256').update('independent-b').digest()});
  assert.notEqual(a.publicItem.stem,b.publicItem.stem);
  assert.notEqual(a.publicItem.itemId,b.publicItem.itemId,'different items, different ids');
  const replay=generate(R8_FIXTURE_ID,{index:0,seed:createHash('sha256').update('independent-a').digest()});
  assert.equal(replay.publicItem.itemId,a.publicItem.itemId,'same-seed replay stable');
  assert.match(a.publicItem.itemId,/^sg-p6-na2-mcq-r8-fixture@v1:[0-9a-f]{32}$/);
  // Multi-seed selection: ids unique across seeds/indices.
  const ids=new Set();
  for(let s=0;s<2;s++)for(let i=0;i<40;i++)
    ids.add(generate(R8_FIXTURE_ID,{index:i,seed:seed(s)}).publicItem.itemId);
  assert.equal(ids.size,80);
  // Numeric identity is versioned and content-derived too.
  const n1=generate('th-p3-time-core',{index:0});
  assert.match(n1.publicItem.itemId,/^th-p3-time-core@v2:[0-9a-f]{32}$/);
  assert.notEqual(n1.publicItem.itemId,generate('th-p3-time-core',{index:1}).publicItem.itemId);
});

test('Round 3 Major 2: restore validates and recomputes; tampering rejected',()=>{
  const requests=[{familyId:'p6-percentage-change',index:3},{familyId:R8_FIXTURE_ID,index:0,seed:seed(3)}];
  const session=createSession(requests);
  const [sg,mcq]=session.entries;
  assert.equal(session.attempt(sg.publicItem.itemId,'0').result,'incorrect');
  assert.equal(session.attempt(mcq.publicItem.itemId,'not-one-of-the-options').result,'invalid');
  assert.equal(session.attempt(mcq.publicItem.itemId,42).result,'invalid');
  assert.equal(session.attempt(sg.publicItem.itemId,null).result,'blank');
  const serialized=session.serialize();
  assert.ok(!serialized.includes('privateOptionCode')&&!serialized.includes('"answer"'));
  const restored=restoreSession(serialized,requests);
  assert.equal(restored.serialize(),serialized);
  assert.equal(restored.revisionQueue().length,2);
  assert.ok(restored.revisionQueue().every(q=>!('privateOptionCode' in q)&&q.diagnosis===null));
  // Tamper saved result incorrect -> correct: must be rejected, queue not emptied.
  const tampered=JSON.parse(serialized);
  tampered.entries[0].attempts[0].result='correct';
  assert.throws(()=>restoreSession(JSON.stringify(tampered),requests),/does not recompute/);
  // attempts:null must be rejected, not crash revisionQueue later.
  const nullAttempts=JSON.parse(serialized);nullAttempts.entries[0].attempts=null;
  assert.throws(()=>restoreSession(JSON.stringify(nullAttempts),requests),/attempts malformed/);
  const extraTop=JSON.parse(serialized);extraTop.extra=1;
  assert.throws(()=>restoreSession(JSON.stringify(extraTop),requests),/unknown key/);
  const extraAttempt=JSON.parse(serialized);extraAttempt.entries[0].attempts[0].code='M1';
  assert.throws(()=>restoreSession(JSON.stringify(extraAttempt),requests),/unknown key/);
  const wrongVersion=JSON.parse(serialized);wrongVersion.adapterVersion=1;
  assert.throws(()=>restoreSession(JSON.stringify(wrongVersion),requests),/shape invalid/);
  const tamperedStem=JSON.parse(serialized);tamperedStem.entries[0].publicItem.stem='tampered';
  assert.throws(()=>restoreSession(JSON.stringify(tamperedStem),requests),/public item mismatch/);
  assert.throws(()=>restoreSession('x'.repeat(1048577),requests),/bounded text/);
  assert.throws(()=>restoreSession(serialized,[requests[0]]),/entry count mismatch/);
});

test('Round 3 warnings: SG SGD display unit, bounded schema/inputs',()=>{
  assert.equal(generate('p6-percentage-change',{index:0}).publicItem.unit,'number');
  assert.equal(generate('p6-percentage-change',{index:100}).publicItem.unit,'SGD');
  assert.equal(generate('p6-percentage-change',{index:150}).publicItem.unit,'SGD');
  assert.equal(descriptor('p6-percentage-change').unit,'number-or-SGD');
  // Canonical pin preserved despite adapter-level unit metadata.
  assert.equal(buildPercentageChangeLedger().sha256,
    '1c73fb300fa75ff46cdf0e5a919e8e0393461f36b33272a7a49e842537ba6182');
  assert.throws(()=>createSession([]),/bounded/);
  assert.throws(()=>createSession(Array.from({length:65},()=>({familyId:'th-p3-money',index:0}))),/bounded/);
  assert.throws(()=>createSession([{familyId:'th-p3-money',index:0,extra:1}]),/unknown key/);
  assert.throws(()=>generate('th-p3-money',{index:0,seed:seed(1)}),/only accepted/);
  assert.throws(()=>generate('th-p3-money',{index:0,extra:1}),/unknown key/);
  assert.throws(()=>listFamilies({locale:42}),/short string/);
  assert.throws(()=>submitWorking(generate('sg-p6-algebra-core').privateItem,'x'.repeat(10001)),/bounded/);
  const s=createSession([{familyId:'th-p3-money',index:0}]);
  const id=s.entries[0].publicItem.itemId;
  assert.equal(s.attempt(id,'9'.repeat(300)).result,'invalid');
  const restored=restoreSession(s.serialize(),[{familyId:'th-p3-money',index:0}]);
  assert.equal(restored.entries[0].attempts[0].result,'invalid','oversized invalid survives reload');
});
