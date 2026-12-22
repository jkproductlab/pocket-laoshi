// PL-APP-002 TH — isolated synthetic QA practice mode inside the existing
// TH preview flow. Thai-first chrome following the app language routing
// (#language th/en/bi); question stems are Thai (th-TH engine items).
// Isolation: reads/writes ONLY the QA slot + QA ink prefix below. It never
// touches learner history/progress/revision/mission/points/practice keys,
// never migrates or regrades existing data, and registers no service worker
// (offline comes from the existing preview worker precache).
import {POOL} from './pl-app-002-pool.mjs';
import {ADAPTER,attempt,createSession,feedbackFor,hintFor,isQaInkKey,moveTo,
  poolItems,qaInkKey,qaInkPrefix,qaStorageKey,resetSession,restoreSession,
  revisionItemIds,saveSession,sessionSummary,setDraft,setPaused,showHint,
  validatePool} from './pl-app-002-core.mjs';
import {mountWorkingPad} from '../../shared/working-pad-ui.mjs';
import {createVoiceTutor} from '../../shared/voice.mjs';
import {renderMath} from '../../shared/math-typography.mjs';

const $=id=>document.getElementById(id);
const items=poolItems(validatePool(POOL));
const storageKey=qaStorageKey(location.pathname);
// Ink is scoped to this exact normalized preview path + session version;
// another preview deployment sharing this origin never sees or resets it.
const inkPrefix=qaInkPrefix(location.pathname);
const lang=()=>{const v=$('language')?.value;return ['th','en','bi'].includes(v)?v:'th';};
const W={
  entry:{th:'แบบฝึก QA ตัวเลข (เงิน + เวลา) — ข้อมูลสังเคราะห์',en:'Numeric QA practice (money + time) — synthetic'},
  entryNote:{th:'โหมด QA แยกจากความก้าวหน้าของผู้เรียน ไม่บันทึกคะแนนจริง',en:'QA mode isolated from learner progress; no real score is recorded.'},
  title:{th:'แบบฝึก QA ตัวเลข ป.3 (เงิน + เวลา)',en:'P3 numeric QA practice (money + time)'},
  banner:{th:'QA เท่านั้น · โจทย์สังเคราะห์จากเครื่องยนต์ที่ตรึงไว้ (PL-CORE-001) · ไม่ใช่ข้อสอบ NT จริง · ไม่กระทบความก้าวหน้าเดิม',en:'QA only · synthetic items from the pinned engine (PL-CORE-001) · not an official NT paper · learner progress untouched'},
  seed:{th:'รหัสชุดโจทย์ (seed)',en:'Session seed'},
  selection:{th:'เลือกเรื่อง',en:'Topic'},
  mixed:{th:'ผสม เงิน + เวลา',en:'Mixed money + time'},
  money:{th:'เงิน (บาท)',en:'Money (baht)'},
  time:{th:'เวลา (นาที)',en:'Time (minutes)'},
  count:{th:'จำนวนข้อ',en:'Questions'},
  start:{th:'เริ่มชุดใหม่',en:'Start new set'},
  resume:{th:'ทำต่อจากที่บันทึกไว้',en:'Resume saved set'},
  reset:{th:'ล้างข้อมูล QA',en:'Clear QA data'},
  resetConfirm:{th:'ล้างข้อมูล QA ทั้งหมดหรือไม่? (ไม่กระทบความก้าวหน้าของผู้เรียน)',en:'Clear all QA data? (learner progress is not affected)'},
  replaceConfirm:{th:'มีชุด QA ที่บันทึกไว้ เริ่มชุดใหม่แทนหรือไม่?',en:'A saved QA set exists. Replace it with a new set?'},
  yes:{th:'ใช่',en:'Yes'},no:{th:'ยกเลิก',en:'Cancel'},
  check:{th:'ตรวจคำตอบ',en:'Check answer'},hint:{th:'ดูคำใบ้',en:'Show hint'},
  next:{th:'ข้อถัดไป',en:'Next'},prev:{th:'ข้อก่อนหน้า',en:'Previous'},
  pause:{th:'พัก',en:'Pause'},unpause:{th:'ทำต่อ',en:'Resume'},
  paused:{th:'พักอยู่ — กดทำต่อเพื่อฝึกต่อ',en:'Paused — resume to continue.'},
  finish:{th:'ดูผล',en:'View results'},revision:{th:'ทบทวนข้อที่ยังไม่ถูก',en:'Revise not-yet-correct'},
  back:{th:'กลับหน้าหลัก',en:'Back to dashboard'},
  question:{th:'ข้อ',en:'Question'},answer:{th:'คำตอบ (ตัวเลข)',en:'Answer (number)'},
  stemLang:{th:'โจทย์ภาษาไทย',en:'Question in Thai'},
  results:{th:'ผลแบบฝึก QA',en:'QA practice results'},
  correct:{th:'ตอบถูก',en:'Correct'},answered:{th:'ตอบแล้ว',en:'Answered'},
  unanswered:{th:'ยังไม่ได้ตอบ',en:'Unanswered'},attempts:{th:'ครั้งที่ตอบทั้งหมด',en:'Total attempts'},
  noRevision:{th:'ไม่มีข้อที่ต้องทบทวน',en:'Nothing to revise.'},
  saved:{th:'บันทึกในช่อง QA แล้ว',en:'Saved in the QA slot.'},
  conflict:{th:'ข้อมูล QA เปลี่ยนในแท็บอื่น โหลดชุดที่บันทึกไว้แทน',en:'QA data changed in another tab. Load the saved set instead.'},
  loadSaved:{th:'โหลดชุดที่บันทึกไว้',en:'Load saved set'},
  storageError:{th:'บันทึกข้อมูล QA ไม่ได้ โปรดเปิดหน้านี้ไว้',en:'QA data could not be saved. Keep this page open.'},
  cleared:{th:'ล้างข้อมูล QA แล้ว',en:'QA data cleared.'},
  noSaved:{th:'ไม่มีชุด QA ที่บันทึกไว้แล้ว',en:'No saved QA set remains.'},
  badSeed:{th:'รหัสชุดโจทย์ใช้ไม่ได้',en:'Session seed is not usable.'},
  voice:{th:'อ่านออกเสียง',en:'Voice tutor'},readQ:{th:'อ่านโจทย์',en:'Read question'},
  readHint:{th:'อ่านคำใบ้',en:'Read hint'},readSol:{th:'อ่านวิธีคิด',en:'Read solution'},
  stop:{th:'หยุดอ่าน',en:'Stop'},
};
const t=k=>{const w=W[k];return lang()==='en'?w.en:lang()==='bi'?w.th+' / '+w.en:w.th;};

let state=null,expectedRaw=undefined,feedback='',pendingAction=null,entered=false;
let entryLegacyScreen='home',confirmReturnId=null,inkResetPending=false;

// QA-only ink storage shim: the working pad can only see/write ink keys in
// this preview+version namespace, never learner ink or another preview's
// QA ink. Reset likewise deletes only this namespace (see confirm handler).
const inkStorage=()=>({
  get length(){let n=0;for(let i=0;i<localStorage.length;i++)
    if(isQaInkKey(location.pathname,localStorage.key(i)??''))n++;return n;},
  key(i){const keys=[];for(let j=0;j<localStorage.length;j++){const k=localStorage.key(j);
    if(k&&isQaInkKey(location.pathname,k))keys.push(k);}return keys[i]??null;},
  getItem(k){return k.startsWith(inkPrefix)?localStorage.getItem(k):null;},
  setItem(k,v){if(!k.startsWith(inkPrefix))throw Error('QA ink key required');
    localStorage.setItem(k,v);},
  removeItem(k){if(k.startsWith(inkPrefix))localStorage.removeItem(k);},
});
const pad=mountWorkingPad($('qa002-pad'),{language:lang,storage:inkStorage,
  allowEdit:()=>!!state&&!state.paused&&state.view==='question'});
let voiceState='idle';
const voice=createVoiceTutor({synth:globalThis.speechSynthesis,
  Utterance:globalThis.SpeechSynthesisUtterance,
  onStatus:s=>{voiceState=s;renderVoice();}});
function currentItem(){return state?items.get(state.itemIds[state.index]):null;}
function latestAttempt(id){const rows=state?.attempts[id];return rows?.length?rows[rows.length-1]:null;}
function voicePermission(){
  const item=currentItem();
  return {practice:entered&&!!state&&!state.paused&&state.view==='question',
    marked:!!item&&!!latestAttempt(item.itemId),
    hintVisible:!!item&&!!state.hints[item.itemId]&&!latestAttempt(item.itemId)};
}
function renderVoice(){
  $('qa002-voice-heading').textContent=t('voice');
  $('qa002-voice-question').textContent=t('readQ');
  $('qa002-voice-hint').textContent=t('readHint');
  $('qa002-voice-solution').textContent=t('readSol');
  $('qa002-voice-stop').textContent=t('stop');
  const p=voicePermission();
  $('qa002-voice-question').disabled=!voice.supported||!p.practice;
  $('qa002-voice-hint').disabled=!voice.supported||!p.practice||!p.hintVisible;
  $('qa002-voice-solution').disabled=!voice.supported||!p.practice||!p.marked;
  $('qa002-voice-stop').disabled=!['speaking','preparing'].includes(voiceState);
}
function persist(){
  if(!state)return true;
  const r=saveSession(localStorage,storageKey,POOL,state,expectedRaw);
  if(r.ok){expectedRaw=r.raw;$('qa002-status').textContent=t('saved');
    $('qa002-load-saved').hidden=true;return true;}
  // Local draft/feedback/pause are kept; a conflict offers Load saved
  // (visible in every QA view), a storage failure retries on next action
  // with the same expected snapshot. Nothing is silently overwritten.
  $('qa002-status').textContent=r.reason==='conflict'?t('conflict'):t('storageError');
  $('qa002-load-saved').hidden=r.reason!=='conflict';
  return false;
}
// Returns the saved state, null (absent), 'invalid' (foreign/tampered, never
// migrated) or 'unavailable' (storage read failed: not treated as absent).
function readSaved(){
  let raw;try{raw=localStorage.getItem(storageKey);}
  catch{expectedRaw=undefined;return 'unavailable';}
  expectedRaw=raw;
  if(raw===null)return null;
  try{return restoreSession(POOL,raw);}catch{return 'invalid';}
}
function derivedFeedback(){
  if(!state||state.view!=='question')return '';
  const item=currentItem(),last=item&&latestAttempt(item.itemId);
  return last?feedbackFor(item,last.result,lang()):'';
}
// Screen ownership: while QA is entered it is the only visible section.
// Legacy async init / language re-render / recovery must not unhide a
// legacy section or steal focus; preview.mjs show() defers to QA, and this
// observer re-hides any legacy section another path unhides, without
// re-rendering QA (draft/feedback/pause/voice/handlers are untouched, so
// no duplicates). Exit restores the legacy section visible at entry.
function enforceQaOwnership(){
  if(!entered)return;
  let stole=false;
  for(const id of ['home','quiz','results'])
    if(!$(id).hidden){$(id).hidden=true;stole=true;}
  if($('qa002').hidden)$('qa002').hidden=false;
  if(stole){
    let el=document.activeElement,insideLegacy=false;
    while(el){if(['home','quiz','results'].includes(el.id)){insideLegacy=true;break;}
      el=el.parentElement;}
    if(insideLegacy)$('qa002-heading').focus();
  }
}
if(typeof MutationObserver==='function'){
  const observer=new MutationObserver(enforceQaOwnership);
  for(const id of ['home','quiz','results','qa002'])
    observer.observe($(id),{attributes:true,attributeFilter:['hidden']});
}
function showSection(){
  if(entered){enforceQaOwnership();$('qa002-heading').focus();return;}
  entryLegacyScreen=['home','quiz','results'].find(id=>!$(id).hidden)??'home';
  entered=true;voice.stop(); // also cancels any legacy speech (shared synth)
  for(const id of ['home','quiz','results'])$(id).hidden=true;
  $('qa002').hidden=false;
  $('qa002-heading').focus();
}
function exitSection(){
  if(!entered)return;
  voice.stop();pad.bind(null);entered=false;pendingAction=null;
  $('qa002-confirm').hidden=true;$('qa002').hidden=true;
  for(const id of ['home','quiz','results'])$(id).hidden=id!==entryLegacyScreen;
  const heading={home:'homeheading',quiz:'question',results:'resultheading'}[entryLegacyScreen];
  $(heading)?.focus();
}
function renderSetup(saved){
  pad.bind(null);
  $('qa002-setup').hidden=false;$('qa002-play').hidden=true;$('qa002-results').hidden=true;
  $('qa002-resume').hidden=!saved||saved==='invalid'||saved==='unavailable';
  $('qa002-reset').hidden=(saved===null||saved==='unavailable')&&!inkResetPending;
  if(saved==='invalid')$('qa002-status').textContent=t('conflict');
  if(saved==='unavailable')$('qa002-status').textContent=t('storageError');
}
function render(){
  $('qa002-entry').textContent=t('entry');
  $('qa002-entry-note').textContent=t('entryNote');
  $('qa002-heading').textContent=t('title');
  $('qa002-banner').textContent=t('banner');
  $('qa002-seed-label').textContent=t('seed');
  $('qa002-selection-label').textContent=t('selection');
  $('qa002-count-label').textContent=t('count');
  for(const [value,key] of [['mixed','mixed'],['th-p3-money','money'],['th-p3-time-core','time']])
    $('qa002-selection').querySelector(`option[value="${value}"]`).textContent=t(key);
  $('qa002-start').textContent=t('start');
  $('qa002-resume').textContent=t('resume');
  $('qa002-reset').textContent=t('reset');
  $('qa002-load-saved').textContent=t('loadSaved');
  $('qa002-back').textContent=t('back');
  $('qa002-confirm-yes').textContent=t('yes');
  $('qa002-confirm-no').textContent=t('no');
  if(!state){renderSetup(readSaved());renderVoice();return;}
  const item=currentItem(),summary=sessionSummary(state);
  $('qa002-setup').hidden=true;
  $('qa002-results').hidden=state.view==='question';
  $('qa002-play').hidden=state.view!=='question';
  if(state.view!=='question'){
    pad.bind(null);
    $('qa002-results-heading').textContent=state.view==='revision'?t('revision'):t('results');
    $('qa002-score').textContent=
      `${t('correct')}: ${summary.correct} / ${summary.total} · ${t('answered')}: ${summary.answered} · `+
      `${t('unanswered')}: ${summary.unanswered} · ${t('attempts')}: ${summary.attempts}`;
    const list=$('qa002-review');list.replaceChildren();
    const ids=state.view==='revision'?revisionItemIds(state):state.itemIds;
    if(state.view==='revision'&&!ids.length){
      const p=document.createElement('p');p.textContent=t('noRevision');list.append(p);
    }
    for(const id of ids){
      const q=items.get(id),last=latestAttempt(id),p=document.createElement('p');
      const head=last?feedbackFor(q,last.result,lang()).split('\n')[0]:t('unanswered');
      renderMath(p,head+'\n'+q.stem+(last?'\n'+q.solution:''));
      if(state.view==='revision'){
        const b=document.createElement('button');b.type='button';b.textContent=t('revision')+': '+q.stem;
        b.disabled=state.paused; // navigation is locked while paused
        b.onclick=()=>{if(!entered||state.paused)return;
          state=moveTo(state,state.itemIds.indexOf(id));feedback=derivedFeedback();
          persist();render();$('qa002-question').focus();};
        const wrap=document.createElement('div');wrap.append(p,b);list.append(wrap);
      }else list.append(p);
    }
    $('qa002-revision').textContent=t('revision');
    $('qa002-revision').disabled=state.paused||!revisionItemIds(state).length;
    $('qa002-again').textContent=t('start');
    $('qa002-unpause').textContent=t('unpause');
    $('qa002-unpause').hidden=!state.paused;
    renderVoice();return;
  }
  $('qa002-qstatus').textContent=
    `${t('question')} ${state.index+1} / ${state.itemIds.length} · `+
    `${item.topic==='money'?t('money'):t('time')} · ${t('stemLang')} · seed: ${state.seed}`;
  renderMath($('qa002-question'),item.stem);
  $('qa002-answer-label').textContent=`${t('answer')} (${item.unitLabel})`;
  const input=$('qa002-answer');
  if(document.activeElement!==input)input.value=state.drafts[item.itemId]??'';
  input.disabled=state.paused;
  $('qa002-check').textContent=t('check');
  $('qa002-check').disabled=state.paused;
  $('qa002-hint').textContent=t('hint');
  $('qa002-hint').disabled=state.paused||!!latestAttempt(item.itemId);
  renderMath($('qa002-hinttext'),
    state.hints[item.itemId]&&!latestAttempt(item.itemId)?hintFor(item,lang()):'');
  const fb=$('qa002-feedback');
  fb.className=feedback.startsWith('✓')?'correct':feedback.startsWith('✗')?'incorrect':'';
  renderMath(fb,state.paused?t('paused'):feedback);
  // Paused = exact-resume lock: prev/next (and check/hint/draft/voice/pad/
  // revision navigation) are disabled and handler-guarded, so resume always
  // returns to the same index/view/draft/feedback. Back/replace/reset stay
  // available as explicit exits from the paused set.
  $('qa002-prev').textContent=t('prev');
  $('qa002-prev').disabled=state.paused||state.index===0;
  $('qa002-next').textContent=state.index===state.itemIds.length-1?t('finish'):t('next');
  $('qa002-next').disabled=state.paused;
  $('qa002-pause').textContent=state.paused?t('unpause'):t('pause');
  pad.bind(qaInkKey(location.pathname,item.itemId));
  renderVoice();
}
function confirmAction(action,text,returnId){
  pendingAction=action;confirmReturnId=returnId??null;
  $('qa002-confirm-text').textContent=text;
  $('qa002-confirm').hidden=false;
  $('qa002-confirm-no').focus(); // safe default; Cancel returns focus
}
// Replace is explicit + CAS-atomic: the candidate set is committed locally
// only after the exact-snapshot save succeeds. A cross-tab conflict or
// storage failure keeps the previous set/setup, draft, feedback and pause
// exactly as they were and offers Load saved (conflict) or retry (storage).
// QA ink in this namespace is kept across replace (per item); reset clears it.
function startNew(){
  let candidate;
  try{candidate=createSession(POOL,{seed:$('qa002-seed').value,
    selection:$('qa002-selection').value,count:Number($('qa002-count').value)});}
  catch{$('qa002-status').textContent=t('badSeed');return false;}
  const r=saveSession(localStorage,storageKey,POOL,candidate,expectedRaw);
  if(!r.ok){
    $('qa002-status').textContent=r.reason==='conflict'?t('conflict'):t('storageError');
    $('qa002-load-saved').hidden=r.reason!=='conflict';
    if(r.reason==='conflict')$('qa002-load-saved').focus();
    return false;
  }
  state=candidate;expectedRaw=r.raw;feedback='';inkResetPending=false;
  $('qa002-load-saved').hidden=true;
  render();$('qa002-status').textContent=t('saved');$('qa002-question').focus();
  return true;
}
// Resume/load commits the exact saved position: index, view (question /
// results / revision list order), drafts, hints, attempts and paused flag,
// with feedback re-derived deterministically from the latest attempt.
function commitSaved(saved){
  state=saved;feedback=derivedFeedback();inkResetPending=false;
  $('qa002-load-saved').hidden=true;render();
  $(state.view==='question'?'qa002-question':'qa002-results-heading').focus();
}

$('qa002-entry').onclick=()=>{
  const wasEntered=entered;showSection();
  if(wasEntered)return; // idempotent: no re-read, no duplicate handlers
  if(!state)readSaved();
  render();
};
$('qa002-back').onclick=exitSection;
$('qa002-start').onclick=()=>{
  if(!entered)return;
  if(state)return confirmAction('replace',t('replaceConfirm'),'qa002-start');
  const saved=readSaved();
  if(saved==='unavailable'){$('qa002-status').textContent=t('storageError');render();return;}
  // Any existing payload, valid or invalid, needs explicit replace confirm;
  // an invalid payload is never silently overwritten or migrated.
  if(saved!==null)return confirmAction('replace',t('replaceConfirm'),'qa002-start');
  startNew();
};
$('qa002-again').onclick=()=>{
  if(entered&&state)confirmAction('replace',t('replaceConfirm'),'qa002-again');
};
$('qa002-resume').onclick=()=>{
  if(!entered||state)return;
  const saved=readSaved();
  if(saved&&saved!=='invalid'&&saved!=='unavailable'){commitSaved(saved);return;}
  render();
  $('qa002-status').textContent=saved==='unavailable'?t('storageError')
    :saved==='invalid'?t('conflict'):t('noSaved');
};
$('qa002-load-saved').onclick=()=>{
  if(!entered)return;
  const saved=readSaved();
  if(saved&&saved!=='invalid'&&saved!=='unavailable'){commitSaved(saved);return;}
  if(saved==='unavailable'){ // keep local set; offer retry
    $('qa002-status').textContent=t('storageError');
    $('qa002-load-saved').hidden=false;return;
  }
  state=null;feedback='';render();
  $('qa002-status').textContent=saved==='invalid'?t('conflict'):t('noSaved');
  $('qa002-load-saved').hidden=true;
};
$('qa002-reset').onclick=()=>{
  if(entered)confirmAction('reset',t('resetConfirm'),'qa002-reset');
};
$('qa002-confirm-no').onclick=()=>{
  pendingAction=null;$('qa002-confirm').hidden=true;
  if(confirmReturnId)$(confirmReturnId)?.focus();
  confirmReturnId=null;
};
$('qa002-confirm-yes').onclick=()=>{
  $('qa002-confirm').hidden=true;
  const action=pendingAction;pendingAction=null;
  if(action==='replace'){startNew();return;}
  if(action!=='reset')return;
  if(expectedRaw===undefined)readSaved();
  if(expectedRaw===undefined){$('qa002-status').textContent=t('storageError');return;}
  // Session CAS first; only then this namespace's ink. A conflict/storage
  // failure deletes nothing and keeps the current set. If ink deletion
  // itself fails, the session is already cleared and Reset stays available
  // (inkResetPending) to retry ink only. Learner/other-preview ink untouched.
  const r=inkResetPending&&expectedRaw===null?{ok:true,raw:null}
    :resetSession(localStorage,storageKey,expectedRaw);
  if(!r.ok){
    $('qa002-status').textContent=r.reason==='conflict'?t('conflict'):t('storageError');
    $('qa002-load-saved').hidden=r.reason!=='conflict';
    if(r.reason==='conflict')$('qa002-load-saved').focus();
    return;
  }
  state=null;expectedRaw=null;feedback='';voice.stop();pad.bind(null);
  let inkOk=true;
  try{
    const keys=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
      if(k&&isQaInkKey(location.pathname,k))keys.push(k);}
    for(const k of keys)localStorage.removeItem(k);
    for(const k of keys)if(localStorage.getItem(k)!==null)inkOk=false;
  }catch{inkOk=false;}
  inkResetPending=!inkOk;
  render();
  $('qa002-status').textContent=inkOk?t('cleared'):t('storageError');
  $(inkOk?'qa002-start':'qa002-reset')?.focus();
};
$('qa002-answer').addEventListener('input',e=>{
  if(!entered||!state||state.paused||state.view!=='question')return;
  const item=currentItem();
  try{state=setDraft(state,item.itemId,e.target.value);persist();}catch{/* bounded input */}
});
$('qa002-answer').addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();$('qa002-check').click();}
});
$('qa002-check').onclick=()=>{
  if(!entered||!state||state.paused||state.view!=='question')return;
  const item=currentItem();
  const r=attempt(POOL,state,item.itemId,$('qa002-answer').value);
  state=r.state;feedback=feedbackFor(item,r.result,lang());persist();render();
};
$('qa002-hint').onclick=()=>{
  if(!entered||!state||state.paused||state.view!=='question')return;
  state=showHint(state,currentItem().itemId);persist();render();
};
$('qa002-prev').onclick=()=>{
  if(!entered||!state||state.paused||state.view!=='question'||state.index===0)return;
  voice.stop();
  state=moveTo(state,state.index-1);feedback=derivedFeedback();persist();render();
};
$('qa002-next').onclick=()=>{
  if(!entered||!state||state.paused||state.view!=='question')return;
  voice.stop();
  state=state.index===state.itemIds.length-1
    ?moveTo(state,state.index,'results'):moveTo(state,state.index+1);
  feedback=derivedFeedback();persist();render();
  if(state.view==='results')$('qa002-results-heading').focus();
};
function togglePause(){
  if(!entered||!state)return;
  voice.stop();state=setPaused(state,!state.paused);persist();render();
}
$('qa002-pause').onclick=togglePause;
$('qa002-unpause').onclick=()=>{if(state?.paused)togglePause();};
$('qa002-revision').onclick=()=>{
  if(!entered||!state||state.paused)return;
  state=moveTo(state,state.index,'revision');persist();render();
  $('qa002-results-heading').focus();
};
for(const kind of ['question','hint','solution'])
  $('qa002-voice-'+kind).onclick=()=>{
    if(!entered)return;
    const item=currentItem();if(!item)return;
    const text=kind==='question'?item.stem:kind==='hint'?item.hint:item.solution;
    voice.speak(text,'th-TH',voicePermission(),kind);
  };
$('qa002-voice-stop').onclick=()=>voice.stop();
// Language routing: outside QA only the entry label follows; inside QA,
// voice stops (shared synth, legacy handler also stops it) and the QA view
// re-renders in place, preserving focus, draft, feedback and pause state.
$('language')?.addEventListener('change',()=>{
  if(!entered){
    $('qa002-entry').textContent=t('entry');
    $('qa002-entry-note').textContent=t('entryNote');
    return;
  }
  voice.stop();if(feedback)feedback=derivedFeedback()||feedback;render();
});
// Cross-tab QA slot change: never auto-replace the in-session set (draft/
// feedback/pause/voice/focus/screen stay); surface the conflict and offer
// Load saved. In setup, refresh resume/reset availability in place.
window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!==storageKey)return;
  if(e.newValue===expectedRaw)return;
  if(state){
    $('qa002-status').textContent=t('conflict');
    $('qa002-load-saved').hidden=false;
    return;
  }
  const active=document.activeElement;
  render();
  if(active&&document.activeElement!==active)active.focus?.();
});
window.addEventListener('pagehide',()=>voice.stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden)voice.stop();});
render();
export {ADAPTER};
