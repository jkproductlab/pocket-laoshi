// Deterministic DOM harness for app.mjs (no browser available in this
// environment; this is labelled as a harness, not browser/device evidence).
// It implements only the DOM surface app.mjs uses, parses the real
// index.html for element ids/tags/hidden state, and drives the real app
// module with a mock localStorage. Keyboard access is asserted via native
// <button> elements and focus targets after each flow.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FIXTURES} from './fixtures.mjs';
import {EDITION} from './edition.mjs';
import {QA_STORAGE_KEY_PREFIX,createSession,selectionItems} from './core.mjs';

const KEY=`${QA_STORAGE_KEY_PREFIX}:${EDITION.code}`;
const MIXED_ITEMS=selectionItems(FIXTURES,{kind:'mixed',familyId:null});
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');

class El{
  constructor(tag,id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];
    this.hidden=false;this.disabled=false;this.value='';this.className='';
    this.attrs={};this._text='';this.onclick=null;this.oninput=null;this.onchange=null;this.onkeydown=null;}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  set textContent(v){this._text=String(v);this.children=[];}
  append(...kids){this.children.push(...kids);}
  replaceChildren(...kids){this.children=[...kids];this._text='';}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  focus(){globalThis.document.activeElement=this;}
  click(){if(this.onclick)this.onclick();}
}
function buildDom(){
  const byId=new Map();
  for(const m of html.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)){
    const id=m[2].match(/\bid="([^"]+)"/)?.[1];
    if(!id)continue;
    const el=new El(m[1],id);
    if(/\bhidden\b/.test(m[2]))el.hidden=true;
    byId.set(id,el);
  }
  return {byId,activeElement:null,documentElement:{lang:'en'},
    getElementById:id=>byId.get(id)??null,
    createElement:tag=>new El(tag)};
}
function makeStorage(){
  return {map:new Map(),quota:false,removeNoop:false,
    getItem(k){return this.map.has(k)?this.map.get(k):null;},
    setItem(k,v){if(this.quota)throw Error('QuotaExceededError');this.map.set(k,String(v));},
    removeItem(k){if(!this.removeNoop)this.map.delete(k);}};
}
let loadSeq=0;
async function load(storage,{hostname='localhost',protocol='http:',search='?qa=pl-app-001'}={}){
  globalThis.document=buildDom();
  globalThis.localStorage=storage;
  globalThis.location={hostname,protocol,search};
  await import(new URL('./app.mjs',import.meta.url).href+'?case='+(++loadSeq));
  return id=>globalThis.document.getElementById(id);
}
const type=($,id,value)=>{const el=$(id);el.value=value;if(el.oninput)el.oninput();};
const saved=storage=>JSON.parse(storage.getItem(KEY));
const otherSnapshot=()=>{
  const s=createSession({edition:EDITION.code,fixtureVersion:1,items:MIXED_ITEMS,
    selection:{kind:'mixed',familyId:null},sessionId:'qa-other-tab-session'});
  s.attempt(MIXED_ITEMS[0].publicItem.itemId,'1');
  return s.serialize();
};

test('DOM harness: gate disables non-local page',async()=>{
  const $=await load(makeStorage(),{hostname:'example.com',protocol:'https:'});
  assert.equal($('disabled').hidden,false);
  assert.equal($('app').hidden,true);
});
test('DOM harness: start/pause/reload exact position+draft, revision preserves history, resume accuracy',async()=>{
  const storage=makeStorage();
  let $=await load(storage);
  assert.equal($('resume').hidden,true);
  assert.equal($('reset').hidden,true);
  $('start').click();
  assert.equal($('quiz').hidden,false);
  assert.equal($('question').textContent,MIXED_ITEMS[0].publicItem.stem);
  const sessionId=saved(storage).sessionId;
  type($,'answer','999999');type($,'working','my working');
  assert.match($('draft-status').textContent,/Draft saved|บันทึกแบบร่าง/);
  $('pause').click();
  assert.equal($('home').hidden,false);
  assert.equal($('resume').hidden,false);
  assert.equal(globalThis.document.activeElement,$('resume'));
  // Simulated reload: fresh DOM/module, same storage.
  $=await load(storage);
  assert.equal($('resume').hidden,false);
  $('resume').click();
  assert.equal($('quiz').hidden,false);
  assert.equal($('question').textContent,MIXED_ITEMS[0].publicItem.stem);
  assert.equal($('answer').value,'999999');
  assert.equal($('working').value,'my working');
  $('check').click();
  assert.match($('feedback').textContent,EDITION.code==='th'?/ยังไม่ถูก/:/Not correct/);
  assert.equal(globalThis.document.activeElement,$('feedback'));
  assert.equal($('retry').hidden,false);assert.equal($('next').hidden,false);
  assert.equal($('retry').tagName,'BUTTON');
  $('next').click();
  assert.equal($('question').textContent,MIXED_ITEMS[1].publicItem.stem);
  $('review').click();
  assert.equal($('results').hidden,false);
  assert.equal(globalThis.document.activeElement,$('results-title'));
  assert.match($('score').textContent,EDITION.code==='th'?/ยังไม่ได้ทำข้อนี้: 7/:/Not attempted yet: 7/);
  assert.match($('review-list').textContent,EDITION.code==='th'?/เฉลยจะแสดง/:/Solution hidden/);
  assert.equal($('continue-unattempted').hidden,false);
  assert.equal($('revise').hidden,false);
  const revisionButtons=$('revision').children.filter(c=>c.tagName==='BUTTON');
  assert.equal(revisionButtons.length,1);
  $('revise').click();
  assert.equal($('quiz').hidden,false);
  assert.match($('status').textContent,EDITION.code==='th'?/มุมมองทบทวน/:/Revision view/);
  assert.equal($('question').textContent,MIXED_ITEMS[0].publicItem.stem);
  assert.equal(saved(storage).sessionId,sessionId); // same session, not replaced
  type($,'answer',MIXED_ITEMS[0].privateItem.answer);
  $('check').click();
  assert.match($('feedback').textContent,EDITION.code==='th'?/ถูกต้อง/:/Correct/);
  assert.equal(saved(storage).entries[0].attempts.length,2); // history preserved + appended
  $('next').click(); // last revision item -> full results
  assert.equal($('results').hidden,false);
  assert.match($('score').textContent,/1 \/ 8/);
  assert.equal($('revise').hidden,true);
  $('back').click();
  assert.equal($('home').hidden,false);
  assert.equal($('resume').hidden,false); // accurate after results/back
  $('resume').click();
  assert.equal($('results').hidden,false); // exact saved screen, not item 1 restart
  assert.equal($('quiz').hidden,true);
  $('continue-unattempted').click(); // skipped items restart deterministically
  assert.equal($('question').textContent,MIXED_ITEMS[1].publicItem.stem);
});
test('DOM harness: submitted blank distinct from unattempted; all-correct resume lands on results',async()=>{
  const storage=makeStorage();
  let $=await load(storage);
  $('start').click();
  $('check').click(); // blank submission
  assert.match($('feedback').textContent,EDITION.code==='th'?/ส่งคำตอบว่าง/:/Submitted blank/);
  $('review').click();
  assert.match($('score').textContent,EDITION.code==='th'?/ส่งคำตอบว่าง[^:]*: 1/:/Submitted blank[^:]*: 1/);
  assert.match($('score').textContent,EDITION.code==='th'?/ยังไม่ได้ทำข้อนี้: 7/:/Not attempted yet: 7/);
  // Fresh all-correct run.
  const storage2=makeStorage();
  $=await load(storage2);
  $('start').click();
  for(let i=0;i<8;i++){
    type($,'answer',MIXED_ITEMS[i].privateItem.answer);
    $('check').click();$('next').click();
  }
  assert.equal($('results').hidden,false);
  assert.match($('score').textContent,/8 \/ 8/);
  $('back').click();
  $=await load(storage2); // reload
  $('resume').click();
  assert.equal($('results').hidden,false); // all-correct fallback fixed
  assert.equal($('quiz').hidden,true);
});
test('DOM harness: replace/reset prompts, stale-tab aborts, reset failure not success',async()=>{
  const storage=makeStorage();
  const $=await load(storage);
  $('start').click();$('pause').click();
  const original=storage.getItem(KEY);
  $('start').click();
  assert.equal($('replace-confirm').hidden,false);
  assert.equal(globalThis.document.activeElement,$('replace-cancel'));
  assert.equal(storage.getItem(KEY),original); // no silent overwrite
  $('replace-cancel').click();
  assert.equal(storage.getItem(KEY),original);
  assert.equal($('resume').hidden,false);
  // Saved session changes while replace prompt is open -> abort, re-confirm.
  $('start').click();
  storage.setItem(KEY,otherSnapshot());
  $('replace-yes').click();
  assert.equal($('replace-confirm').hidden,false);
  assert.match($('replace-text').textContent,EDITION.code==='th'?/เปลี่ยนระหว่าง/:/changed while/);
  assert.equal(saved(storage).sessionId,'qa-other-tab-session');
  $('replace-cancel').click();
  // Reset stale abort.
  $('reset').click();
  assert.equal(globalThis.document.activeElement,$('reset-cancel'));
  const before=storage.getItem(KEY);
  storage.setItem(KEY,JSON.stringify({...JSON.parse(before),sessionId:'qa-other-tab-session-2'}));
  $('reset-yes').click();
  assert.match($('storage-status').textContent,EDITION.code==='th'?/หยุดการล้างข้อมูล/:/Reset stopped/);
  assert.notEqual(storage.getItem(KEY),null);
  assert.equal($('resume').hidden,false);
  // Reset failure (removeItem silently keeps value) is not success.
  storage.removeNoop=true;
  $('reset').click();$('reset-yes').click();
  assert.match($('storage-status').textContent,EDITION.code==='th'?/ล้างข้อมูลไม่สำเร็จ/:/Reset failed/);
  assert.notEqual(storage.getItem(KEY),null);
  assert.equal($('resume').hidden,false);
  storage.removeNoop=false;
  $('reset').click();$('reset-yes').click();
  assert.equal(storage.getItem(KEY),null);
  assert.equal($('resume').hidden,true);
  assert.equal($('reset').hidden,true);
  assert.match($('storage-status').textContent,EDITION.code==='th'?/ลบเซสชัน QA/:/deleted and verified/);
});
test('DOM harness: deleted-storage conflict and quota save recovery are explicit',async()=>{
  const storage=makeStorage();
  const $=await load(storage);
  $('start').click();
  type($,'answer',MIXED_ITEMS[0].privateItem.answer);
  $('check').click();
  storage.removeItem(KEY); // another tab deletes saved session
  $('pause').click();
  assert.equal($('quiz').hidden,false); // did not claim paused/saved
  assert.equal($('recovery').hidden,false);
  assert.match($('storage-status').textContent,EDITION.code==='th'?/ถูกลบจากที่อื่น/:/deleted elsewhere/);
  assert.equal(storage.getItem(KEY),null); // not silently recreated
  assert.equal(globalThis.document.activeElement,$('recovery-retry'));
  $('recovery-replace').click(); // explicit recreate choice
  assert.equal($('recovery').hidden,true);
  assert.notEqual(storage.getItem(KEY),null);
  $('pause').click();
  assert.equal($('home').hidden,false);
  assert.equal($('resume').hidden,false);
  // Quota failure on start, then retry recovery.
  const storage2=makeStorage();storage2.quota=true;
  const $2=await load(storage2);
  $2('start').click();
  assert.equal($2('quiz').hidden,false);
  assert.equal($2('recovery').hidden,false);
  assert.ok($2('export').value.length>0);
  storage2.quota=false;
  $2('recovery-retry').click();
  assert.equal($2('recovery').hidden,true);
  assert.notEqual(storage2.getItem(KEY),null);
});
test('DOM harness: diagnostics never overwrite practice or enter revision (SG) / absent (TH); language honesty',async()=>{
  const storage=makeStorage();
  const $=await load(storage);
  $('start').click();$('pause').click();
  const practiceSnapshot=storage.getItem(KEY);
  if(EDITION.code==='sg'){
    assert.equal($('diagnostics').hidden,false);
    $('diagnostics').click();
    assert.match($('status').textContent,/R8 DIAGNOSTICS/);
    const option=$('options').children[0];
    assert.equal(option.tagName,'BUTTON');option.click();
    $('check').click();
    $('review').click();
    assert.match($('revision-note').textContent,/never saved and never enter/);
    assert.equal($('revise').hidden,true);
    assert.equal(storage.getItem(KEY),practiceSnapshot);
    $('back').click();
    assert.equal($('resume').hidden,false);
    assert.equal(storage.getItem(KEY),practiceSnapshot);
  }else{
    assert.equal($('diagnostics').hidden,true);
    // Thai default chrome, then English chrome with honest Thai question label.
    assert.match($('start').textContent,/เริ่ม/);
    const langEl=$('language');langEl.value='en';langEl.onchange();
    assert.equal($('start').textContent,'Start 8 questions');
    $('resume').click(); // saved practice exists; resume under English chrome
    assert.match($('question-lang').textContent,/in Thai \(ไทย\)/);
    assert.match($('question').textContent,/[\u0E00-\u0E7F]/); // stem remains Thai
    $('review').click();
    assert.match($('score').textContent,/Not attempted yet: 8/);
    assert.match($('revision-note').textContent,/Revision is a view/);
    const langEl2=$('language');langEl2.value='th';langEl2.onchange();
    assert.match($('score').textContent,/ยังไม่ได้ทำข้อนี้: 8/);
  }
});
