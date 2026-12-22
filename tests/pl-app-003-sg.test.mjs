// PL-APP-003 SG calibrated Percentage+Algebra tests. Fake-DOM harness is
// NOT browser/device/screen-reader evidence (browser verification pending).
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CALIBRATION,CALIBRATED_POOL,OBJECTIVES,mixedTierCounts,
  selectCalibrated,markCalibrated,poolSummary,parseLinearExpression}
  from '../sg/preview/pl-app-003-calibration.mjs';
import {createSession,serialize,restore,saveSession,resetSession,
  qaStorageKey,QA_INK_PACK,ADAPTER_CONTRACT} from '../sg/preview/pl-app-003-adapter.mjs';
import {auditFixtures} from '../qa/pl-app-003/audit.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const num=s=>Number(String(s).replace(/[$,]/g,''));

test('audit: all 96 existing fixtures recomputed independently',()=>{
  const {rows,summary}=auditFixtures();
  assert.equal(summary.total,96);assert.equal(summary.correct,96);
  assert.equal(summary.incorrect,0);
  assert.deepEqual(summary.byFamily,{'p6-percentage-change':48,'sg-p6-algebra-core':48});
  assert.deepEqual(summary.bySubtopic,{'percentage-increase':12,
    'percentage-decrease':12,'percentage-increase-sgd':12,
    'percentage-decrease-sgd':12,'algebra-evaluate':16,'algebra-solve':16,
    'algebra-word':16});
  assert.deepEqual(summary.byTier,{unlabelled:96});
  assert.equal(summary.duplicateStems,0);assert.equal(summary.duplicateIds,0);
  assert.equal(rows.length,96);
  const csv=read('../qa/pl-app-003/audit.csv');
  assert.equal(csv.trim().split('\n').length,97);
});

test('calibration metadata versioned, internal labels, pinned commits',()=>{
  assert.equal(CALIBRATION.version,'pl-app-003-calibration-v1');
  assert.equal(CALIBRATION.baseCandidate,'91f27e629dbff7822bfedea012d13e9c0212d8ed');
  assert.equal(CALIBRATION.sourceCoreCommit,'7005d818b735564596b974e22587c7209961565f');
  assert.equal(CALIBRATION.internalLabelsOnly,true);
  assert.deepEqual(CALIBRATION.tiers.map(t=>t.label),
    ['Basic','Standard','PSLE Challenge']);
  assert.match(CALIBRATION.rounding,/4\/7\/3/);
  assert.equal(ADAPTER_CONTRACT,'pl-app-003-sg-v1');
  assert.equal(QA_INK_PACK,'qa-pl-app-003-sg-v1');
});

test('difficulty counts: pool 252, 84/tier, 36/objective, 12 per cell',()=>{
  const s=poolSummary();assert.equal(s.total,252);
  assert.deepEqual(s.byTier,{basic:84,standard:84,challenge:84});
  for(const o of OBJECTIVES)assert.equal(s.byObjective[o.id],36,o.id);
  assert.equal(Object.keys(s.byTierObjective).length,21);
  assert.ok(Object.values(s.byTierObjective).every(n=>n===12));
  assert.equal(new Set(CALIBRATED_POOL.map(i=>i.publicItem.itemId)).size,252);
  assert.equal(new Set(CALIBRATED_POOL.map(i=>i.publicItem.stem)).size,252);
});

test('mixed allocation 30/50/20 largest-remainder; 14 = 4/7/3',()=>{
  assert.deepEqual(mixedTierCounts(14),{basic:4,standard:7,challenge:3});
  assert.deepEqual(mixedTierCounts(10),{basic:3,standard:5,challenge:2});
  assert.deepEqual(mixedTierCounts(20),{basic:6,standard:10,challenge:4});
  for(let n=4;n<=28;n++){const c=mixedTierCounts(n);
    assert.equal(c.basic+c.standard+c.challenge,n);}
  const sel=selectCalibrated({seed:'alpha',mode:'mixed',count:14});
  assert.deepEqual(sel.meta.actualTierCounts,{basic:4,standard:7,challenge:3});
  assert.deepEqual(sel.meta.fallback,[]);
});

test('objective coverage: mixed covers all 7, topic/objective modes exact',()=>{
  const mixed=selectCalibrated({seed:'alpha',count:14});
  assert.equal(new Set(mixed.items.map(i=>i.subtopic)).size,7);
  for(const o of OBJECTIVES)
    assert.equal(mixed.items.filter(i=>i.subtopic===o.id).length,2,o.id);
  const pct=selectCalibrated({seed:'alpha',mode:'percentage',count:14});
  assert.ok(pct.items.every(i=>i.publicItem.topic==='percentage'));
  assert.equal(new Set(pct.items.map(i=>i.subtopic)).size,3);
  const alg=selectCalibrated({seed:'alpha',mode:'algebra',count:14});
  assert.ok(alg.items.every(i=>i.publicItem.topic==='algebra'));
  assert.equal(new Set(alg.items.map(i=>i.subtopic)).size,4);
  for(const tier of ['basic','standard','challenge']){
    const sel=selectCalibrated({seed:'alpha',mode:tier,count:14});
    assert.ok(sel.items.every(i=>i.tier===tier),tier);
    assert.equal(new Set(sel.items.map(i=>i.subtopic)).size,7,tier);}
});

test('transparent fallback when requested slice is exhausted',()=>{
  // objective slice has 12/tier; count 28 mixed needs 14 standard > 12.
  const sel=selectCalibrated({seed:'alpha',mode:'objective:alg-simplify',count:28});
  assert.equal(sel.items.length,28);
  assert.equal(new Set(sel.items.map(i=>i.publicItem.itemId)).size,28);
  assert.ok(sel.meta.fallback.length>0);
  for(const f of sel.meta.fallback){
    assert.equal(f.objectiveId,'alg-simplify');
    assert.notEqual(f.requestedTier,f.usedTier);assert.ok(f.reason);}
  assert.notDeepEqual(sel.meta.actualTierCounts,sel.meta.requestedTierCounts);
  // No fallback in normal mixed/tier practice.
  assert.deepEqual(selectCalibrated({seed:'a',mode:'challenge',count:28}).meta.fallback,[]);
});

// Independent recomputation from the stem text (never the stored answer).
function recompute(item){
  const stem=item.publicItem.stem;let m;
  switch(item.subtopic){
    case 'pct-find-whole':
      m=stem.match(/^(\$?[\d,]+) (?:is|are) (\d+)%/);
      return num(m[1])*100/Number(m[2]);
    case 'pct-change-percent':
      m=stem.match(/from (\$?[\d,]+) to (\$?[\d,]+)/);
      return Math.abs(num(m[2])-num(m[1]))/num(m[1])*100;
    case 'pct-change-amount':
      m=stem.match(/of (\$?[\d,]+) (?:increases|decreases) by (\d+)%/);
      return num(m[1])*Number(m[2])/100;
    case 'alg-simplify':{
      m=stem.match(/Simplify (\d+)([a-z]) \+ (\d+) \+ (\d+)\2 ([+-]) (\d+)\./);
      const coeff=+m[1]+ +m[4],constant=+m[3]+(m[5]==='+'?+m[6]:- +m[6]);
      return {coeff,constant,variable:m[2]};}
    case 'alg-substitution':
      m=stem.match(/If x = ([\d,]+) and y = ([\d,]+), find the value of (\d+)x \+ (\d+)y \+ ([\d,]+)/);
      if(m)return +m[3]*num(m[1])+ +m[4]*num(m[2])+num(m[5]);
      m=stem.match(/If x = ([\d,]+), find the value of (\d+)x \+ ([\d,]+)/);
      return +m[2]*num(m[1])+num(m[3]);
    case 'alg-linear-equations':
      m=stem.match(/Solve (\d+)x ([+-]) ([\d,]+) = ([\d,]+)/);
      return (m[2]==='+'?num(m[4])-num(m[3]):num(m[4])+num(m[3]))/ +m[1];
    case 'alg-unknown-interpretation':{
      m=stem.match(/\$([\d,]+) joining fee plus \$([\d,]+) per session/);
      const fixed=num(m[1]),per=num(m[2]);
      const paid=stem.match(/paid \$([\d,]+) in total/);
      if(paid)return (num(paid[1])-fixed)/per;
      const n=stem.match(/attends ([\d,]+) sessions/);
      return per*num(n[1])+fixed;}
    default:throw new Error('unknown '+item.subtopic);
  }
}
test('answer correctness + uniqueness: all 252 recomputed from stems',()=>{
  for(const item of CALIBRATED_POOL){
    const expected=recompute(item);
    if(item.publicItem.format==='expression'){
      assert.deepEqual(parseLinearExpression(item.privateItem.answer),expected,
        item.publicItem.stem);
    }else{
      assert.ok(Math.abs(expected-Math.round(expected))<1e-9,item.publicItem.stem);
      assert.equal(String(Math.round(expected)),item.privateItem.answer,item.publicItem.stem);
    }
    assert.equal(markCalibrated(item.privateItem,item.publicItem.format,
      item.privateItem.answer),'correct',item.publicItem.stem);
    assert.ok(item.privateItem.approach.length>10);
    assert.match(item.privateItem.approach,/Bar model|Units/);
    assert.equal(item.publicItem.calibration.version,CALIBRATION.version);
    assert.equal(item.publicItem.calibration.tier,item.tier);
  }
  // Varied scales: thousands present in challenge, hundreds in standard.
  const scales=t=>new Set(CALIBRATED_POOL.filter(i=>i.tier===t)
    .map(i=>i.publicItem.calibration.scale));
  assert.ok([...scales('challenge')].some(s=>s.includes('thousands')));
  assert.ok([...scales('standard')].some(s=>s.includes('hundreds')));
});

test('grading: units, percent vs amount, expression equivalence',()=>{
  const pct={answer:'25',unit:'%'},sgd={answer:'300',unit:'SGD'},
    plain={answer:'42',unit:'number'},expr={answer:'5x + 3',unit:'expression'};
  assert.equal(markCalibrated(pct,'numeric','25%'),'correct');
  assert.equal(markCalibrated(pct,'numeric','25 percent'),'correct');
  assert.equal(markCalibrated(pct,'numeric','25 dollars'),'invalid');
  assert.equal(markCalibrated(sgd,'numeric','$300'),'correct');
  assert.equal(markCalibrated(sgd,'numeric','300 dollars'),'correct');
  assert.equal(markCalibrated(sgd,'numeric','300%'),'invalid');
  assert.equal(markCalibrated(plain,'numeric',' 42 '),'correct');
  assert.equal(markCalibrated(plain,'numeric','42%'),'invalid');
  assert.equal(markCalibrated(plain,'numeric',''),'blank');
  assert.equal(markCalibrated(plain,'numeric','4.2'),'incorrect');
  assert.equal(markCalibrated(plain,'numeric','42.0'),'correct');
  assert.equal(markCalibrated(expr,'expression','3 + 5x'),'correct');
  assert.equal(markCalibrated(expr,'expression','5x+3'),'correct');
  assert.equal(markCalibrated(expr,'expression','5x + 4'),'incorrect');
  assert.equal(markCalibrated(expr,'expression','5y + 3'),'invalid');
  assert.equal(markCalibrated(expr,'expression','5(x + 3)'),'invalid');
});

test('deterministic stable IDs and replay; seed varies selection',()=>{
  const a=selectCalibrated({seed:'alpha',count:14}).items.map(i=>i.publicItem.itemId);
  const b=selectCalibrated({seed:'alpha',count:14}).items.map(i=>i.publicItem.itemId);
  const c=selectCalibrated({seed:'beta',count:14}).items.map(i=>i.publicItem.itemId);
  assert.deepEqual(a,b);assert.notDeepEqual(a,c);
  assert.ok(a.every(id=>id.startsWith('pl003-')));
  const s=createSession({seed:'alpha',count:14,sessionId:'s1'});
  s.attempt(s.entries[0].publicItem.itemId,'999999','working');
  const restored=restore(serialize(s));
  assert.deepEqual(restored.entries.map(e=>e.publicItem.itemId),a);
  assert.deepEqual(restored.outcomes(),s.outcomes());
  // Tampered result / fallback rejected, nothing regraded.
  const tampered=JSON.parse(serialize(s));
  tampered.entries[0].attempts[0].result='correct';
  assert.throws(()=>restore(JSON.stringify(tampered)),/does not recompute/);
  const tamperedFb=JSON.parse(serialize(
    createSession({seed:'alpha',mode:'objective:alg-simplify',count:28})));
  tamperedFb.fallback=[];
  assert.throws(()=>restore(JSON.stringify(tamperedFb)),/fallback/);
});

test('revision queue exact resume + CAS storage isolation',()=>{
  const s=createSession({seed:'repro',count:14,sessionId:'s2'});
  const [q1,q2]=s.entries;
  s.attempt(q1.publicItem.itemId,'x');s.setPosition(1);
  s.attempt(q2.publicItem.itemId,'x');
  assert.deepEqual(s.startRevision(),[q1.publicItem.itemId,q2.publicItem.itemId]);
  s.attempt(q1.publicItem.itemId,q1.privateItem.answer);
  s.setPosition(1);
  const restored=restore(serialize(s));
  assert.equal(restored.view,'revision');
  assert.deepEqual(restored.currentQueue(),[q1.publicItem.itemId,q2.publicItem.itemId]);
  assert.equal(restored.currentIndex(),1);
  const store=new Map();const storage={
    getItem:k=>store.has(k)?store.get(k):null,
    setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const key=qaStorageKey('/sg/preview/');
  assert.equal(key,'pocket-laoshi-qa-pl-app-003-sg-v1@/sg/preview/');
  const saved=saveSession(storage,key,s,null);assert.ok(saved.ok);
  assert.equal(saveSession(storage,key,s,null).conflict,true);
  assert.ok(resetSession(storage,key,saved.snapshot).ok);
  assert.equal(storage.getItem(key),null);
  assert.throws(()=>s.reveal(s.entries[5].publicItem.itemId),/attempt/);
});

test('integration: precache, script wiring, qa excluded, legacy untouched markers',()=>{
  const html=read('../sg/preview/index.html'),sw=read('../sg/preview/sw.js');
  assert.ok(html.includes('<script type="module" src="pl-app-003.mjs"></script>'));
  assert.ok(html.includes('<script type="module" src="pl-app-002.mjs"></script>'));
  assert.ok(sw.includes("CACHE=PREFIX+'r49'"));
  for(const asset of ['./pl-app-003.mjs','./pl-app-003-adapter.mjs',
    './pl-app-003-calibration.mjs','./pl-app-002.mjs','./pl-app-002-fixtures.mjs'])
    assert.ok(sw.includes(asset),asset);
  assert.ok(read('../_config.yml').includes('- qa/pl-app-003'));
  const src=read('../sg/preview/pl-app-003.mjs')+
    read('../sg/preview/pl-app-003-adapter.mjs')+
    read('../sg/preview/pl-app-003-calibration.mjs');
  assert.ok(!/r8|diagnostic/i.test(src.replace(/no hosted R8\/diagnostic/g,''))||
    src.includes('no hosted R8'));
  assert.ok(src.includes('mountWorkingPad'));assert.ok(src.includes('createVoiceTutor'));
  assert.ok(!src.includes('sg-p6-na2-mcq-core'));
});

test('UI mount (fake DOM): entry, start mixed 14, check, revision, ink isolation',async()=>{
  const {mountCalibratedQA,qaInkKey,listQaInk}=await import('../sg/preview/pl-app-003.mjs');
  class El{constructor(tag){this.tagName=tag;this.children=[];this.parentNode=null;
      this.hidden=false;this.disabled=false;this.value='';this.textContent='';
      this.listeners={};this.attrs={};}
    setAttribute(k,v){this.attrs[k]=v;if(k==='id')this.id=v;if(k==='hidden')this.hidden=true;}
    getAttribute(k){return this.attrs[k];}
    addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
    append(c){c.parentNode=this;this.children.push(c);}
    focus(){this.focused=true;}
    click(){for(const f of this.listeners.click??[])f();}
    findAll(pred,out=[]){if(pred(this))out.push(this);
      for(const c of this.children)c.findAll(pred,out);return out;}}
  const main=new El('main'),home=new El('section');home.id='home';
  const practice=new El('button');practice.id='practice';
  const actions=new El('div');actions.append(practice);home.append(actions);
  main.append(home);
  const byId=id=>main.findAll(e=>e.id===id)[0]??null;
  const document={createElement:t=>new El(t),getElementById:byId,
    addEventListener:()=>{}};
  const store=new Map();const storage={get length(){return store.size;},
    key:i=>[...store.keys()][i]??null,
    getItem:k=>store.has(k)?store.get(k):null,
    setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  let boundKey='unset';
  const handle=mountCalibratedQA({document,storage,pathname:'/sg/preview/',
    synth:null,Utterance:null,events:{addEventListener:()=>{}},
    mountPad:()=>({bind:k=>{boundKey=k;},pendingCount:0})});
  assert.ok(handle);assert.ok(byId('qa003-entry'));
  handle.open();assert.equal(home.hidden,true);
  const startBtn=main.findAll(e=>e.textContent==='Start calibrated practice')[0];
  startBtn.click();
  assert.ok(handle.session);assert.equal(handle.session.entries.length,14);
  assert.deepEqual(handle.session.selectionMeta.actualTierCounts,
    {basic:4,standard:7,challenge:3});
  assert.ok(boundKey.includes('qa-pl-app-003-sg-v1'));
  assert.equal(boundKey,qaInkKey('/sg/preview/',handle.session.sessionId,
    handle.session.entries[0].publicItem.itemId));
  assert.deepEqual(listQaInk(storage,'/sg/preview/'),[]);
  const answer=byId('qa003-answer');
  answer.value=handle.session.entries[0].privateItem.answer;
  main.findAll(e=>e.textContent==='Check answer')[0].click();
  assert.match(byId('qa003-feedback').textContent,/Correct\./);
  assert.match(byId('qa003-feedback').textContent,/Approach:/);
  // Wrong answer on Q2 -> revision queue contains exactly Q2.
  main.findAll(e=>e.textContent==='Next question')[0].click();
  answer.value='999999';
  main.findAll(e=>e.textContent==='Check answer')[0].click();
  main.findAll(e=>e.textContent==='Revise mistakes')[0].click();
  assert.deepEqual(handle.session.currentQueue(),
    [handle.session.entries[1].publicItem.itemId]);
  handle.close();assert.equal(home.hidden,false);
  assert.ok(storage.getItem(qaStorageKey('/sg/preview/')));
  // Idempotent second mount returns same handle.
  assert.equal(mountCalibratedQA({document,storage,pathname:'/sg/preview/',
    mountPad:()=>({bind:()=>{},pendingCount:0})}),handle);
});
