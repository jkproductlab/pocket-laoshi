import {FIXTURES} from './fixtures.mjs';
import {EDITION} from './edition.mjs';
import {createSession,restoreSession,saveSession,isLocalQaEnabled} from './core.mjs';

const $=id=>document.getElementById(id);
const key=`pocket-laoshi-qa-pl-app-001-v3:${EDITION.code}`;
let lang=EDITION.code==='th'?'th':'en';
let session=null,index=0,selectedOption=null,diagnostic=false,savedRevision=undefined;
const copy={
 en:{boundary:'QA synthetic fixture only. Answers are client-visible and formative only — not a secure exam, curriculum certification, pilot or learner record. Existing Pocket LaoShi progress/cache/exams are untouched.',
 home:'Choose fixture practice',family:'Topic / family',language:'Language',start:'Start 8 questions',resume:'Resume saved QA session',diag:'R8 technical diagnostics only',reset:'Reset QA session',
 answer:'Final answer (plain integer, no unit)',working:'Working (manual review only; no automatic method marks)',check:'Check answer',hint:'Show hint',solution:'Show solution',pause:'Pause & save',retry:'Retry this question',next:'Next question',
 correct:'Correct.',incorrect:'Not correct — review the hint and try again.',blank:'No answer given (blank).',invalid:'Answer format not accepted (invalid). Use a plain integer with no unit, comma, decimal or currency symbol.',
 saved:'QA session saved locally.',saveFail:'Could not save QA session. Keep this page open; copy the recoverable snapshot below.',paused:'Paused and saved. Resume from QA home.',results:'QA practice review',revision:'Revision queue',revise:'Retry revision items',back:'Back to QA home',mixed:'Mixed fixture practice',unit:'Accepted answer unit'},
 th:{boundary:'แบบฝึกหัดสังเคราะห์สำหรับ QA เท่านั้น คำตอบมองเห็นได้ในเครื่องและใช้เพื่อการฝึกเท่านั้น ไม่ใช่ข้อสอบที่ปลอดภัย การรับรองหลักสูตร การทดลองใช้ หรือบันทึกของผู้เรียน ข้อมูลเดิมของ Pocket LaoShi ไม่ถูกแตะต้อง',
 home:'เลือกแบบฝึกหัด QA',family:'หัวข้อ / ชุดโจทย์',language:'ภาษา / Language',start:'เริ่ม 8 ข้อ',resume:'ทำต่อจากที่บันทึกไว้',diag:'R8 สำหรับตรวจเทคนิคเท่านั้น',reset:'ล้างเซสชัน QA',
 answer:'คำตอบสุดท้าย (จำนวนเต็ม ไม่มีหน่วย)',working:'วิธีทำ (ตรวจด้วยคนเท่านั้น ไม่มีคะแนนวิธีทำอัตโนมัติ)',check:'ตรวจคำตอบ',hint:'ดูคำใบ้',solution:'ดูเฉลย',pause:'หยุดและบันทึก',retry:'ลองข้อนี้อีกครั้ง',next:'ข้อถัดไป',
 correct:'ถูกต้อง',incorrect:'ยังไม่ถูก ลองดูคำใบ้แล้วทำอีกครั้ง',blank:'ไม่ได้ใส่คำตอบ (เว้นว่าง)',invalid:'รูปแบบคำตอบไม่ถูกต้อง ใส่จำนวนเต็ม ไม่มีหน่วย เครื่องหมายจุลภาค ทศนิยม หรือสัญลักษณ์เงิน',
 saved:'บันทึกเซสชัน QA ในเครื่องแล้ว',saveFail:'บันทึกเซสชัน QA ไม่ได้ กรุณาเปิดหน้านี้ไว้และคัดลอกข้อมูลสำรองด้านล่าง',paused:'หยุดและบันทึกแล้ว ทำต่อได้จากหน้า QA',results:'สรุปแบบฝึกหัด QA',revision:'รายการทบทวน',revise:'ลองทำข้อทบทวนอีกครั้ง',back:'กลับหน้า QA',mixed:'แบบฝึกหัดผสม QA',unit:'หน่วยของคำตอบ'},
};
const t=k=>copy[lang][k]||copy.en[k]||k;
function show(id){for(const x of ['home','quiz','results'])$(x).hidden=x!==id;}
function familyItems(id){
  if(id==='mixed')return FIXTURES.families.flatMap(f=>f.items.slice(0,4)).slice(0,8);
  return FIXTURES.families.find(f=>f.familyId===id).items.slice(0,8);
}
function allItems(){return [...FIXTURES.families.flatMap(f=>f.items),...FIXTURES.diagnostics];}
function persist(){
  if(diagnostic||!session)return true;
  const r=saveSession(localStorage,key,session,{expectedRevision:savedRevision});
  if(r.ok){savedRevision=r.revision;$('storage-status').textContent=t('saved');$('export-box').hidden=true;return true;}
  $('storage-status').textContent=t('saveFail')+' ('+r.code+')';
  $('export').value=r.snapshot;$('export-box').hidden=false;return false;
}
function localize(){
  document.documentElement.lang=lang==='th'?'th':'en';
  $('boundary').textContent=t('boundary');$('home-title').textContent=t('home');
  $('family-label').textContent=t('family');$('language-label').textContent=t('language');
  $('start').textContent=t('start');$('resume').textContent=t('resume');$('diagnostics').textContent=t('diag');
  $('reset').textContent=t('reset');$('answer-label').textContent=t('answer');$('working-label').textContent=t('working');
  $('check').textContent=t('check');$('hint').textContent=t('hint');$('solution').textContent=t('solution');
  $('pause').textContent=t('pause');$('retry').textContent=t('retry');$('next').textContent=t('next');
  $('results-title').textContent=t('results');$('revision-title').textContent=t('revision');
  $('revise').textContent=t('revise');$('back').textContent=t('back');
  const mixed=$('family').querySelector('option[value=mixed]');if(mixed)mixed.textContent=t('mixed');
}
function render(){
  const e=session.entries[index],p=e.publicItem;
  $('status').textContent=`${diagnostic?'R8 DIAGNOSTICS · ':''}${index+1} / ${session.entries.length} · ${p.familyId} · ${p.topic}`;
  $('question').textContent=p.stem;
  $('unit').textContent=`${t('unit')}: ${p.unit} · ${p.objectiveId} · provisional QA fixture`;
  $('feedback').textContent='';$('feedback').className='';$('answer').value='';$('working').value='';
  $('retry').hidden=true;$('next').hidden=true;selectedOption=null;
  const opts=$('options');opts.replaceChildren();
  $('numeric').hidden=p.format!=='numeric';opts.hidden=p.format==='numeric';
  if(p.format!=='numeric')for(const o of p.options){
    const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=o.text??o.label??o.value??o.id;
    b.setAttribute('aria-pressed','false');
    b.onclick=()=>{selectedOption=o.id;for(const x of opts.children)x.setAttribute('aria-pressed',String(x===b));};
    opts.append(b);
  }
  $('question').focus();
}
function start(items,isDiag=false){
  diagnostic=isDiag;session=createSession({edition:EDITION.code,fixtureVersion:FIXTURES.fixtureVersion,items});
  index=0;savedRevision=undefined;show('quiz');render();if(!diagnostic)persist();
}
function results(){
  show('results');
  const last=session.entries.map(e=>e.attempts.at(-1)?.result||'blank');
  $('score').textContent=`${last.filter(x=>x==='correct').length} / ${last.length} correct · `+
    ['incorrect','blank','invalid'].map(x=>`${x} ${last.filter(y=>y===x).length}`).join(' · ');
  $('review').replaceChildren(...session.entries.map((e,i)=>{
    const a=document.createElement('article');
    a.textContent=`${last[i]} — ${e.publicItem.stem}\n${e.privateItem.solution}`;
    return a;
  }));
  const q=session.revisionQueue();
  $('revision').textContent=q.length?q.map(x=>`${x.familyId}: ${x.lastResult} (${x.itemId})`).join('\n'):'—';
  $('revise').hidden=!q.length;$('results-title').focus();
}
function init(){
  $('edition-line').textContent=EDITION.label;
  if(!isLocalQaEnabled(location)){$('disabled').hidden=false;return;}
  $('app').hidden=false;
  const fam=$('family');
  const mixed=document.createElement('option');mixed.value='mixed';fam.append(mixed);
  for(const f of FIXTURES.families){const o=document.createElement('option');o.value=f.familyId;
    o.textContent=`${f.topic} — ${f.familyId} (${f.unit})`;fam.append(o);}
  const langs=EDITION.code==='th'?[['th','ไทย'],['en','English']]:[['en','English']];
  for(const [v,label] of langs){const o=document.createElement('option');o.value=v;o.textContent=label;$('language').append(o);}
  $('language').value=lang;$('diagnostics').hidden=!FIXTURES.diagnostics.length;
  try{$('resume').hidden=!localStorage.getItem(key);}catch{$('resume').hidden=true;}
  localize();
  $('language').onchange=()=>{lang=$('language').value;localize();};
  $('start').onclick=()=>start(familyItems(fam.value));
  $('diagnostics').onclick=()=>start(FIXTURES.diagnostics.slice(0,5),true);
  $('resume').onclick=()=>{
    try{
      const raw=localStorage.getItem(key);const parsed=JSON.parse(raw);
      const ids=parsed.entries.map(e=>e.publicItem.itemId);
      const items=ids.map(id=>allItems().find(x=>x.publicItem.itemId===id));
      if(items.some(x=>!x))throw Error('fixture item missing');
      session=restoreSession(raw,{edition:EDITION.code,fixtureVersion:FIXTURES.fixtureVersion,items});
      diagnostic=false;savedRevision=session.revision;
      index=Math.max(0,session.entries.findIndex(e=>!e.attempts.length||e.attempts.at(-1).result!=='correct'));
      if(index<0)index=session.entries.length-1;
      show('quiz');render();
    }catch(e){$('storage-status').textContent='Saved QA session could not be restored: '+e.message;}
  };
  $('reset').onclick=()=>{$('reset-confirm').hidden=false;$('reset-cancel').focus();};
  $('reset-cancel').onclick=()=>{$('reset-confirm').hidden=true;$('reset').focus();};
  $('reset-yes').onclick=()=>{try{localStorage.removeItem(key);}catch{}session=null;savedRevision=undefined;
    $('resume').hidden=true;$('reset-confirm').hidden=true;$('storage-status').textContent='QA session reset.';show('home');};
  $('check').onclick=()=>{
    const e=session.entries[index];
    const input=e.publicItem.format==='numeric'?$('answer').value:selectedOption;
    try{
      const r=session.attempt(e.publicItem.itemId,input,{working:$('working').value});
      $('feedback').className=r.result;
      $('feedback').textContent=t(r.result)+(r.hint?'\n'+r.hint:'')+(r.solution?'\n'+r.solution:'');
      $('retry').hidden=r.result==='correct';$('next').hidden=false;
      $('next').textContent=index===session.entries.length-1?t('results'):t('next');
      persist();$('next').focus();
    }catch(err){$('feedback').className='invalid';$('feedback').textContent=err.message;}
  };
  $('hint').onclick=()=>{const e=session.entries[index];$('feedback').textContent=e.privateItem.hint;};
  $('solution').onclick=()=>{const e=session.entries[index];const r=session.reveal(e.publicItem.itemId);
    $('feedback').textContent=r.solution;};
  $('retry').onclick=()=>render();
  $('next').onclick=()=>{if(index>=session.entries.length-1)results();else{index++;render();}};
  $('pause').onclick=()=>{if(persist()){$('storage-status').textContent=t('paused');$('resume').hidden=false;show('home');}};
  $('back').onclick=()=>show('home');
  $('revise').onclick=()=>{
    const ids=new Set(session.revisionQueue().map(x=>x.itemId));
    start(session.entries.filter(e=>ids.has(e.publicItem.itemId))
      .map(e=>({publicItem:e.publicItem,privateItem:e.privateItem})),diagnostic);
  };
}
init();
