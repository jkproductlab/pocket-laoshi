// Deterministic DOM harness for th/preview/pl-app-002.mjs — labelled harness,
// NOT browser/device/screen-reader/offline evidence (no browser available).
// Parses the real th/preview/index.html ids, drives the real glue module with
// a mock localStorage, and asserts learner keys are never touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {POOL} from '../../th/preview/pl-app-002-pool.mjs';
import {poolItems,qaStorageKey} from '../../th/preview/pl-app-002-core.mjs';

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
async function load(storage){
  globalThis.document=buildDom();
  globalThis.localStorage=storage;
  globalThis.location={pathname:'/th/preview/'};
  globalThis.window={addEventListener(){},matchMedia:()=>({matches:false})};
  await import(new URL('../../th/preview/pl-app-002.mjs',import.meta.url).href+'?case='+(++seq));
  return id=>globalThis.document.getElementById(id);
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
