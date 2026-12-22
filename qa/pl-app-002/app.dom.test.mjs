// Deterministic DOM harness for th/preview/pl-app-002.mjs — labelled harness,
// NOT browser/device/screen-reader/offline evidence (no browser available).
// Parses the real th/preview/index.html ids, drives the real glue module with
// a mock localStorage, and asserts learner keys are never touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {POOL} from '../../th/preview/pl-app-002-pool.mjs';
import {createSession,poolItems,qaInkKey,qaStorageKey,serializeSession}
  from '../../th/preview/pl-app-002-core.mjs';

const html=fs.readFileSync(new URL('../../th/preview/index.html',import.meta.url),'utf8');
const items=poolItems(POOL);
const KEY=qaStorageKey('/th/preview/');

class El{
  constructor(tag,id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];
    this.hidden=false;this.disabled=false;this.value='';this.className='';
    this.attrs={};this._text='';this.onclick=null;this.listeners={};
    this.style={};this.dataset={};this.parentElement=null;
    this.classList={_s:new Set(),toggle:(c,f)=>{f?this.classList._s.add(c):this.classList._s.delete(c);},
      contains:c=>this.classList._s.has(c),add:c=>this.classList._s.add(c),remove:c=>this.classList._s.delete(c)};}
  get textContent(){return this._text+this.children.map(c=>c.textContent??'').join('');}
  set textContent(v){this._text=String(v);this.children=[];}
  append(...kids){for(const k of kids){if(k&&typeof k==='object')k.parentElement=this;this.children.push(k);}}
  replaceChildren(...kids){this.children=[];this._text='';this.append(...kids);}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
  dispatch(k,e={}){for(const f of this.listeners[k]??[])f({target:this,preventDefault(){},...e});}
  focus(){globalThis.document.activeElement=this;}
  click(){if(this.onclick)this.onclick();}
  querySelector(sel){
    const m=sel.match(/option\[value="([^"]+)"\]/);
    if(m)return this.children.find(c=>c.value===m[1])??null;
    return null;}
  getContext(){return null;}
}
function buildDom(){
  const byId=new Map(),root=new El('div','__root');
  const doc={byId,activeElement:null,documentElement:{lang:'th'},head:new El('head'),
    getElementById:id=>byId.get(id)??null,
    createElement:tag=>{const el=new El(tag);el.ownerDocument=doc;return el;},
    createTextNode:text=>({textContent:String(text)}),
    createDocumentFragment:()=>{const el=new El('#fragment');el.ownerDocument=doc;return el;},
    addEventListener(){}};
  for(const m of html.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)){
    const id=m[2].match(/\bid="([^"]+)"/)?.[1];
    if(!id||byId.has(id))continue;
    const el=new El(m[1],id);el.ownerDocument=doc;el.parentElement=root;
    if(/\bhidden\b/.test(m[2]))el.hidden=true;
    const val=m[2].match(/\bvalue="([^"]*)"/)?.[1];
    if(val!==undefined)el.value=val;
    byId.set(id,el);
  }
  // Selects + options the glue reads.
  const lang=byId.get('language');lang.value='th';
  const sel=byId.get('qa002-selection');
  for(const v of ['mixed','th-p3-money','th-p3-time-core']){
    const o=new El('option');o.value=v;o.ownerDocument=doc;sel.append(o);}
  sel.value='mixed';
  byId.get('qa002-count').value='10';
  byId.get('qa002-seed').value='qa-th-1';
  byId.get('home').hidden=false;
  return doc;
}
function makeStorage(seed={}){
  const map=new Map(Object.entries(seed));
  return {map,
    get length(){return map.size;},
    key:i=>[...map.keys()][i]??null,
    getItem:k=>map.has(k)?map.get(k):null,
    setItem:(k,v)=>map.set(k,String(v)),
    removeItem:k=>map.delete(k)};
}
let seq=0;
async function load(storage,pathname='/th/preview/'){
  globalThis.document=buildDom();
  globalThis.localStorage=storage;
  globalThis.location={pathname};
  const listeners={},observers=[];
  globalThis.window={addEventListener:(k,f)=>{(listeners[k]??=[]).push(f);},
    matchMedia:()=>({matches:false})};
  // Labelled fake MutationObserver: tests trigger it explicitly, as a
  // browser would asynchronously. Not browser evidence.
  globalThis.MutationObserver=class{
    constructor(cb){this.cb=cb;observers.push(this);}
    observe(){} disconnect(){}
  };
  await import(new URL('../../th/preview/pl-app-002.mjs',import.meta.url).href+'?case='+(++seq));
  const $=id=>globalThis.document.getElementById(id);
  $.fireWindow=(k,e={})=>{for(const f of listeners[k]??[])f(e);};
  $.triggerObservers=()=>{for(const o of observers)o.cb([]);};
  return $;
}
const LEARNER={'pocket-laoshi-th-v2-draft-progress':'{"learner":1}',
  'pocket-laoshi-th-preview-language':'th'};

test('DOM harness: enter QA from Learn flow, Thai-first, start/check/hint/pause/resume',async()=>{
  const storage=makeStorage(LEARNER);
  const $=await load(storage);
  assert.match($('qa002-entry').textContent,/QA/);
  $('qa002-entry').click();
  assert.equal($('qa002').hidden,false);
  assert.equal($('home').hidden,true);
  assert.match($('qa002-banner').textContent,/QA เท่านั้น/);
  assert.equal($('qa002-resume').hidden,true);
  $('qa002-start').click();
  assert.equal($('qa002-play').hidden,false);
  const saved=JSON.parse(storage.getItem(KEY));
  assert.equal(saved.itemIds.length,10);
  const first=items.get(saved.itemIds[0]);
  assert.equal($('qa002-question').textContent,first.stem);
  // Hint before attempt; solution hidden.
  $('qa002-hint').click();
  assert.equal($('qa002-hinttext').textContent,first.hint);
  // Wrong then correct: deterministic feedback, attempts preserved.
  $('qa002-answer').value='999999';$('qa002-answer').dispatch('input');
  $('qa002-check').click();
  assert.match($('qa002-feedback').textContent,/ยังไม่ถูกต้อง/);
  assert.ok($('qa002-feedback').textContent.includes(first.solution));
  $('qa002-answer').value=first.answer;$('qa002-answer').dispatch('input');
  $('qa002-check').click();
  assert.match($('qa002-feedback').textContent,/ถูกต้อง/);
  // Pause blocks check; resume restores.
  $('qa002-pause').click();
  assert.equal($('qa002-answer').disabled,true);
  assert.match($('qa002-feedback').textContent,/พักอยู่/);
  $('qa002-pause').click();
  assert.equal($('qa002-answer').disabled,false);
  // Learner keys untouched; only QA keys written.
  for(const [k,v] of Object.entries(LEARNER))assert.equal(storage.getItem(k),v);
  for(const k of storage.map.keys())
    assert.ok(k in LEARNER||k.startsWith('pocket-laoshi-qa-pl-app-002-th-'),k);
});

test('DOM harness: reload resume exact position/draft, results + revision, reset clears QA only',async()=>{
  const storage=makeStorage(LEARNER);
  let $=await load(storage);
  $('qa002-entry').click();$('qa002-start').click();
  const saved1=JSON.parse(storage.getItem(KEY));
  // Answer Q1 wrong, move to Q2, draft, then simulate reload.
  $('qa002-answer').value='999999';$('qa002-answer').dispatch('input');
  $('qa002-check').click();$('qa002-next').click();
  $('qa002-answer').value='55';$('qa002-answer').dispatch('input');
  $=await load(storage);
  $('qa002-entry').click();
  assert.equal($('qa002-resume').hidden,false);
  $('qa002-resume').click();
  const saved2=JSON.parse(storage.getItem(KEY));
  assert.equal(saved2.sessionId,saved1.sessionId);
  assert.equal(saved2.index,1);
  assert.equal($('qa002-question').textContent,items.get(saved2.itemIds[1]).stem);
  assert.equal($('qa002-answer').value,'55');
  // Walk to results, revision lists Q1, jump back preserves attempts.
  for(let i=0;i<9;i++)$('qa002-next').click();
  assert.equal($('qa002-results').hidden,false);
  assert.match($('qa002-score').textContent,/ตอบแล้ว: 1/);
  $('qa002-revision').click();
  assert.match($('qa002-review').textContent,/ยังไม่ถูกต้อง/);
  // Back home preserves nav/home; reset via setup after reload.
  $('qa002-back').click();
  assert.equal($('home').hidden,false);
  assert.equal($('qa002').hidden,true);
  $=await load(storage);
  $('qa002-entry').click();
  $('qa002-reset').click();
  assert.equal($('qa002-confirm').hidden,false);
  $('qa002-confirm-yes').click();
  assert.equal(storage.getItem(KEY),null);
  for(const [k,v] of Object.entries(LEARNER))assert.equal(storage.getItem(k),v);
});

test('DOM correction: pause locks prev/next for exact resume; ink scoped, reset current namespace only',async()=>{
  const itemId='th-p3-money@v1:seeded';
  const currentInk=qaInkKey('/th/preview/',itemId);
  const otherInk=qaInkKey('/owner/th/preview/',itemId);
  const siblingInk=qaInkKey('/th/preview2/',itemId);
  const learnerInk='pocket-laoshi-ink-v1@["/th/preview","th-p3-maths","practice","q1","1"]';
  const oldInk='pocket-laoshi-qa-pl-app-002-th-ink@'+itemId;
  const storage=makeStorage({...LEARNER,[currentInk]:'{"ink":1}',
    [otherInk]:'{"ink":2}',[siblingInk]:'{"ink":3}',[learnerInk]:'{"ink":4}',
    [oldInk]:'{"ink":5}'});
  const $=await load(storage);
  $('qa002-entry').click();$('qa002-start').click();
  const first=items.get(JSON.parse(storage.getItem(KEY)).itemIds[0]);
  $('qa002-answer').value='999999';$('qa002-answer').dispatch('input');
  $('qa002-check').click();
  assert.match($('qa002-feedback').textContent,/ยังไม่ถูกต้อง/);
  $('qa002-pause').click();
  // Exact-resume lock: navigation + answering surfaces disabled/guarded.
  for(const id of ['qa002-prev','qa002-next','qa002-check','qa002-hint',
    'qa002-answer','qa002-voice-question','qa002-voice-hint','qa002-voice-solution'])
    assert.equal($(id).disabled,true,id);
  assert.match($('qa002-feedback').textContent,/พักอยู่/);
  $('qa002-next').click();$('qa002-prev').click();
  $('qa002-answer').value='1';$('qa002-answer').dispatch('input');
  let saved=JSON.parse(storage.getItem(KEY));
  assert.equal(saved.index,0);assert.equal(saved.paused,true);
  assert.equal(saved.drafts[first.itemId],'999999');
  $('qa002-pause').click(); // resume: same index/draft/feedback
  assert.equal($('qa002-next').disabled,false);
  assert.equal($('qa002-answer').value,'999999');
  assert.match($('qa002-feedback').textContent,/ยังไม่ถูกต้อง/);
  assert.ok($('qa002-feedback').textContent.includes(first.solution));
  // Reset from setup after reload clears only this preview+version ink.
  const $2=await load(storage);
  $2('qa002-entry').click();$2('qa002-reset').click();
  assert.equal($2('qa002-confirm').hidden,false);
  $2('qa002-confirm-yes').click();
  assert.equal(storage.getItem(KEY),null);
  assert.equal(storage.getItem(currentInk),null);
  assert.equal(storage.getItem(otherInk),'{"ink":2}');
  assert.equal(storage.getItem(siblingInk),'{"ink":3}');
  assert.equal(storage.getItem(learnerInk),'{"ink":4}');
  assert.equal(storage.getItem(oldInk),'{"ink":5}'); // orphaned, not migrated/deleted
  for(const [k,v] of Object.entries(LEARNER))assert.equal(storage.getItem(k),v);
});

test('DOM correction: replace/reset explicit confirm CAS cross-tab + storage failure',async()=>{
  const otherRaw=serializeSession(POOL,
    createSession(POOL,{seed:'other-tab',selection:'mixed',count:10}));
  // Invalid payload: explicit confirm required, cancel leaves it untouched.
  let storage=makeStorage({...LEARNER,[KEY]:'{"foreign":1}'});
  let $=await load(storage);
  $('qa002-entry').click();
  assert.equal($('qa002-resume').hidden,true);
  assert.equal($('qa002-reset').hidden,false);
  $('qa002-start').click();
  assert.equal($('qa002-confirm').hidden,false);
  assert.equal(storage.getItem(KEY),'{"foreign":1}');
  $('qa002-confirm-no').click();
  assert.equal(storage.getItem(KEY),'{"foreign":1}');
  assert.equal(globalThis.document.activeElement,$('qa002-start'));
  $('qa002-start').click();$('qa002-confirm-yes').click();
  assert.equal(JSON.parse(storage.getItem(KEY)).seed,'qa-th-1');
  // Cross-tab change after confirm shown: replace conflicts, old set kept.
  const stemA=$('qa002-question').textContent;
  $('qa002-seed').value='replacement';
  $('qa002-start').click(); // in-session replace confirm
  assert.equal($('qa002-confirm').hidden,false);
  storage.map.set(KEY,otherRaw); // other tab wins the CAS race
  $('qa002-confirm-yes').click();
  assert.equal(storage.getItem(KEY),otherRaw);
  assert.equal($('qa002-question').textContent,stemA);
  assert.equal($('qa002-load-saved').hidden,false);
  assert.match($('qa002-status').textContent,/แท็บอื่น/);
  $('qa002-load-saved').click();
  assert.equal(JSON.parse(storage.getItem(KEY)).seed,'other-tab');
  assert.equal($('qa002-question').textContent,
    items.get(JSON.parse(otherRaw).itemIds[0]).stem);
  // Storage failure on replace: previous set kept, retry succeeds.
  const stemB=$('qa002-question').textContent;
  const realSet=storage.setItem;let fail=true;
  storage.setItem=(k,v)=>{if(fail)throw Error('quota');realSet(k,v);};
  $('qa002-seed').value='retry-seed';
  $('qa002-start').click();$('qa002-confirm-yes').click();
  assert.equal($('qa002-question').textContent,stemB);
  assert.equal(storage.getItem(KEY),otherRaw);
  assert.match($('qa002-status').textContent,/บันทึกข้อมูล QA ไม่ได้/);
  assert.equal($('qa002-load-saved').hidden,true);
  fail=false;
  $('qa002-start').click();$('qa002-confirm-yes').click();
  assert.equal(JSON.parse(storage.getItem(KEY)).seed,'retry-seed');
  storage.setItem=realSet;
  // Reset conflict: cross-tab change after confirm deletes nothing.
  const ink=qaInkKey('/th/preview/','th-p3-money@v1:keep');
  storage.map.set(ink,'{"ink":9}');
  $=await load(storage);
  $('qa002-entry').click();$('qa002-reset').click();
  storage.map.set(KEY,otherRaw);
  $('qa002-confirm-yes').click();
  assert.equal(storage.getItem(KEY),otherRaw);
  assert.equal(storage.getItem(ink),'{"ink":9}');
  assert.equal($('qa002-load-saved').hidden,false);
  // Ink deletion failure: session cleared, Reset remains to retry ink only.
  $=await load(storage);
  $('qa002-entry').click();
  const realRemove=storage.removeItem;let failInk=true;
  storage.removeItem=k=>{if(failInk&&k===ink)throw Error('quota');realRemove(k);};
  $('qa002-reset').click();$('qa002-confirm-yes').click();
  assert.equal(storage.getItem(KEY),null);
  assert.equal(storage.getItem(ink),'{"ink":9}');
  assert.equal($('qa002-reset').hidden,false);
  failInk=false;
  $('qa002-reset').click();$('qa002-confirm-yes').click();
  assert.equal(storage.getItem(ink),null);
  storage.removeItem=realRemove;
});

test('DOM correction: revision resume exact, paused revision, storage-event + screen ownership',async()=>{
  const storage=makeStorage(LEARNER);
  let $=await load(storage);
  $('qa002-entry').click();$('qa002-start').click();
  $('qa002-answer').value='999999';$('qa002-answer').dispatch('input');
  $('qa002-check').click();
  for(let i=0;i<9;i++)$('qa002-next').click();
  $('qa002-revision').click();
  let saved=JSON.parse(storage.getItem(KEY));
  assert.equal(saved.view,'revision');assert.equal(saved.index,9);
  // Reload + resume: exact revision view/index/list, focus on heading.
  $=await load(storage);
  $('qa002-entry').click();$('qa002-resume').click();
  assert.equal($('qa002-results').hidden,false);
  assert.equal($('qa002-play').hidden,true);
  assert.match($('qa002-review').textContent,/ยังไม่ถูกต้อง/);
  assert.equal(globalThis.document.activeElement,$('qa002-results-heading'));
  saved=JSON.parse(storage.getItem(KEY));
  assert.equal(saved.view,'revision');assert.equal(saved.index,9);
  // Paused revision (saved state): jump locked until explicit unpause.
  const pausedRaw=JSON.stringify({...saved,paused:true});
  storage.map.set(KEY,pausedRaw);
  $=await load(storage);
  $('qa002-entry').click();$('qa002-resume').click();
  assert.equal($('qa002-unpause').hidden,false);
  assert.equal($('qa002-revision').disabled,true);
  const jump=$('qa002-review').children[0].children[1];
  assert.equal(jump.disabled,true);
  jump.click();
  assert.equal(JSON.parse(storage.getItem(KEY)).index,9);
  $('qa002-unpause').click();
  assert.equal(JSON.parse(storage.getItem(KEY)).paused,false);
  const jump2=$('qa002-review').children[0].children[1];
  assert.equal(jump2.disabled,false);
  jump2.click();
  saved=JSON.parse(storage.getItem(KEY));
  assert.equal(saved.index,0);assert.equal(saved.view,'question');
  assert.match($('qa002-feedback').textContent,/ยังไม่ถูกต้อง/);
  assert.equal(globalThis.document.activeElement,$('qa002-question'));
  // Storage event in-session: notice only, draft/feedback/pause/screen kept.
  $('qa002-answer').value='55';$('qa002-answer').dispatch('input');
  $('qa002-pause').click();
  const otherRaw=serializeSession(POOL,
    createSession(POOL,{seed:'elsewhere',selection:'mixed',count:10}));
  storage.map.set(KEY,otherRaw);
  $.fireWindow('storage',{key:KEY,newValue:otherRaw});
  assert.equal($('qa002-load-saved').hidden,false);
  assert.match($('qa002-status').textContent,/แท็บอื่น/);
  assert.equal($('qa002-answer').value,'55');
  assert.match($('qa002-feedback').textContent,/พักอยู่/);
  assert.equal($('qa002').hidden,false);assert.equal($('home').hidden,true);
  // Legacy async/language path unhides home + steals focus: QA reclaims
  // ownership without re-rendering (no duplicate play/setup, state kept).
  $('homeheading').parentElement=$('home');
  $('home').hidden=false;$('homeheading').focus();
  $.triggerObservers();
  assert.equal($('home').hidden,true);
  assert.equal($('qa002').hidden,false);
  assert.equal($('qa002-play').hidden,false);
  assert.equal($('qa002-setup').hidden,true);
  assert.equal(globalThis.document.activeElement,$('qa002-heading'));
  assert.equal($('qa002-answer').value,'55');
  // Language change inside QA: chrome follows, draft/pause/screen preserved.
  $('language').value='en';$('language').dispatch('change');
  assert.match($('qa002-banner').textContent,/QA only/);
  assert.match($('qa002-feedback').textContent,/Paused/);
  assert.equal($('qa002-answer').value,'55');
  assert.equal($('home').hidden,true);assert.equal($('qa002').hidden,false);
  $('qa002-pause').click(); // unpause: feedback re-derived in English
  assert.match($('qa002-feedback').textContent,/Not yet/);
  // Exit restores entry legacy screen + focus; language outside QA only
  // relabels the entry, QA stays hidden.
  $('qa002-back').click();
  assert.equal($('qa002').hidden,true);assert.equal($('home').hidden,false);
  assert.equal($('quiz').hidden,true);assert.equal($('results').hidden,true);
  assert.equal(globalThis.document.activeElement,$('homeheading'));
  $('language').value='th';$('language').dispatch('change');
  assert.match($('qa002-entry').textContent,/แบบฝึก QA/);
  assert.equal($('qa002').hidden,true);assert.equal($('home').hidden,false);
  for(const [k,v] of Object.entries(LEARNER))assert.equal(storage.getItem(k),v);
});
