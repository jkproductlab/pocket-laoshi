// PL-APP-003 SG — calibrated synthetic Percentage+Algebra QA practice UI.
// Separate QA storage/ink namespaces from PL-APP-002 and learner data;
// reuses shared working pad + voice tutor. Tier labels are internal
// calibration labels only. Browser/device verification pending.
import {createSession,restore,saveSession,resetSession,qaStorageKey,
  QA_INK_PACK} from './pl-app-003-adapter.mjs';
import {OBJECTIVES,tierLabel} from './pl-app-003-calibration.mjs';
import {mountWorkingPad} from '../../shared/working-pad-ui.mjs';
import {padKey,listSavedInk,deleteSavedInk} from '../../shared/working-pad.mjs';
import {createVoiceTutor} from '../../shared/voice.mjs';

export function qaInkKey(pathname,sessionId,itemId){
  return padKey(pathname,QA_INK_PACK,sessionId,itemId,1);}
export function listQaInk(storage,pathname){
  return listSavedInk(storage,pathname,QA_INK_PACK);}
export function deleteQaInk(storage,pathname,sessionId=null){
  let rows;try{rows=listQaInk(storage,pathname);}
  catch{return {ok:false,deleted:0,failed:0};}
  const targets=sessionId?rows.filter(r=>r.context===sessionId):rows;
  let deleted=0,failed=0;
  for(const row of targets){
    let ok=false;
    try{ok=deleteSavedInk(storage,pathname,QA_INK_PACK,row,()=>false);}catch{ok=false;}
    if(ok)deleted++;else failed++;}
  return {ok:failed===0,deleted,failed};}
function savedSessionId(snapshot){
  try{const id=JSON.parse(snapshot)?.sessionId;
    return typeof id==='string'&&id?id:null;}catch{return null;}}

export function mountCalibratedQA({document,storage,pathname,synth,Utterance,
  events,mountPad=mountWorkingPad}={}){
  const $=id=>document.getElementById(id);
  const home=$('home'),practiceBtn=$('practice');
  if(!home||!practiceBtn||!practiceBtn.parentNode)return null;
  const existing=$('pl-app-003');
  if(existing?.__qaHandle)return existing.__qaHandle;
  if(existing)return null;
  const key=qaStorageKey(pathname);
  const el=(tag,props={},children=[])=>{
    const node=document.createElement(tag);
    for(const [k,v] of Object.entries(props)){
      if(k==='text')node.textContent=v;
      else if(k==='class')node.className=v;
      else if(k.startsWith('on'))node.addEventListener(k.slice(2),v);
      else node.setAttribute(k,v);}
    for(const child of [].concat(children))if(child)node.append(child);
    return node;};
  let session=null,snapshot=null,view='setup',qaOpen=false,marked=false,
    hintVisible=false,legacyHidden=null,pendingConfirm=null;
  const status=el('p',{role:'status',class:'note',id:'qa003-status'});
  const seedInput=el('input',{id:'qa003-seed',autocomplete:'off',maxlength:'64',
    placeholder:'Seed (same seed replays the same questions)'});
  const modeSelect=el('select',{id:'qa003-mode'},[
    el('option',{value:'mixed',text:'Mixed calibrated — Basic/Standard/PSLE Challenge (30/50/20)'}),
    el('option',{value:'basic',text:'Basic only'}),
    el('option',{value:'standard',text:'Standard only'}),
    el('option',{value:'challenge',text:'PSLE Challenge only'}),
    el('option',{value:'percentage',text:'Percentage only (mixed tiers)'}),
    el('option',{value:'algebra',text:'Algebra only (mixed tiers)'}),
    ...OBJECTIVES.map(o=>el('option',{value:'objective:'+o.id,
      text:o.label+' (mixed tiers)'})),
  ]);modeSelect.value='mixed';
  const countSelect=el('select',{id:'qa003-count'},
    [7,14,21,28].map(n=>el('option',{value:String(n),text:n+' questions'})));
  countSelect.value='14';
  const resumeBtn=el('button',{type:'button',class:'secondary',
    text:'Resume saved calibrated practice',hidden:'',onclick:resume});
  const confirmText=el('p',{id:'qa003-confirm-text'});
  const confirmBox=el('div',{id:'qa003-confirm',hidden:'',role:'group',
    'aria-labelledby':'qa003-confirm-text'},[confirmText,
    el('div',{class:'actions'},[
      el('button',{type:'button',class:'secondary',text:'Cancel',
        onclick:()=>{pendingConfirm=null;confirmBox.hidden=true;
          status.textContent='Cancelled. Nothing was changed.';}}),
      el('button',{type:'button',text:'Confirm',onclick:runConfirm})])]);
  const setup=el('div',{},[
    el('p',{class:'note',text:'Synthetic QA only (PL-APP-003). Basic / Standard / '+
      'PSLE Challenge are internal calibration labels, not official levels. '+
      'Nothing here affects missions, points, history or revision schedule. '+
      'Browser verification pending.'}),
    el('label',{for:'qa003-seed',text:'Seed'}),seedInput,
    el('label',{for:'qa003-mode',text:'Practice set'}),modeSelect,
    el('label',{for:'qa003-count',text:'Length'}),countSelect,
    el('div',{class:'actions'},[
      el('button',{type:'button',text:'Start calibrated practice',
        onclick:requestStart}),
      resumeBtn,
      el('button',{type:'button',class:'secondary',
        text:'Reset saved calibrated practice',onclick:requestReset}),
      el('button',{type:'button',class:'secondary',
        text:'Delete saved QA drawings',onclick:requestCleanup}),
      el('button',{type:'button',class:'secondary',text:'Back',onclick:close}),
    ]),confirmBox]);
  const progress=el('div',{role:'status'});
  const meta=el('p',{class:'note'});
  const question=el('h2',{tabindex:'-1',id:'qa003-question'});
  const answerInput=el('input',{id:'qa003-answer',autocomplete:'off',maxlength:'256'});
  const workingInput=el('textarea',{id:'qa003-working',maxlength:'10000'});
  const padHost=el('div',{id:'qa003-working-pad',hidden:''});
  const feedback=el('div',{role:'status',id:'qa003-feedback'});
  const hintBtn=el('button',{type:'button',class:'secondary',text:'Show hint',
    onclick:showHint});
  const revealBtn=el('button',{type:'button',class:'secondary',
    text:'Show solution',onclick:reveal,hidden:''});
  const nextBtn=el('button',{type:'button',text:'Next question',
    onclick:next,hidden:''});
  const checkBtn=el('button',{type:'button',text:'Check answer',onclick:check});
  const voiceStatus=el('p',{role:'status',id:'qa003-voice-status',class:'note',
    text:'Optional read-aloud. Device-local voices only.'});
  const listenBtn=el('button',{type:'button',class:'secondary',text:'▶ Listen',
    onclick:()=>requestVoice('question')});
  const voiceHintBtn=el('button',{type:'button',class:'secondary',
    text:'Read hint',onclick:()=>requestVoice('hint')});
  const voiceSolutionBtn=el('button',{type:'button',class:'secondary',
    text:'Read solution',onclick:()=>requestVoice('solution')});
  const voiceStopBtn=el('button',{type:'button',class:'secondary',text:'Stop',
    onclick:()=>voiceTutor.stop()});
  const quiz=el('div',{hidden:''},[progress,meta,question,
    el('fieldset',{id:'qa003-voice-panel'},[el('legend',{text:'Voice tutor'}),
      el('div',{class:'actions'},[listenBtn,voiceHintBtn,voiceSolutionBtn,voiceStopBtn]),
      voiceStatus]),
    el('label',{for:'qa003-answer',
      text:'Your final answer (include the unit if asked, e.g. 25% or $300; simplify expressions like 5x + 3)'}),
    answerInput,
    el('label',{for:'qa003-working',
      text:'Working (synthetic draft, manual review only — never auto-marked)'}),
    workingInput,padHost,
    el('div',{class:'actions'},[checkBtn,hintBtn,revealBtn,nextBtn]),
    feedback,
    el('div',{class:'actions'},[
      el('button',{type:'button',class:'secondary',text:'Pause & save',onclick:pause}),
      el('button',{type:'button',class:'secondary',text:'Revise mistakes',onclick:revise}),
      el('button',{type:'button',class:'secondary',text:'Finish',onclick:finish}),
      el('button',{type:'button',class:'secondary',text:'Exit calibrated practice',onclick:close}),
    ])]);
  const review=el('div',{});
  const results=el('div',{hidden:''},[
    el('h2',{tabindex:'-1',text:'Calibrated practice results'}),review,
    el('div',{class:'actions'},[
      el('button',{type:'button',class:'secondary',text:'Revise mistakes',onclick:revise}),
      el('button',{type:'button',class:'secondary',text:'Back to setup',onclick:showSetup}),
      el('button',{type:'button',class:'secondary',text:'Back',onclick:close}),
    ])]);
  const heading=el('h2',{tabindex:'-1',text:'Calibrated Percentage + Algebra practice'});
  const section=el('section',{id:'pl-app-003',hidden:'',
    'aria-label':'Calibrated synthetic practice'},[heading,status,setup,quiz,results]);
  home.parentNode.append(section);
  const entry=el('button',{type:'button',class:'secondary',id:'qa003-entry',
    'aria-expanded':'false',
    text:'Calibrated Percentage + Algebra (PL-APP-003)',onclick:open});
  practiceBtn.parentNode.append(entry);
  const pad=mountPad(padHost,{language:()=>'en',storage:()=>storage,
    allowEdit:()=>qaOpen&&view==='quiz'});
  let voiceState='idle';
  const voiceTutor=createVoiceTutor({
    synth:synth??globalThis.speechSynthesis,
    Utterance:Utterance??globalThis.SpeechSynthesisUtterance,
    onStatus:state=>{voiceState=state;refreshVoice();}});
  function voicePermission(){
    return {practice:qaOpen&&view==='quiz',marked,hintVisible:!marked&&hintVisible};}
  function refreshVoice(){
    const messages={idle:'Optional read-aloud. Device-local voices only.',
      preparing:'Preparing voice…',speaking:'Reading aloud…',
      unsupported:'Speech is unavailable on this browser. Use the written text.',
      'no-voice':'No matching local English voice. You can keep reading.',
      'no-content':'No text to read.',error:'Unable to speak. Use the written text.'};
    voiceStatus.textContent=!voiceTutor.supported?messages.unsupported
      :(messages[voiceState]||messages.idle);
    const p=voicePermission();
    listenBtn.disabled=!voiceTutor.supported||!p.practice;
    voiceHintBtn.disabled=!voiceTutor.supported||!p.practice||marked||!hintVisible;
    voiceSolutionBtn.disabled=!voiceTutor.supported||!p.practice||!marked;
    voiceStopBtn.disabled=!['speaking','preparing'].includes(voiceState);}
  function requestVoice(kind){
    const item=current();if(!item)return;
    const text=kind==='question'?item.publicItem.stem
      :kind==='hint'?item.privateItem.hint:feedback.textContent;
    voiceTutor.speak(text,'en-SG',voicePermission(),kind);}
  const eventTarget=events??globalThis;
  eventTarget.addEventListener?.('storage',e=>{
    if(!e||e.key!==key||e.newValue===snapshot)return;
    resumeBtn.hidden=!e.newValue;
    if(qaOpen)status.textContent='Saved calibrated practice changed in another tab. '+
      'Your current progress will not overwrite it.';});
  eventTarget.addEventListener?.('pagehide',()=>{
    if(qaOpen&&view==='quiz'&&session){saveDraft();persist({quiet:true});}});

  function show(nextView){view=nextView;
    setup.hidden=view!=='setup';quiz.hidden=view!=='quiz';
    results.hidden=view!=='results';
    if(view!=='quiz')pad.bind(null);refreshVoice();}
  function readSaved(){try{return {ok:true,value:storage.getItem(key)};}
    catch{return {ok:false,value:null};}}
  function refreshResume(){const read=readSaved();
    if(!read.ok){resumeBtn.hidden=true;
      status.textContent='QA storage is unavailable. Saved practice cannot be checked.';
      return null;}
    snapshot=read.value;resumeBtn.hidden=!snapshot;return snapshot;}
  function open(){if(qaOpen)return;voiceTutor.stop();
    legacyHidden=home.hidden;home.hidden=true;
    qaOpen=true;section.hidden=false;entry.setAttribute('aria-expanded','true');
    showSetup();heading.focus?.();}
  function close(){if(!qaOpen)return;
    if(view==='quiz'&&session){saveDraft();
      if(!persist()){status.textContent='Practice could not be saved, so it stays open.';
        return;}}
    voiceTutor.stop();pad.bind(null);
    qaOpen=false;section.hidden=true;entry.setAttribute('aria-expanded','false');
    if(legacyHidden!==null)home.hidden=legacyHidden;legacyHidden=null;
    entry.focus?.();}
  function showSetup(){voiceTutor.stop();show('setup');
    const saved=refreshResume();
    if(saved)status.textContent='A saved calibrated practice is available to resume.';}
  function askConfirm(action,expected,text){
    pendingConfirm={action,expected};confirmText.textContent=text;
    confirmBox.hidden=false;}
  function runConfirm(){if(!pendingConfirm)return;
    const {action,expected}=pendingConfirm;pendingConfirm=null;confirmBox.hidden=true;
    if(action==='replace')startNew(expected);
    else if(action==='reset')doReset(expected);
    else if(action==='cleanup')doCleanup();}
  function requestStart(){const read=readSaved();
    if(!read.ok){status.textContent='QA storage is unavailable. Nothing was started.';return;}
    if(read.value!==null){askConfirm('replace',read.value,
      'Start a new calibrated practice? This replaces the saved practice and '+
      'deletes its QA drawings. Learner progress is not affected.');return;}
    startNew(null);}
  function fallbackNote(){
    const fb=session.selectionMeta.fallback;
    return fb.length?' Note: '+fb.length+' question(s) used a neighbouring tier '+
      'because the requested tier slice was exhausted ('+
      fb.map(f=>tierLabel(f.requestedTier)+' → '+tierLabel(f.usedTier)).join(', ')+').':'';}
  function startNew(expected){
    let next;try{next=createSession({seed:seedInput.value||undefined,
      mode:modeSelect.value,count:Number(countSelect.value)});}
    catch(e){status.textContent='Could not start practice: '+e.message;return;}
    const res=saveSession(storage,key,next,expected);
    if(!res.ok){status.textContent=res.conflict
      ?'Saved practice changed in another tab. Nothing was replaced.'
      :'Practice could not be saved, so it was not started.';refreshResume();return;}
    const oldId=expected?savedSessionId(expected):null;
    session=next;snapshot=res.snapshot;
    if(oldId)deleteQaInk(storage,pathname,oldId);
    status.textContent='Seed “'+session.seed+'” — same seed replays these exact questions.'+fallbackNote();
    show('quiz');render();}
  function resume(){const read=readSaved();
    if(!read.ok){status.textContent='QA storage is unavailable.';return;}
    if(!read.value){status.textContent='No saved calibrated practice found.';
      refreshResume();return;}
    try{session=restore(read.value);}
    catch(e){status.textContent='Saved practice cannot be resumed: '+e.message+
      ' It was left unchanged; reset it to start again.';return;}
    snapshot=read.value;
    status.textContent='Seed “'+session.seed+'” — same seed replays these exact questions.'+fallbackNote();
    if(session.atEnd()){finish();return;}
    show('quiz');render();}
  function requestReset(){const read=readSaved();
    if(!read.ok){status.textContent='QA storage is unavailable. Nothing was reset.';return;}
    if(read.value===null){status.textContent='No saved calibrated practice to reset.';
      refreshResume();return;}
    askConfirm('reset',read.value,'Reset the saved calibrated practice and its '+
      'QA drawings? Learner progress is not affected.');}
  function doReset(expected){
    const res=resetSession(storage,key,expected);
    if(!res.ok){status.textContent=res.conflict
      ?'Saved practice changed in another tab. Nothing was reset.'
      :'Reset could not be verified. Nothing was changed.';refreshResume();return;}
    const oldId=savedSessionId(expected);
    if(session&&session.sessionId===oldId)session=null;
    snapshot=null;
    const ink=oldId?deleteQaInk(storage,pathname,oldId):{ok:true};
    refreshResume();
    status.textContent=ink.ok?'Saved calibrated practice and its QA drawings reset.'
      :'Saved practice reset, but some QA drawings could not be deleted.';}
  function requestCleanup(){
    if(pad.pendingCount){status.textContent='Some QA drawings are not saved yet.';return;}
    let rows;try{rows=listQaInk(storage,pathname);}
    catch{status.textContent='QA drawing storage is unavailable.';return;}
    if(!rows.length){status.textContent='No saved QA drawings for this page.';return;}
    askConfirm('cleanup',null,'Delete '+rows.length+' saved QA drawing(s) for '+
      'this page? Learner drawings are not affected.');}
  function doCleanup(){const res=deleteQaInk(storage,pathname);
    status.textContent=res.ok?'Deleted '+res.deleted+' saved QA drawing(s).'
      :'Deleted '+res.deleted+'; '+res.failed+' could not be deleted.';}
  function current(){if(!session)return null;
    const queue=session.currentQueue(),idx=session.currentIndex();
    if(idx>=queue.length)return null;
    return session.entries.find(e=>e.publicItem.itemId===queue[idx])??null;}
  function persist({quiet=false}={}){
    const res=saveSession(storage,key,session,snapshot);
    if(res.ok){snapshot=res.snapshot;return true;}
    if(!quiet)status.textContent=res.conflict
      ?'Saved practice changed in another tab; your progress was not overwritten.'
      :'Practice could not be saved.';
    return false;}
  function saveDraft(){const item=current();if(!item)return;
    try{session.setDraft(item.publicItem.itemId,answerInput.value,workingInput.value);}
    catch{}}
  function render(){const item=current();
    if(!item){finish();return;}
    marked=item.attempts.length>0&&
      item.attempts.at(-1).result==='correct';
    hintVisible=session.hintItemId===item.publicItem.itemId;
    const queue=session.currentQueue();
    progress.textContent=(session.view==='revision'?'Revision — ':'')+
      'Question '+(session.currentIndex()+1)+' of '+queue.length;
    const cal=item.publicItem.calibration;
    meta.textContent=tierLabel(item.tier)+' · '+cal.objectiveLabel+
      ' · internal calibration label';
    question.textContent=item.publicItem.stem;
    const draft=session.drafts[item.publicItem.itemId];
    answerInput.value=draft?.answer??'';workingInput.value=draft?.working??'';
    feedback.textContent=hintVisible?item.privateItem.hint:'';
    revealBtn.hidden=!item.attempts.length;
    nextBtn.hidden=true;checkBtn.hidden=false;hintBtn.hidden=false;
    padHost.hidden=false;
    pad.bind(qaInkKey(pathname,session.sessionId,item.publicItem.itemId));
    refreshVoice();question.focus?.();}
  function check(){const item=current();if(!item)return;
    let out;try{out=session.attempt(item.publicItem.itemId,
      answerInput.value,workingInput.value||undefined);}
    catch(e){status.textContent=e.message;return;}
    marked=true;hintVisible=false;
    feedback.textContent=out.feedback+
      (out.solution?' '+out.solution+' Approach: '+out.approach:'')+
      (out.hint?' Hint: '+out.hint:'');
    revealBtn.hidden=false;nextBtn.hidden=false;
    persist({quiet:true});refreshVoice();}
  function showHint(){const item=current();if(!item)return;
    session.hintItemId=item.publicItem.itemId;hintVisible=true;
    feedback.textContent=item.privateItem.hint;
    persist({quiet:true});refreshVoice();}
  function reveal(){const item=current();if(!item)return;
    try{const out=session.reveal(item.publicItem.itemId);
      feedback.textContent='Answer: '+out.answer+'. '+out.solution+
        ' Approach: '+out.approach;marked=true;}
    catch(e){status.textContent=e.message;return;}
    persist({quiet:true});refreshVoice();}
  function next(){saveDraft();
    session.setPosition(session.currentIndex()+1);
    persist({quiet:true});
    if(session.atEnd()){finish();return;}render();}
  function pause(){saveDraft();
    if(persist()){status.textContent='Saved. You can resume this practice later.';
      showSetup();}}
  function revise(){if(!session)return;saveDraft();
    const queue=session.startRevision();
    if(!queue){status.textContent='No mistakes to revise.';return;}
    persist({quiet:true});show('quiz');render();}
  function finish(){if(!session)return;voiceTutor.stop();show('results');
    const outcomes=session.outcomes();
    const correct=outcomes.filter(o=>o==='correct').length;
    const tiers=session.selectionMeta.actualTierCounts;
    review.textContent='Correct: '+correct+' of '+outcomes.length+
      '. Tiers: Basic '+tiers.basic+', Standard '+tiers.standard+
      ', PSLE Challenge '+tiers.challenge+'.'+fallbackNote()+' '+
      session.entries.map((e,i)=>(i+1)+'. '+tierLabel(e.tier)+' — '+
        e.publicItem.calibration.objectiveLabel+': '+outcomes[i]).join(' ');}
  refreshResume();refreshVoice();
  const handle={section,entry,get session(){return session;},
    get snapshot(){return snapshot;},open,close};
  section.__qaHandle=handle;
  return handle;
}
// Auto-mount in the browser preview only (not under Node tests).
if(typeof document!=='undefined'&&typeof localStorage!=='undefined'&&
   document.getElementById?.('home')){
  mountCalibratedQA({document,storage:localStorage,
    pathname:globalThis.location?.pathname??'/'});}
