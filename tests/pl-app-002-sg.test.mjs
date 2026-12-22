// PL-APP-002 SG integration tests. The DOM harness below is a labelled
// fake-DOM harness, NOT browser/device/screen-reader evidence; responsive
// widths are asserted via CSS text checks only.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSession,createDiagnostic,selectItems,serialize,restore,
  saveSession,resetSession,qaStorageKey,listFamilies,descriptor,mark,
  ADAPTER_CONTRACT,SOURCE_CORE_COMMIT} from '../sg/preview/pl-app-002-adapter.mjs';
import {mountQA} from '../sg/preview/pl-app-002.mjs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const memStorage=()=>{const m=new Map();return{map:m,
  getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),
  removeItem:k=>m.delete(k)};};

test('adapter pins eligible SG families, subtopics and quarantined successor',()=>{
  assert.equal(ADAPTER_CONTRACT,'pl-app-002-sg-v1');
  assert.equal(SOURCE_CORE_COMMIT,'7005d818b735564596b974e22587c7209961565f');
  const fams=listFamilies();
  assert.deepEqual(fams.map(f=>f.familyId),['p6-percentage-change','sg-p6-algebra-core']);
  assert.deepEqual(fams.flatMap(f=>f.subtopics),[
    'percentage-increase','percentage-decrease','percentage-increase-sgd',
    'percentage-decrease-sgd','algebra-evaluate','algebra-solve','algebra-word']);
  assert.ok(fams.every(f=>f.poolSize===48));
  assert.throws(()=>descriptor('sg-p6-na2-mcq-core'),/quarantined/);
  assert.throws(()=>createSession({mode:'family',familyId:'sg-p6-na2-mcq-core'}),/quarantined/);
});

test('seeded rotation: replay stable, seed varies, subtopics rotate, no repeats',()=>{
  const a=selectItems({seed:'alpha',count:14}).map(i=>i.publicItem.itemId);
  const b=selectItems({seed:'alpha',count:14}).map(i=>i.publicItem.itemId);
  const c=selectItems({seed:'beta',count:14}).map(i=>i.publicItem.itemId);
  assert.deepEqual(a,b);assert.notDeepEqual(a,c);
  assert.equal(new Set(a).size,14);
  const subs=selectItems({seed:'alpha',count:14}).map(i=>i.subtopic);
  assert.equal(new Set(subs.slice(0,7)).size,7); // first rotation hits every subtopic
  const fam=selectItems({seed:'alpha',mode:'family',familyId:'sg-p6-algebra-core',count:12});
  assert.ok(fam.every(i=>i.publicItem.familyId==='sg-p6-algebra-core'));
  assert.equal(new Set(fam.slice(0,3).map(i=>i.subtopic)).size,3);
  assert.throws(()=>selectItems({count:3}),/count/);
  assert.throws(()=>selectItems({seed:'x'.repeat(65)}),/seed/);
});

test('deterministic feedback, hints, reveal-after-attempt and revision queue',()=>{
  const s=createSession({seed:'alpha',count:7});
  const first=s.entries[0];
  assert.throws(()=>s.reveal(first.publicItem.itemId),/attempt/);
  const wrong=s.attempt(first.publicItem.itemId,'999999','working');
  assert.equal(wrong.result,'incorrect');assert.ok(wrong.hint);
  assert.equal(wrong.solution,null);assert.equal(wrong.automatedMethodMarks,null);
  assert.deepEqual(s.revisionQueue().map(r=>r.itemId),[first.publicItem.itemId]);
  const right=s.attempt(first.publicItem.itemId,first.privateItem.answer);
  assert.equal(right.result,'correct');assert.ok(right.solution);
  assert.deepEqual(s.revisionQueue(),[]);
  assert.equal(s.attempt(s.entries[1].publicItem.itemId,'').result,'blank');
  assert.equal(s.attempt(s.entries[1].publicItem.itemId,'1.5').result,'invalid');
  assert.equal(mark({answer:'5'},'numeric',' 05 '),'correct');
});

test('pause/resume/reset: exact replay, tamper rejected, CAS conflict safe',()=>{
  const storage=memStorage(),key=qaStorageKey('/sg/preview/');
  const s=createSession({seed:'gamma',count:14});
  s.attempt(s.entries[0].publicItem.itemId,s.entries[0].privateItem.answer);
  s.index=3;s.setDraft(s.entries[3].publicItem.itemId,'12','draft working');
  const saved=saveSession(storage,key,s,null);
  assert.equal(saved.ok,true);
  const resumed=restore(storage.getItem(key));
  assert.deepEqual(resumed.entries.map(e=>e.publicItem.itemId),
    s.entries.map(e=>e.publicItem.itemId));
  assert.equal(resumed.index,3);
  assert.equal(resumed.drafts[s.entries[3].publicItem.itemId].answer,'12');
  assert.equal(resumed.outcomes()[0],'correct');
  // Stale tab cannot overwrite or reset.
  assert.equal(saveSession(storage,key,s,null).conflict,true);
  assert.equal(resetSession(storage,key,null).conflict,true);
  assert.equal(storage.getItem(key),saved.snapshot);
  // Tampered result is rejected, never regraded into place.
  const tampered=JSON.parse(saved.snapshot);
  tampered.entries[0].attempts[0].result='incorrect';
  assert.throws(()=>restore(JSON.stringify(tampered)),/recompute/);
  assert.equal(resetSession(storage,key,saved.snapshot).ok,true);
  assert.equal(storage.getItem(key),null);
  assert.equal(serialize(resumed).includes('gamma'),true);
});

test('R8 diagnostic is local-only: never saved, never in revision',()=>{
  const d=createDiagnostic({count:5});
  assert.equal(d.entries.length,5);
  assert.ok(d.entries.every(e=>e.publicItem.format==='single-select'));
  const e=d.entries[0];
  assert.equal(d.attempt(e.publicItem.itemId,e.privateItem.answer).result,'correct');
  assert.equal(d.attempt(e.publicItem.itemId,'not-an-option').result,'invalid');
  assert.deepEqual(d.revisionQueue(),[]);
  assert.throws(()=>serialize(d),/local-only/);
  const storage=memStorage();
  assert.throws(()=>saveSession(storage,qaStorageKey('/sg/preview/'),d,null),/local-only/);
  assert.equal(storage.map.size,0);
});

test('storage isolation: QA code references no learner-data keys',()=>{
  const src=read('../sg/preview/pl-app-002-adapter.mjs')+read('../sg/preview/pl-app-002.mjs');
  for(const forbidden of ['HISTORY_KEY','SESSION_KEY','practiceKey','revisionKey',
    'pocket-laoshi-sg-v2-preview','pocket-laoshi-practice','pocket-laoshi-adaptive',
    'pocket-laoshi-ink','mission-v1','achievement-points','sg-session',
    'practice-recovery','points.mjs','mission.mjs','progress-migration'])
    assert.ok(!src.includes(forbidden),forbidden);
  assert.ok(src.includes('pocket-laoshi-qa-pl-app-002-sg-v1'));
});

test('existing app flow integration: script, entry, offline precache, CSS widths',()=>{
  const html=read('../sg/preview/index.html');
  assert.ok(html.includes('<script type="module" src="pl-app-002.mjs"></script>'));
  // Existing surfaces preserved.
  for(const id of ['id="home"','id="quiz"','id="results"','id="mission-start"',
    'id="working-pad"','id="voice-panel"','data-tab="learn"'])
    assert.ok(html.includes(id),id);
  // Responsive width checks via CSS text (not rendered-layout evidence).
  assert.ok(html.includes('@media(max-width:480px){#qa002-options{grid-template-columns:minmax(0,1fr)}}'));
  assert.ok(html.includes('#qa002-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'));
  assert.ok(html.includes('#pl-app-002 button{min-height:44px}'));
  const sw=read('../sg/preview/sw.js');
  assert.ok(sw.includes("CACHE=PREFIX+'r47'"));
  for(const asset of ['./pl-app-002.mjs','./pl-app-002-adapter.mjs','./pl-app-002-fixtures.mjs',
    './preview.mjs','../drafts/statistics.json'])
    assert.ok(sw.includes("'"+asset+"'"),asset);
});

// --- labelled fake-DOM harness (not a browser) ---
class FakeEl{
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};
    this.listeners={};this.hidden=false;this.disabled=false;this.value='';
    this._text='';this.className='';this.parentNode=null;}
  set textContent(v){this._text=String(v);if(v==='')this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='hidden')this.hidden=true;
    if(k==='id')this.id=v;}
  getAttribute(k){return this.attrs[k];}
  addEventListener(n,fn){(this.listeners[n]??=[]).push(fn);}
  click(){for(const fn of this.listeners.click??[])fn();}
  append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n);}}
  focus(){this.focused=true;}
  find(pred){if(pred(this))return this;
    for(const c of this.children){const hit=c.find(pred);if(hit)return hit;}return null;}
  findAll(pred,out=[]){if(pred(this))out.push(this);
    for(const c of this.children)c.findAll(pred,out);return out;}
}
function fakeDocument(){
  const main=new FakeEl('main'),home=new FakeEl('section');home.id='home';
  const quiz=new FakeEl('section');quiz.id='quiz';quiz.hidden=true;
  const results=new FakeEl('section');results.id='results';results.hidden=true;
  const actions=new FakeEl('div'),practice=new FakeEl('button');practice.id='practice';
  actions.append(practice);home.append(actions);main.append(home,quiz,results);
  return {main,home,createElement:t=>new FakeEl(t),
    getElementById:id=>main.find(e=>e.id===id)};
}
test('DOM harness (labelled, not browser): open, start, check, pause, resume, exit',()=>{
  const document=fakeDocument(),storage=memStorage();
  // Pre-existing learner data must be untouched.
  storage.setItem('pocket-laoshi-sg-v2-preview-history','{"keep":true}');
  const qa=mountQA({document,storage,pathname:'/sg/preview/',speech:null});
  assert.ok(qa);assert.ok(qa.entry.textContent.includes('PL-APP-002'));
  qa.open();
  assert.equal(document.home.hidden,true);assert.equal(qa.section.hidden,false);
  const startBtn=qa.section.find(e=>e.textContent==='Start QA practice');
  qa.section.find(e=>e.id==='qa002-seed').value='harness-seed';
  startBtn.click();
  assert.ok(qa.session);assert.equal(qa.session.entries.length,14);
  const first=qa.session.entries[0];
  qa.section.find(e=>e.id==='qa002-answer').value=first.privateItem.answer;
  qa.section.find(e=>e.textContent==='Check answer').click();
  assert.ok(qa.section.find(e=>e.id==='qa002-feedback').textContent.includes('Correct.'));
  qa.section.find(e=>e.textContent==='Pause & save').click();
  assert.deepEqual([...storage.map.keys()].sort(),
    ['pocket-laoshi-qa-pl-app-002-sg-v1@/sg/preview/',
     'pocket-laoshi-sg-v2-preview-history']);
  assert.equal(storage.getItem('pocket-laoshi-sg-v2-preview-history'),'{"keep":true}');
  const resumeBtn=qa.section.find(e=>e.textContent==='Resume saved QA practice');
  assert.equal(resumeBtn.hidden,false);
  resumeBtn.click();
  assert.equal(qa.session.seed,'harness-seed');
  assert.equal(qa.session.outcomes()[0],'correct');
  qa.close();
  assert.equal(document.home.hidden,false);assert.equal(qa.section.hidden,true);
});
