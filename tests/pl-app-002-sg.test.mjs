// PL-APP-002 SG integration tests. The DOM harness below is a labelled
// fake-DOM harness, NOT browser/device/screen-reader evidence (browser
// verification pending); responsive widths are asserted via CSS text only.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSession,selectItems,serialize,restore,
  saveSession,resetSession,qaStorageKey,listFamilies,descriptor,mark,
  ADAPTER_CONTRACT,SOURCE_CORE_COMMIT,QA_INK_PACK} from '../sg/preview/pl-app-002-adapter.mjs';
import {mountQA,qaInkKey,listQaInk,deleteQaInk} from '../sg/preview/pl-app-002.mjs';
import {padKey} from '../shared/working-pad.mjs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function memStorage(){
  const m=new Map(),fail={get:false,set:false,remove:false};
  return {map:m,fail,
    get length(){return m.size;},
    key:i=>[...m.keys()][i]??null,
    getItem:k=>{if(fail.get)throw new Error('storage unavailable');
      return m.has(k)?m.get(k):null;},
    setItem:(k,v)=>{if(fail.set)throw new Error('storage unavailable');
      m.set(k,String(v));},
    removeItem:k=>{if(fail.remove)throw new Error('storage unavailable');
      m.delete(k);}};
}
const inkRaw=JSON.stringify({schema:1,grid:false,strokes:[[[0.1,0.1],[0.2,0.2]]]});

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
  assert.throws(()=>mark({answer:'5'},'single-select','a'),/unknown format/);
});

test('seeded rotation: replay stable, seed varies, subtopics rotate, no repeats',()=>{
  const a=selectItems({seed:'alpha',count:14}).map(i=>i.publicItem.itemId);
  const b=selectItems({seed:'alpha',count:14}).map(i=>i.publicItem.itemId);
  const c=selectItems({seed:'beta',count:14}).map(i=>i.publicItem.itemId);
  assert.deepEqual(a,b);assert.notDeepEqual(a,c);
  assert.equal(new Set(a).size,14);
  const subs=selectItems({seed:'alpha',count:14}).map(i=>i.subtopic);
  assert.equal(new Set(subs.slice(0,7)).size,7);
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

test('revision resume exact: reviewer repro, revised-correct, all-correct end',()=>{
  // invalid first 2, revise, check 1 correct, next to 2, pause, resume = Q2
  // with the exact stable queue (Q1 must not drop out when it becomes correct).
  const s=createSession({seed:'repro',count:7});
  const [q1,q2]=s.entries;
  s.attempt(q1.publicItem.itemId,'x');s.setPosition(1);
  s.attempt(q2.publicItem.itemId,'x');
  assert.deepEqual(s.startRevision(),[q1.publicItem.itemId,q2.publicItem.itemId]);
  s.attempt(q1.publicItem.itemId,q1.privateItem.answer);
  assert.deepEqual(s.currentQueue(),[q1.publicItem.itemId,q2.publicItem.itemId]);
  s.setPosition(1);
  const resumed=restore(serialize(s));
  assert.equal(resumed.view,'revision');
  assert.deepEqual(resumed.currentQueue(),[q1.publicItem.itemId,q2.publicItem.itemId]);
  assert.equal(resumed.currentIndex(),1);
  assert.equal(resumed.currentQueue()[resumed.currentIndex()],q2.publicItem.itemId);
  assert.deepEqual(resumed.outcomes().slice(0,2),['correct','invalid']);
  // Re-entering an unfinished revision keeps queue and position.
  assert.deepEqual(resumed.startRevision(),[q1.publicItem.itemId,q2.publicItem.itemId]);
  assert.equal(resumed.currentIndex(),1);
  // All-correct end: finish revision, resume lands at end, nothing to revise.
  resumed.attempt(q2.publicItem.itemId,q2.privateItem.answer);
  resumed.setPosition(2);
  const ended=restore(serialize(resumed));
  assert.equal(ended.atEnd(),true);
  assert.deepEqual(ended.revisionQueue(),[]);
  assert.equal(ended.startRevision(),null);
  assert.deepEqual(ended.currentQueue(),[q1.publicItem.itemId,q2.publicItem.itemId]);
});

test('revision tamper validation and legacy snapshot handling',()=>{
  const s=createSession({seed:'tamper',count:7});
  s.attempt(s.entries[0].publicItem.itemId,'x');
  s.attempt(s.entries[1].publicItem.itemId,'x');
  s.startRevision();s.setPosition(1);
  const good=JSON.parse(serialize(s));
  const tamper=fn=>{const o=structuredClone(good);fn(o);
    assert.throws(()=>restore(JSON.stringify(o)),/malformed|recompute|mismatch|invalid/);};
  tamper(o=>{o.revision.queue.reverse();});
  tamper(o=>{o.revision.queue.pop();});
  tamper(o=>{o.revision.queue.push(o.entries[2].itemId);});
  tamper(o=>{o.revision.index=3;});
  tamper(o=>{o.revision.index=-1;});
  tamper(o=>{o.revision.baseAttemptCounts[0]=0;});
  tamper(o=>{o.revision.baseAttemptCounts[2]=1;});
  tamper(o=>{o.view='all';});
  tamper(o=>{o.extra=true;});
  tamper(o=>{o.hintItemId='nope';});
  tamper(o=>{o.revealedItemId=o.entries[3].itemId;});
  tamper(o=>{o.entries[0].attempts[0].result='correct';});
  // Legacy all-view snapshot resumes; legacy revision position is rejected
  // rather than guessed.
  const legacy=structuredClone(good);
  delete legacy.revision;delete legacy.hintItemId;delete legacy.revealedItemId;
  legacy.view='revision';
  assert.throws(()=>restore(JSON.stringify(legacy)),/malformed/);
  legacy.view='all';
  assert.equal(restore(JSON.stringify(legacy)).view,'all');
});

test('pause/resume/reset: exact replay, tamper rejected, CAS conflict safe',()=>{
  const storage=memStorage(),key=qaStorageKey('/sg/preview/');
  const s=createSession({seed:'gamma',count:14});
  s.attempt(s.entries[0].publicItem.itemId,s.entries[0].privateItem.answer);
  s.setPosition(3);s.setDraft(s.entries[3].publicItem.itemId,'12','draft working');
  const saved=saveSession(storage,key,s,null);
  assert.equal(saved.ok,true);
  const resumed=restore(storage.getItem(key));
  assert.deepEqual(resumed.entries.map(e=>e.publicItem.itemId),
    s.entries.map(e=>e.publicItem.itemId));
  assert.equal(resumed.index,3);
  assert.equal(resumed.drafts[s.entries[3].publicItem.itemId].answer,'12');
  assert.equal(resumed.outcomes()[0],'correct');
  assert.equal(saveSession(storage,key,s,null).conflict,true);
  assert.equal(resetSession(storage,key,null).conflict,true);
  assert.equal(storage.getItem(key),saved.snapshot);
  const tampered=JSON.parse(saved.snapshot);
  tampered.entries[0].attempts[0].result='incorrect';
  assert.throws(()=>restore(JSON.stringify(tampered)),/recompute/);
  assert.equal(resetSession(storage,key,saved.snapshot).ok,true);
  assert.equal(storage.getItem(key),null);
});

test('storage failure/conflict reported, never false success or silent loss',()=>{
  const storage=memStorage(),key=qaStorageKey('/sg/preview/');
  const s=createSession({seed:'fail',count:7});
  storage.fail.set=true;
  assert.deepEqual(saveSession(storage,key,s,null),
    {ok:false,conflict:false,error:'storage-unavailable'});
  assert.equal(storage.getItem(key),null);
  storage.fail.set=false;
  const saved=saveSession(storage,key,s,null);assert.equal(saved.ok,true);
  storage.fail.remove=true;
  assert.equal(resetSession(storage,key,saved.snapshot).ok,false);
  assert.equal(storage.getItem(key),saved.snapshot);
  storage.fail.remove=false;storage.fail.get=true;
  assert.equal(saveSession(storage,key,s,saved.snapshot).ok,false);
  assert.equal(resetSession(storage,key,saved.snapshot).ok,false);
  storage.fail.get=false;
  assert.equal(storage.getItem(key),saved.snapshot);
});

test('storage isolation: QA code references no learner-data keys',()=>{
  const src=read('../sg/preview/pl-app-002-adapter.mjs')+read('../sg/preview/pl-app-002.mjs');
  for(const forbidden of ['HISTORY_KEY','SESSION_KEY','practiceKey','revisionKey',
    'pocket-laoshi-sg-v2-preview','pocket-laoshi-practice','pocket-laoshi-adaptive',
    'sg-p6-maths','mission-v1','achievement-points','sg-session',
    'practice-recovery','points.mjs','mission.mjs','progress-migration'])
    assert.ok(!src.includes(forbidden),forbidden);
  assert.ok(src.includes('pocket-laoshi-qa-pl-app-002-sg-v1'));
  assert.ok(src.includes(QA_INK_PACK));
  // QA ink namespace is path-scoped and disjoint from the learner pack scope.
  const qa=qaInkKey('/sg/preview/','sess','item');
  const learner=padKey('/sg/preview/','sg-p6-maths','practice','item',1);
  assert.notEqual(qa,learner);
  assert.ok(qa.includes(QA_INK_PACK));
  assert.notEqual(qaInkKey('/other/','sess','item'),qa);
});

test('preview bundle: no diagnostic data/execution, precache, CSS, surfaces',()=>{
  const html=read('../sg/preview/index.html');
  assert.ok(html.includes('<script type="module" src="pl-app-002.mjs"></script>'));
  for(const id of ['id="home"','id="quiz"','id="results"','id="mission-start"',
    'id="working-pad"','id="voice-panel"','data-tab="learn"'])
    assert.ok(html.includes(id),id);
  for(const css of ['#qa002-working-pad .pad-tools .pad-icon',
      '#qa002-working-pad .pad-expanded','#qa002-voice-panel button',
      '#qa002-confirm{','#pl-app-002 button,#pl-app-003 button{min-height:44px}'])
    assert.ok(html.includes(css),css);
  const sw=read('../sg/preview/sw.js');
  assert.ok(sw.includes("CACHE=PREFIX+'r49'"));
  for(const asset of ['./pl-app-002.mjs','./pl-app-002-adapter.mjs',
      './pl-app-002-fixtures.mjs','../../shared/working-pad-ui.mjs',
      '../../shared/working-pad.mjs','../../shared/voice.mjs','./preview.mjs'])
    assert.ok(sw.includes("'"+asset+"'"),asset);
  for(const p of ['../sg/preview/pl-app-002.mjs','../sg/preview/pl-app-002-adapter.mjs',
      '../sg/preview/pl-app-002-fixtures.mjs','../sg/preview/sw.js']){
    const src=read(p);
    for(const forbidden of ['sg-p6-na2-mcq-r8','createDiagnostic','single-select',
      'r8-local','r8-fixtures'])
      assert.ok(!src.includes(forbidden),p+' contains '+forbidden);
  }
  assert.ok(read('../_config.yml').includes('- qa/pl-app-002'));
});

// --- labelled fake-DOM harness (not a browser) ---
class FakeEl{
  constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];
    this.attrs={};this.listeners={};this.hidden=false;this.disabled=false;
    this.value='';this._text='';this.className='';this.parentNode=null;
    this.dataset={};this.style={};
    this.classList={add:()=>{},toggle:()=>{},contains:()=>false};}
  get parentElement(){return this.parentNode;}
  set textContent(v){this._text=String(v);if(v==='')this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='hidden')this.hidden=true;
    if(k==='id')this.id=v;}
  getAttribute(k){return this.attrs[k];}
  removeAttribute(k){delete this.attrs[k];if(k==='hidden')this.hidden=false;}
  addEventListener(n,fn){(this.listeners[n]??=[]).push(fn);}
  dispatch(n,event={}){for(const fn of this.listeners[n]??[])fn({target:this,...event});}
  click(){this.dispatch('click');}
  append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n);}}
  focus(){this.focused=true;if(this.ownerDocument)this.ownerDocument.activeElement=this;}
  find(pred){if(pred(this))return this;
    for(const c of this.children){const hit=c.find(pred);if(hit)return hit;}return null;}
  findAll(pred,out=[]){if(pred(this))out.push(this);
    for(const c of this.children)c.findAll(pred,out);return out;}
}
function fakeDocument(){
  const doc={listeners:{},hidden:false,activeElement:null,
    createElement:t=>new FakeEl(t,doc),
    addEventListener(n,fn){(doc.listeners[n]??=[]).push(fn);},
    dispatch(n,event={}){for(const fn of doc.listeners[n]??[])fn(event);}};
  const main=new FakeEl('main',doc);
  const mk=(tag,id,hidden=false)=>{const e=new FakeEl(tag,doc);e.id=id;e.hidden=hidden;return e;};
  doc.home=mk('section','home');doc.quiz=mk('section','quiz',true);
  doc.results=mk('section','results',true);doc.notice=mk('p','notice');
  doc.retry=mk('button','retry-load',true);doc.install=mk('button','install-app',true);
  doc.offlineWarning=mk('p','offline-warning',true);
  const actions=new FakeEl('div',doc),practice=mk('button','practice');
  const legacyAnswer=mk('input','answer');legacyAnswer.value='legacy-draft';
  doc.legacyAnswer=legacyAnswer;doc.quiz.append(legacyAnswer);
  actions.append(practice);doc.home.append(actions);
  main.append(doc.notice,doc.retry,doc.install,doc.offlineWarning,
    doc.home,doc.quiz,doc.results);
  doc.main=main;
  doc.getElementById=id=>main.find(e=>e.id===id);
  return doc;
}
function fakeEvents(){
  const listeners={};
  return {listeners,
    addEventListener(n,fn){(listeners[n]??=[]).push(fn);},
    dispatch(n,event={}){for(const fn of listeners[n]??[])fn(event);}};
}
function mount(document,storage,extra={}){
  const padState={binds:[],pendingCount:0,host:null};
  const events=fakeEvents();
  const observers=[];
  class FakeObserver{
    constructor(cb){this.cb=cb;this.observed=[];observers.push(this);}
    observe(el){this.observed.push(el);}
    trigger(){this.cb();}
  }
  const spoken=[];let cancels=0;
  const synth={getVoices:()=>[{lang:'en-SG',localService:true,default:true}],
    speak:u=>spoken.push(u),cancel:()=>{cancels++;},
    addEventListener:()=>{}};
  class Utterance{constructor(text){this.text=text;}}
  const timers=[];
  const qa=mountQA({document,storage,pathname:'/sg/preview/',synth,Utterance,
    events,observerFactory:FakeObserver,
    schedule:(fn,ms)=>{timers.push(fn);return timers.length;},
    cancelSchedule:()=>{},
    mountPad:(host,opts)=>{padState.host=host;padState.opts=opts;
      return {bind:k=>{padState.binds.push(k);host.hidden=!k;},
        refresh:()=>{},cancel:()=>{},
        get pendingCount(){return padState.pendingCount;},
        get currentKey(){return padState.binds.at(-1)??null;}};},
    ...extra});
  return {qa,padState,events,observers,spoken,timers,
    cancels:()=>cancels,runTimers:()=>{for(const fn of timers.splice(0))fn();}};
}
const byText=(root,text)=>root.find(e=>e.textContent===text);
const byId=(root,id)=>root.find(e=>e.id===id);
function startQA(h,seed='harness-seed'){
  h.qa.open();
  byId(h.qa.section,'qa002-seed').value=seed;
  byId(h.qa.section,'qa002-count').value='7';
  byText(h.qa.section,'Start QA practice').click();
  assert.ok(h.qa.session,'session started');
  return h.qa.session;
}

test('DOM harness: open, start, check, pause, resume, exit; learner data untouched',()=>{
  const document=fakeDocument(),storage=memStorage();
  storage.setItem('pocket-laoshi-sg-v2-preview-history','{"keep":true}');
  const h=mount(document,storage);
  assert.ok(h.qa);assert.ok(h.qa.entry.textContent.includes('PL-APP-002'));
  const session=startQA(h);
  assert.equal(document.home.hidden,true);assert.equal(h.qa.section.hidden,false);
  assert.equal(session.entries.length,7);
  const first=session.entries[0];
  byId(h.qa.section,'qa002-answer').value=first.privateItem.answer;
  byText(h.qa.section,'Check answer').click();
  assert.ok(byId(h.qa.section,'qa002-feedback').textContent.includes('Correct.'));
  assert.ok(byId(h.qa.section,'qa002-feedback').textContent.includes('not auto-marked'));
  byText(h.qa.section,'Pause & save').click();
  assert.deepEqual([...storage.map.keys()].sort(),
    ['pocket-laoshi-qa-pl-app-002-sg-v1@/sg/preview/',
     'pocket-laoshi-sg-v2-preview-history']);
  assert.equal(storage.getItem('pocket-laoshi-sg-v2-preview-history'),'{"keep":true}');
  const resumeBtn=byText(h.qa.section,'Resume saved QA practice');
  assert.equal(resumeBtn.hidden,false);
  resumeBtn.click();
  assert.equal(h.qa.session.seed,'harness-seed');
  assert.equal(h.qa.session.outcomes()[0],'correct');
  // Feedback restored exactly on resume.
  assert.ok(byId(h.qa.section,'qa002-feedback').textContent.includes('Correct.'));
  h.qa.close();
  assert.equal(document.home.hidden,false);assert.equal(h.qa.section.hidden,true);
  assert.equal(h.qa.entry.focused,true);
});

test('DOM harness reviewer repro: invalid x2, revise, correct 1, next, pause, resume Q2',()=>{
  const document=fakeDocument(),storage=memStorage();
  const h=mount(document,storage);
  const session=startQA(h,'repro-dom');
  const [q1,q2]=session.entries;
  const answer=()=>byId(h.qa.section,'qa002-answer');
  answer().value='x';byText(h.qa.section,'Check answer').click();
  byText(h.qa.section,'Next question').click();
  answer().value='x';byText(h.qa.section,'Check answer').click();
  byText(h.qa.section,'Revise mistakes').click();
  assert.equal(byId(h.qa.section,'qa002-question').textContent,q1.publicItem.stem);
  answer().value=q1.privateItem.answer;
  byText(h.qa.section,'Check answer').click();
  byText(h.qa.section,'Next question').click();
  assert.equal(byId(h.qa.section,'qa002-question').textContent,q2.publicItem.stem);
  byText(h.qa.section,'Pause & save').click();
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('question 2 of 2'));
  byText(h.qa.section,'Resume saved QA practice').click();
  assert.equal(byId(h.qa.section,'qa002-question').textContent,q2.publicItem.stem);
  assert.ok(h.qa.section.find(e=>e.textContent.startsWith('Question 2 of 2')));
  assert.deepEqual(h.qa.session.currentQueue(),
    [q1.publicItem.itemId,q2.publicItem.itemId]);
  // All-correct end resumes to results with revise hidden.
  answer().value=q2.privateItem.answer;
  byText(h.qa.section,'Check answer').click();
  byText(h.qa.section,'View results').click();
  assert.equal(h.qa.view,'results');
  byText(h.qa.section,'Back to setup').click();
  byText(h.qa.section,'Resume saved QA practice').click();
  assert.equal(h.qa.view,'results');
  const reviseBtns=h.qa.section.findAll(e=>e.textContent==='Revise mistakes');
  assert.ok(reviseBtns.every(b=>b.hidden||h.qa.session.revisionQueue().length===0));
});

test('DOM harness: replace/reset explicit confirm/cancel and cross-tab CAS',()=>{
  const document=fakeDocument(),storage=memStorage();
  const h=mount(document,storage);
  const first=startQA(h,'first');
  const firstId=first.sessionId;
  storage.setItem(qaInkKey('/sg/preview/',firstId,first.entries[0].publicItem.itemId),inkRaw);
  const learnerInk=padKey('/sg/preview/','sg-p6-maths','practice','x',1);
  storage.setItem(learnerInk,inkRaw);
  byText(h.qa.section,'Pause & save').click();
  const savedBefore=storage.getItem(qaStorageKey('/sg/preview/'));
  // Cancel replace: nothing changes.
  byText(h.qa.section,'Start QA practice').click();
  assert.equal(byId(h.qa.section,'qa002-confirm').hidden,false);
  byText(h.qa.section,'Cancel').click();
  assert.equal(storage.getItem(qaStorageKey('/sg/preview/')),savedBefore);
  assert.equal(h.qa.session.sessionId,firstId);
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('Cancelled'));
  // Cross-tab change after confirm shown: confirm must not overwrite it.
  byText(h.qa.section,'Start QA practice').click();
  const other=createSession({seed:'other-tab',count:7});
  const otherText=serialize(other);
  storage.setItem(qaStorageKey('/sg/preview/'),otherText);
  byText(h.qa.section,'Replace and start').click();
  assert.equal(storage.getItem(qaStorageKey('/sg/preview/')),otherText);
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('another tab'));
  assert.equal(h.qa.view,'setup');
  // Resume the other-tab copy, pause, then reset with cancel then confirm.
  byText(h.qa.section,'Resume saved QA practice').click();
  assert.equal(h.qa.session.sessionId,other.sessionId);
  storage.setItem(qaInkKey('/sg/preview/',other.sessionId,
    other.entries[0].publicItem.itemId),inkRaw);
  byText(h.qa.section,'Pause & save').click();
  byText(h.qa.section,'Reset saved QA practice').click();
  byText(h.qa.section,'Cancel').click();
  assert.ok(storage.getItem(qaStorageKey('/sg/preview/')));
  byText(h.qa.section,'Reset saved QA practice').click();
  byText(h.qa.section,'Confirm reset').click();
  assert.equal(storage.getItem(qaStorageKey('/sg/preview/')),null);
  assert.equal(listQaInk(storage,'/sg/preview/')
    .filter(r=>r.context===other.sessionId).length,0);
  assert.equal(storage.getItem(learnerInk),inkRaw);
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('reset'));
});

test('DOM harness: storage failure keeps QA open, no false success',()=>{
  const document=fakeDocument(),storage=memStorage();
  const h=mount(document,storage);
  h.qa.open();
  storage.fail.set=true;
  byText(h.qa.section,'Start QA practice').click();
  assert.equal(h.qa.session,null);
  assert.equal(h.qa.view,'setup');
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('not started'));
  storage.fail.set=false;
  byId(h.qa.section,'qa002-count').value='7';
  byText(h.qa.section,'Start QA practice').click();
  assert.ok(h.qa.session);
  storage.fail.set=true;
  byText(h.qa.section,'Pause & save').click();
  assert.equal(h.qa.view,'quiz');
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('stays open'));
  h.qa.close(); // exit also blocked while unsaved
  assert.equal(h.qa.section.hidden,false);
  storage.fail.set=false;
  byText(h.qa.section,'Pause & save').click();
  assert.equal(h.qa.view,'setup');
  storage.fail.remove=true;
  byText(h.qa.section,'Reset saved QA practice').click();
  byText(h.qa.section,'Confirm reset').click();
  assert.ok(storage.getItem(qaStorageKey('/sg/preview/')));
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('Nothing was changed'));
});

test('DOM harness: shared pad QA ink namespace, cleanup, voice hooks, no auto marks',()=>{
  const document=fakeDocument(),storage=memStorage();
  const h=mount(document,storage);
  const session=startQA(h,'pad-voice');
  const first=session.entries[0];
  const expectedKey=qaInkKey('/sg/preview/',session.sessionId,first.publicItem.itemId);
  assert.equal(h.padState.binds.at(-1),expectedKey);
  assert.equal(h.padState.opts.allowEdit(),true);
  // Voice: question speaks; hint gated until shown; solution gated until marked.
  byText(h.qa.section,'▶ Listen').click();
  assert.equal(h.spoken.at(-1).text,first.publicItem.stem);
  const hintVoice=byText(h.qa.section,'Read hint');
  assert.equal(hintVoice.disabled,true);
  hintVoice.click();
  assert.equal(h.spoken.length,1);
  byText(h.qa.section,'Show hint').click();
  assert.equal(hintVoice.disabled,false);
  hintVoice.click();
  assert.equal(h.spoken.at(-1).text,first.privateItem.hint);
  const solutionVoice=byText(h.qa.section,'Read solution');
  assert.equal(solutionVoice.disabled,true);
  // Ink present -> manual-review working status, never auto-marked.
  storage.setItem(expectedKey,inkRaw);
  byId(h.qa.section,'qa002-answer').value=first.privateItem.answer;
  byText(h.qa.section,'Check answer').click();
  assert.equal(session.entries[0].attempts.at(-1).workingStatus,'manual-review');
  assert.equal(solutionVoice.disabled,false);
  solutionVoice.click();
  assert.ok(h.spoken.at(-1).text.includes('Correct.'));
  const cancelsBefore=h.cancels();
  byText(h.qa.section,'Stop').click();
  assert.ok(h.cancels()>cancelsBefore);
  // Cleanup: cancel preserves, confirm deletes QA ink only (path-scoped).
  const learnerInk=padKey('/sg/preview/','sg-p6-maths','practice','x',1);
  const otherPathInk=qaInkKey('/other/',session.sessionId,first.publicItem.itemId);
  storage.setItem(learnerInk,inkRaw);storage.setItem(otherPathInk,inkRaw);
  byText(h.qa.section,'Pause & save').click();
  byText(h.qa.section,'Delete saved QA drawings').click();
  byText(h.qa.section,'Cancel').click();
  assert.equal(storage.getItem(expectedKey),inkRaw);
  byText(h.qa.section,'Delete saved QA drawings').click();
  byText(h.qa.section,'Delete QA drawings').click();
  assert.equal(storage.getItem(expectedKey),null);
  assert.equal(storage.getItem(learnerInk),inkRaw);
  assert.equal(storage.getItem(otherPathInk),inkRaw);
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('Deleted 1'));
  // Pending unsaved ink blocks cleanup with accurate status.
  storage.setItem(expectedKey,inkRaw);h.padState.pendingCount=1;
  byText(h.qa.section,'Delete saved QA drawings').click();
  assert.equal(storage.getItem(expectedKey),inkRaw);
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('not saved yet'));
});

test('DOM harness: draft/hint/feedback exact across pause/resume',()=>{
  const document=fakeDocument(),storage=memStorage();
  const h=mount(document,storage);
  const session=startQA(h,'drafts');
  const first=session.entries[0];
  byText(h.qa.section,'Show hint').click();
  byText(h.qa.section,'Pause & save').click();
  byText(h.qa.section,'Resume saved QA practice').click();
  assert.ok(byId(h.qa.section,'qa002-feedback').textContent
    .includes('Hint: '+first.privateItem.hint));
  assert.equal(byText(h.qa.section,'Read hint').disabled,false);
  const answer=byId(h.qa.section,'qa002-answer');
  answer.value='12';answer.dispatch('input');
  byId(h.qa.section,'qa002-working').value='my working';
  byId(h.qa.section,'qa002-working').dispatch('input');
  h.runTimers();
  byText(h.qa.section,'Pause & save').click();
  byText(h.qa.section,'Resume saved QA practice').click();
  assert.equal(byId(h.qa.section,'qa002-answer').value,'12');
  assert.equal(byId(h.qa.section,'qa002-working').value,'my working');
});

test('DOM harness: screen ownership vs legacy boot/recovery/storage/focus',()=>{
  const document=fakeDocument(),storage=memStorage();
  const h=mount(document,storage);
  // Idempotent mount: no duplicate section/entry.
  const again=mount(document,storage);
  assert.equal(again.qa,h.qa);
  assert.equal(document.main.findAll(e=>e.id==='pl-app-002').length,1);
  assert.equal(document.main.findAll(e=>e.id==='qa002-entry').length,1);
  h.qa.open();
  assert.equal(document.home.hidden,true);
  assert.equal(document.notice.hidden,true);
  // Legacy async boot/recovery unhides quiz + notice while QA owns screen.
  document.quiz.hidden=false;document.notice.hidden=false;
  document.quiz.focus();
  for(const o of h.observers)o.trigger();
  assert.equal(document.quiz.hidden,true);
  assert.equal(document.notice.hidden,true);
  assert.equal(h.qa.section.hidden,false);
  // Legacy focus steal is pulled back into QA.
  document.dispatch('focusin',{target:document.quiz});
  assert.notEqual(document.activeElement,document.quiz);
  // Legacy storage-event dashboard unhides home; QA stays sole screen.
  document.home.hidden=false;
  for(const o of h.observers)o.trigger();
  assert.equal(document.home.hidden,true);
  // Exit restores the exact latest legacy screen, drafts untouched.
  h.qa.close();
  assert.equal(document.home.hidden,false);
  assert.equal(document.quiz.hidden,true);
  assert.equal(document.legacyAnswer.value,'legacy-draft');
  assert.equal(h.qa.entry.focused,true);
  // QA storage event: external change blocks overwrite, status accurate.
  const session=startQA(h,'owner');
  byText(h.qa.section,'Pause & save').click();
  byText(h.qa.section,'Resume saved QA practice').click();
  const otherText=serialize(createSession({seed:'elsewhere',count:7}));
  storage.setItem(qaStorageKey('/sg/preview/'),otherText);
  h.events.dispatch('storage',{key:qaStorageKey('/sg/preview/'),newValue:otherText});
  assert.ok(byId(h.qa.section,'qa002-status').textContent.includes('another tab'));
  byText(h.qa.section,'Pause & save').click();
  assert.equal(h.qa.view,'quiz');
  assert.equal(storage.getItem(qaStorageKey('/sg/preview/')),otherText);
  assert.ok(session);
});
