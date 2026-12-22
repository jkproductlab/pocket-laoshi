// PL-APP-002 SG — isolated synthetic QA practice mode inside the existing SG
// preview app flow. Entry button is injected into the Learn tab actions; the
// QA section reuses the app's existing styles/header/nav, the shared visual
// working pad and the shared voice-tutor hooks. QA state lives only in the
// adapter's QA-namespaced slot plus a path-scoped QA-only ink namespace;
// learner pad/voice/history/missions/points are unchanged and working is
// never auto-marked.
// Synthetic/formative only — not a learner record, not an exam, no personal
// data. Browser/device/screen-reader verification is still pending; the
// fake-DOM harness in tests is not browser evidence.
import {createSession,restore,saveSession,resetSession,qaStorageKey,listFamilies,
  feedbackFor,QA_INK_PACK} from './pl-app-002-adapter.mjs';
import {mountWorkingPad} from '../../shared/working-pad-ui.mjs';
import {padKey,loadPad,listSavedInk,deleteSavedInk} from '../../shared/working-pad.mjs';
import {createVoiceTutor} from '../../shared/voice.mjs';

// Path-scoped QA-only ink namespace: same padKey shape as the learner pad but
// a distinct pack, so list/cleanup can never see or delete learner drawings.
export function qaInkKey(pathname,sessionId,itemId){
  return padKey(pathname,QA_INK_PACK,sessionId,itemId,1);
}
export function listQaInk(storage,pathname){
  return listSavedInk(storage,pathname,QA_INK_PACK);
}
// Delete QA ink rows (all, or one session's). Each deletion is exact-row
// verified by deleteSavedInk; returns counts so callers never claim a
// cleanup that did not happen.
export function deleteQaInk(storage,pathname,sessionId=null){
  let rows;
  try{rows=listQaInk(storage,pathname);}catch{return {ok:false,deleted:0,failed:0};}
  const targets=sessionId?rows.filter(r=>r.context===sessionId):rows;
  let deleted=0,failed=0;
  for(const row of targets){
    let ok=false;
    try{ok=deleteSavedInk(storage,pathname,QA_INK_PACK,row,()=>false);}catch{ok=false;}
    if(ok)deleted++;else failed++;
  }
  return {ok:failed===0,deleted,failed};
}
function savedSessionId(snapshot){
  try{const id=JSON.parse(snapshot)?.sessionId;
    return typeof id==='string'&&id?id:null;}catch{return null;}
}

export function mountQA({document,storage,pathname,synth,Utterance,events,
  mountPad=mountWorkingPad,observerFactory,schedule,cancelSchedule}={}){
  const $=id=>document.getElementById(id);
  const home=$('home'),practiceBtn=$('practice');
  if(!home||!practiceBtn||!practiceBtn.parentNode)return null;
  // Idempotent mount: a second script execution must not duplicate the QA
  // section or entry button.
  const existing=$('pl-app-002');
  if(existing?.__qaHandle)return existing.__qaHandle;
  if(existing)return null;
  const key=qaStorageKey(pathname);
  const el=(tag,props={},children=[])=>{
    const node=document.createElement(tag);
    for(const [k,v] of Object.entries(props)){
      if(k==='text')node.textContent=v;
      else if(k==='class')node.className=v;
      else if(k.startsWith('on'))node.addEventListener(k.slice(2),v);
      else node.setAttribute(k,v);
    }
    for(const child of [].concat(children))if(child)node.append(child);
    return node;
  };

  let session=null,snapshot=null,view='setup',qaOpen=false,externalChange=false;
  let pendingConfirm=null,marked=false,hintVisible=false,lastQaFocus=null;
  let legacyIntended=null,draftTimer=null;
  const setTimer=schedule??((fn,ms)=>setTimeout(fn,ms));
  const clearTimer=cancelSchedule??(id=>clearTimeout(id));

  const status=el('p',{role:'status',class:'note',id:'qa002-status'});
  const seedInput=el('input',{id:'qa002-seed',autocomplete:'off',maxlength:'64',
    placeholder:'Seed (same seed replays the same questions)'});
  const modeSelect=el('select',{id:'qa002-mode'},[
    el('option',{value:'mixed',text:'Mixed — all SG families & subtopics'}),
    ...listFamilies().map(f=>el('option',{value:'family:'+f.familyId,
      text:f.topic+' ('+f.subtopics.join(', ')+')'})),
  ]);
  modeSelect.value='mixed';
  const countSelect=el('select',{id:'qa002-count'},
    [7,14,21,28].map(n=>el('option',{value:String(n),text:n+' questions'})));
  countSelect.value='14';
  const resumeBtn=el('button',{type:'button',class:'secondary',
    text:'Resume saved QA practice',hidden:''});
  const startBtn=el('button',{type:'button',text:'Start QA practice',
    onclick:()=>requestStart(startBtn)});
  const resetBtn=el('button',{type:'button',class:'secondary',
    text:'Reset saved QA practice',onclick:()=>requestReset(resetBtn)});
  const cleanupBtn=el('button',{type:'button',class:'secondary',
    text:'Delete saved QA drawings',onclick:()=>requestCleanup(cleanupBtn)});
  const confirmText=el('p',{id:'qa002-confirm-text'});
  const confirmYes=el('button',{type:'button',text:'Confirm',onclick:runConfirm});
  const confirmNo=el('button',{type:'button',class:'secondary',text:'Cancel',
    onclick:cancelConfirm});
  const confirmBox=el('div',{id:'qa002-confirm',hidden:'',role:'group',
    'aria-labelledby':'qa002-confirm-text'},[
    confirmText,el('div',{class:'actions'},[confirmNo,confirmYes])]);
  const setup=el('div',{},[
    el('p',{class:'note',text:'Synthetic QA only (PL-APP-002). Answers are formative, '+
      'nothing here affects missions, points, history or revision schedule. '+
      'Browser verification pending.'}),
    el('label',{for:'qa002-seed',text:'Seed'}),seedInput,
    el('label',{for:'qa002-mode',text:'Practice set'}),modeSelect,
    el('label',{for:'qa002-count',text:'Length'}),countSelect,
    el('div',{class:'actions'},[
      startBtn,resumeBtn,resetBtn,cleanupBtn,
      el('button',{type:'button',class:'secondary',text:'Back',onclick:close}),
    ]),
    confirmBox,
  ]);
  resumeBtn.addEventListener('click',resume);

  const progress=el('div',{role:'status'});
  const question=el('h2',{tabindex:'-1',id:'qa002-question'});
  const meta=el('p',{class:'note'});
  const answerInput=el('input',{id:'qa002-answer',autocomplete:'off',maxlength:'256',
    inputmode:'numeric'});
  const workingInput=el('textarea',{id:'qa002-working',maxlength:'10000'});
  const padHost=el('div',{id:'qa002-working-pad',hidden:''});
  const feedback=el('div',{role:'status',id:'qa002-feedback'});
  const hintBtn=el('button',{type:'button',class:'secondary',text:'Show hint',onclick:showHint});
  const revealBtn=el('button',{type:'button',class:'secondary',text:'Show solution',
    onclick:reveal,hidden:''});
  const nextBtn=el('button',{type:'button',text:'Next question',onclick:next,hidden:''});
  const checkBtn=el('button',{type:'button',text:'Check answer',onclick:check});
  const voiceStatus=el('p',{role:'status',id:'qa002-voice-status',class:'note'});
  const listenBtn=el('button',{type:'button',class:'secondary',text:'▶ Listen',
    onclick:()=>requestVoice('question')});
  const voiceHintBtn=el('button',{type:'button',class:'secondary',text:'Read hint',
    onclick:()=>requestVoice('hint')});
  const voiceSolutionBtn=el('button',{type:'button',class:'secondary',text:'Read solution',
    onclick:()=>requestVoice('solution')});
  const voiceStopBtn=el('button',{type:'button',class:'secondary',text:'Stop',
    onclick:stopSpeech});
  const voicePanel=el('fieldset',{id:'qa002-voice-panel'},[
    el('legend',{text:'Voice tutor'}),
    el('div',{class:'actions'},[listenBtn,voiceHintBtn,voiceSolutionBtn,voiceStopBtn]),
    voiceStatus,
  ]);
  const pauseBtn=el('button',{type:'button',class:'secondary',text:'Pause & save',onclick:pause});
  const reviseBtn=el('button',{type:'button',class:'secondary',text:'Revise mistakes',onclick:revise});
  const quiz=el('div',{hidden:''},[
    progress,meta,question,voicePanel,
    el('label',{for:'qa002-answer',text:'Your final answer (whole number, no unit)'}),
    answerInput,
    el('label',{for:'qa002-working',
      text:'Working (synthetic draft, manual review only — never auto-marked)'}),
    workingInput,padHost,
    el('div',{class:'actions'},[checkBtn,hintBtn,revealBtn,nextBtn]),
    feedback,
    el('div',{class:'actions'},[
      pauseBtn,reviseBtn,
      el('button',{type:'button',class:'secondary',text:'Finish',onclick:finish}),
      el('button',{type:'button',class:'secondary',text:'Exit QA practice',onclick:close}),
    ]),
  ]);
  const review=el('div',{});
  const resultsHeading=el('h2',{tabindex:'-1',text:'QA practice results'});
  const resultsReviseBtn=el('button',{type:'button',class:'secondary',
    text:'Revise mistakes',onclick:revise});
  const results=el('div',{hidden:''},[
    resultsHeading,review,
    el('div',{class:'actions'},[
      resultsReviseBtn,
      el('button',{type:'button',class:'secondary',text:'Back to setup',onclick:showSetup}),
      el('button',{type:'button',class:'secondary',text:'Back',onclick:close}),
    ]),
  ]);
  const heading=el('h2',{tabindex:'-1',text:'QA synthetic practice'});
  const section=el('section',{id:'pl-app-002',hidden:'','aria-label':'Synthetic QA practice'},[
    heading,status,setup,quiz,results]);
  home.parentNode.append(section);
  const entry=el('button',{type:'button',class:'secondary',id:'qa002-entry',
    'aria-expanded':'false',text:'QA synthetic practice (PL-APP-002)',onclick:open});
  practiceBtn.parentNode.append(entry);

  // Shared visual working pad, QA ink namespace only. Learner pad untouched.
  const pad=mountPad(padHost,{language:()=>'en',storage:()=>storage,
    allowEdit:()=>qaOpen&&view==='quiz'});
  // Shared voice tutor hooks (device-local voices, permission-gated like the
  // learner panel). stop() also cancels any legacy speech on QA entry.
  let voiceState='idle';
  const voiceTutor=createVoiceTutor({
    synth:synth??globalThis.speechSynthesis,
    Utterance:Utterance??globalThis.SpeechSynthesisUtterance,
    onStatus:state=>{voiceState=state;refreshVoice();}});
  function stopSpeech(){voiceTutor.stop();}
  function voicePermission(){
    return {practice:qaOpen&&view==='quiz',marked,hintVisible:!marked&&hintVisible};
  }
  function refreshVoice(){
    const messages={idle:'Optional read-aloud. Device-local voices only.',
      preparing:'Preparing voice…',speaking:'Reading aloud…',
      unsupported:'Speech is unavailable on this browser. Use the written text.',
      'no-voice':'No matching local English voice. You can keep reading.',
      'no-content':'No text to read.',error:'Unable to speak. Use the written text.'};
    voiceStatus.textContent=messages[voiceState]||messages.idle;
    const p=voicePermission();
    listenBtn.disabled=!voiceTutor.supported||!p.practice;
    voiceHintBtn.disabled=!voiceTutor.supported||!p.practice||marked||!hintVisible;
    voiceSolutionBtn.disabled=!voiceTutor.supported||!p.practice||!marked;
    voiceStopBtn.disabled=!['speaking','preparing'].includes(voiceState);
    if(!voiceTutor.supported)voiceStatus.textContent=messages.unsupported;
  }
  function requestVoice(kind){
    const entryItem=current();if(!entryItem)return;
    const text=kind==='question'?entryItem.publicItem.stem
      :kind==='hint'?entryItem.privateItem.hint:feedback.textContent;
    voiceTutor.speak(text,'en-SG',voicePermission(),kind);
  }

  // --- screen ownership vs the legacy app ---
  // Legacy async boot/recovery and its storage-event handler unhide
  // home/quiz/results (and boot notices) without knowing QA is open. While
  // QA owns the screen we record the legacy intended visibility, keep those
  // screens hidden, pull focus back into QA, and restore the exact legacy
  // screen (with its drafts untouched) on exit.
  const legacyIds=['home','quiz','results','notice','retry-load','install-app',
    'offline-warning'];
  const legacyEls=()=>legacyIds.map(id=>$(id)).filter(Boolean);
  const legacyScreenIds=['home','quiz','results'];
  function syncLegacyVisibility(){
    if(!qaOpen||!legacyIntended)return;
    for(const node of legacyEls()){
      if(!node.hidden){
        // Exactly one legacy screen is intended at a time; boot notices are
        // independent. Record the latest intended screen, keep all hidden.
        if(legacyScreenIds.includes(node.id))
          for(const id of legacyScreenIds)legacyIntended[id]=id!==node.id;
        else legacyIntended[node.id]=false;
        node.hidden=true;
      }
    }
  }
  const Observer=observerFactory??globalThis.MutationObserver;
  let observer=null;
  if(typeof Observer==='function'){
    observer=new Observer(syncLegacyVisibility);
    for(const node of legacyEls())
      observer.observe(node,{attributes:true,attributeFilter:['hidden']});
  }
  function inside(node,ancestor){
    for(let n=node;n;n=n.parentNode)if(n===ancestor)return true;
    return false;
  }
  document.addEventListener?.('focusin',e=>{
    if(!qaOpen)return;
    if(inside(e.target,section))lastQaFocus=e.target;
    else (lastQaFocus??heading).focus?.();
  });
  const eventTarget=events??globalThis;
  eventTarget.addEventListener?.('storage',e=>{
    if(!e||e.key!==key)return;
    if(e.newValue===snapshot)return;
    externalChange=true;
    resumeBtn.hidden=!e.newValue;
    if(qaOpen)status.textContent='Saved QA practice changed in another tab. '+
      'Your current QA progress will not overwrite it — resume, replace or '+
      'reset explicitly to continue saving.';
  });
  const flushDraft=()=>{
    stopSpeech();
    if(qaOpen&&view==='quiz'&&session){saveDraft();persist({quiet:true});}
  };
  eventTarget.addEventListener?.('pagehide',flushDraft);
  document.addEventListener?.('visibilitychange',()=>{
    if(document.hidden)flushDraft();
  });

  function show(nextView){
    view=nextView;
    setup.hidden=view!=='setup';quiz.hidden=view!=='quiz';results.hidden=view!=='results';
    if(view!=='quiz')pad.bind(null);
    refreshVoice();
  }
  function readSaved(){
    try{return {ok:true,value:storage.getItem(key)};}
    catch{return {ok:false,value:null};}
  }
  function refreshResume(){
    const read=readSaved();
    if(!read.ok){
      resumeBtn.hidden=true;
      status.textContent='QA storage is unavailable. Saved QA practice cannot be checked.';
      return null;
    }
    snapshot=read.value;externalChange=false;
    resumeBtn.hidden=!snapshot;
    return snapshot;
  }
  function open(){
    if(qaOpen)return;
    stopSpeech(); // cancels legacy speech too; learner voice state untouched
    legacyIntended={};
    for(const node of legacyEls()){legacyIntended[node.id]=node.hidden;node.hidden=true;}
    qaOpen=true;section.hidden=false;entry.setAttribute('aria-expanded','true');
    showSetup();
    heading.focus?.();lastQaFocus=heading;
  }
  function close(){
    if(!qaOpen)return;
    if(view==='quiz'&&session){
      saveDraft();
      if(!persist()){
        status.textContent='QA practice could not be saved, so it stays open. '+
          'Retry Pause & save, or resolve the saved copy first.';
        return;
      }
    }
    stopSpeech();pad.bind(null);cancelConfirm({silent:true});
    qaOpen=false;section.hidden=true;entry.setAttribute('aria-expanded','false');
    if(legacyIntended)for(const node of legacyEls())
      node.hidden=legacyIntended[node.id]??node.hidden;
    legacyIntended=null;
    entry.focus?.();
  }
  function showSetup(){
    stopSpeech();show('setup');
    const saved=refreshResume();
    if(saved)status.textContent='A saved QA practice is available to resume.';
    else if(saved===null&&!status.textContent.includes('unavailable'))
      status.textContent='';
  }

  // --- explicit confirm/cancel for replace, reset and ink cleanup ---
  function askConfirm(action,expected,text,yesText,returnFocus){
    pendingConfirm={action,expected,returnFocus};
    confirmText.textContent=text;confirmYes.textContent=yesText;
    confirmBox.hidden=false;confirmNo.focus?.();
  }
  function cancelConfirm({silent=false}={}){
    if(!pendingConfirm){confirmBox.hidden=true;return;}
    const {returnFocus}=pendingConfirm;pendingConfirm=null;confirmBox.hidden=true;
    if(!silent){status.textContent='Cancelled. Nothing was changed.';
      returnFocus?.focus?.();}
  }
  function runConfirm(){
    if(!pendingConfirm)return;
    const {action,expected,returnFocus}=pendingConfirm;
    pendingConfirm=null;confirmBox.hidden=true;
    if(action==='replace')startNew(expected);
    else if(action==='reset')doReset(expected);
    else if(action==='cleanup')doCleanup();
    returnFocus?.focus?.();
  }
  function requestStart(returnFocus){
    const read=readSaved();
    if(!read.ok){
      status.textContent='QA storage is unavailable. Nothing was started or replaced.';
      return;
    }
    if(read.value!==null){
      askConfirm('replace',read.value,
        'Start a new QA practice? This replaces the saved QA practice and '+
        'deletes its saved QA drawings. Learner progress is not affected.',
        'Replace and start',returnFocus);
      return;
    }
    startNew(null);
  }
  function startNew(expected){
    const familyId=modeSelect.value.startsWith('family:')
      ?modeSelect.value.slice(7):null;
    let next;
    try{
      next=createSession({seed:seedInput.value||undefined,
        mode:familyId?'family':'mixed',familyId,count:Number(countSelect.value)});
    }catch(e){status.textContent='Could not start QA practice: '+e.message;return;}
    const res=saveSession(storage,key,next,expected);
    if(!res.ok){
      status.textContent=res.conflict
        ?'Saved QA practice changed in another tab. Nothing was replaced — '+
          'resume it, or start again to confirm replacing the current copy.'
        :'QA practice could not be saved, so it was not started. '+
          'Any saved QA practice is unchanged.';
      refreshResume();
      return;
    }
    const oldId=expected?savedSessionId(expected):null;
    session=next;snapshot=res.snapshot;externalChange=false;
    let inkNote='';
    if(oldId){
      const ink=deleteQaInk(storage,pathname,oldId);
      if(!ink.ok)inkNote=' Some saved QA drawings from the replaced practice '+
        'could not be deleted; use Delete saved QA drawings.';
    }
    status.textContent='Seed “'+session.seed+'” — same seed replays these exact questions.'+inkNote;
    show('quiz');render();
  }
  function resume(){
    const read=readSaved();
    if(!read.ok){
      status.textContent='QA storage is unavailable. Saved QA practice was not changed.';
      return;
    }
    if(!read.value){
      status.textContent='No saved QA practice found.';refreshResume();return;
    }
    let restored;
    try{restored=restore(read.value);}
    catch(e){
      status.textContent='Saved QA practice cannot be resumed: '+e.message+
        ' It was left unchanged; reset it to start again.';
      return;
    }
    session=restored;snapshot=read.value;externalChange=false;
    status.textContent='Seed “'+session.seed+'” — same seed replays these exact questions.';
    if(session.atEnd()){finish();return;}
    show('quiz');render();
  }
  function requestReset(returnFocus){
    const read=readSaved();
    if(!read.ok){
      status.textContent='QA storage is unavailable. Nothing was reset.';
      return;
    }
    if(read.value===null){
      status.textContent='No saved QA practice to reset.';refreshResume();return;
    }
    askConfirm('reset',read.value,
      'Reset the saved QA practice? This deletes the saved QA practice and '+
      'its saved QA drawings. Learner progress is not affected.',
      'Confirm reset',returnFocus);
  }
  function doReset(expected){
    const res=resetSession(storage,key,expected);
    if(!res.ok){
      status.textContent=res.conflict
        ?'Saved QA practice changed in another tab. Nothing was reset — '+
          'check the current copy before resetting again.'
        :'Reset could not be verified. Nothing was changed.';
      refreshResume();
      return;
    }
    const oldId=savedSessionId(expected);
    if(session&&session.sessionId===oldId)session=null;
    snapshot=null;externalChange=false;
    const ink=oldId?deleteQaInk(storage,pathname,oldId):{ok:true,deleted:0};
    refreshResume();
    status.textContent=ink.ok?'Saved QA practice and its QA drawings reset.'
      :'Saved QA practice reset, but some QA drawings could not be deleted; '+
        'use Delete saved QA drawings.';
  }
  function requestCleanup(returnFocus){
    if(pad.pendingCount){
      status.textContent='Some QA drawings are not saved yet. Retry saving '+
        'from the working pad before deleting saved QA drawings.';
      return;
    }
    let rows;
    try{rows=listQaInk(storage,pathname);}
    catch{status.textContent='QA drawing storage is unavailable. Nothing was deleted.';return;}
    if(!rows.length){status.textContent='No saved QA drawings for this page.';return;}
    askConfirm('cleanup',null,
      'Delete '+rows.length+' saved QA drawing(s) for this page? '+
      'Learner drawings are not affected.',
      'Delete QA drawings',returnFocus);
  }
  function doCleanup(){
    const ink=deleteQaInk(storage,pathname);
    status.textContent=ink.ok
      ?'Deleted '+ink.deleted+' saved QA drawing(s).'
      :'Deleted '+ink.deleted+' saved QA drawing(s); '+ink.failed+
        ' could not be deleted and remain saved.';
  }

  function persist({quiet=false}={}){
    if(!session)return false;
    if(externalChange){
      if(!quiet)status.textContent='Saved QA practice changed in another tab. '+
        'This progress was not saved over it — resume, replace or reset explicitly.';
      return false;
    }
    const res=saveSession(storage,key,session,snapshot);
    if(res.ok){snapshot=res.snapshot;return true;}
    if(res.conflict)externalChange=true;
    if(!quiet)status.textContent=res.conflict
      ?'Saved QA practice changed in another tab. This progress was not saved '+
        'over it — resume, replace or reset explicitly.'
      :'QA practice could not be saved. Keep this page open and retry.';
    return false;
  }
  function current(){
    if(!session||session.atEnd())return null;
    const id=session.currentQueue()[session.currentIndex()];
    return session.entries.find(e=>e.publicItem.itemId===id)??null;
  }
  function render(){
    const entryItem=current();
    if(!entryItem){finish();return;}
    stopSpeech();
    const p=entryItem.publicItem,queue=session.currentQueue(),
      cursor=session.currentIndex();
    progress.textContent='Question '+(cursor+1)+' of '+queue.length+
      (session.view==='revision'?' · revision':'');
    meta.textContent=p.topic+' · '+entryItem.subtopic+' · '+p.itemId;
    question.textContent=p.stem;
    const draft=session.drafts[p.itemId];
    answerInput.value=draft?.answer??'';workingInput.value=draft?.working??'';
    // Restore feedback/hint/reveal state exactly across pause/resume.
    marked=entryItem.attempts.length>0;
    hintVisible=session.hintItemId===p.itemId&&!marked;
    feedback.className='';feedback.textContent='';
    if(session.revealedItemId===p.itemId&&marked){
      feedback.textContent='Solution: '+entryItem.privateItem.solution+
        ' Answer: '+entryItem.privateItem.answer;
    }else if(marked){
      const last=entryItem.attempts.at(-1);
      feedback.className=last.result==='correct'?'correct':'incorrect';
      feedback.textContent=feedbackFor(last.result)+
        (last.result==='correct'
          ?'\nSolution: '+entryItem.privateItem.solution
          :'\nHint: '+entryItem.privateItem.hint);
    }else if(hintVisible){
      feedback.textContent='Hint: '+entryItem.privateItem.hint;
    }
    revealBtn.hidden=!marked;nextBtn.hidden=!marked;
    nextBtn.textContent=cursor===queue.length-1?'View results':'Next question';
    reviseBtn.hidden=session.view==='revision';
    pad.bind(qaInkKey(pathname,session.sessionId,p.itemId));
    refreshVoice();
    question.focus?.();lastQaFocus=question;
  }
  function saveDraft(){
    const entryItem=current();if(!entryItem)return;
    try{session.setDraft(entryItem.publicItem.itemId,
      answerInput.value,workingInput.value);}catch{/* bounded inputs */}
  }
  function queueDraftSave(){
    saveDraft();
    if(draftTimer!==null)clearTimer(draftTimer);
    draftTimer=setTimer(()=>{draftTimer=null;persist({quiet:true});},300);
  }
  answerInput.addEventListener('input',queueDraftSave);
  workingInput.addEventListener('input',queueDraftSave);
  function hasInk(entryItem){
    try{
      return loadPad(storage.getItem(
        qaInkKey(pathname,session.sessionId,entryItem.publicItem.itemId)))
        .strokes.length>0;
    }catch{return false;}
  }
  function check(){
    const entryItem=current();if(!entryItem)return;
    stopSpeech();
    let out;
    try{
      out=session.attempt(entryItem.publicItem.itemId,answerInput.value,
        workingInput.value||(hasInk(entryItem)?'[handwriting]':''));
    }catch(e){feedback.textContent=e.message;return;}
    marked=true;hintVisible=false;
    feedback.className=out.result==='correct'?'correct':'incorrect';
    feedback.textContent=out.feedback+(out.hint?'\nHint: '+out.hint:'')+
      (out.solution?'\nSolution: '+out.solution:'')+
      '\nWorking is for manual review only and was not auto-marked.';
    revealBtn.hidden=false;nextBtn.hidden=false;
    const queue=session.currentQueue();
    nextBtn.textContent=session.currentIndex()===queue.length-1
      ?'View results':'Next question';
    persist();refreshVoice();nextBtn.focus?.();
  }
  function showHint(){
    const entryItem=current();if(!entryItem||marked)return;
    stopSpeech();
    session.hintItemId=entryItem.publicItem.itemId;hintVisible=true;
    feedback.className='';
    feedback.textContent='Hint: '+entryItem.privateItem.hint;
    persist({quiet:true});refreshVoice();
  }
  function reveal(){
    const entryItem=current();if(!entryItem)return;
    stopSpeech();
    try{const r=session.reveal(entryItem.publicItem.itemId);
      feedback.className='';
      feedback.textContent='Solution: '+r.solution+' Answer: '+r.answer;
      persist({quiet:true});refreshVoice();}
    catch(e){feedback.textContent=e.message;}
  }
  function next(){
    if(!session)return;
    saveDraft();
    const queue=session.currentQueue(),cursor=session.currentIndex();
    session.setPosition(Math.min(cursor+1,queue.length));
    const saved=persist();
    if(session.atEnd()){finish();return;}
    render();
    if(!saved)status.textContent='QA practice could not be saved yet. '+
      'Keep this page open and retry Pause & save.';
  }
  function pause(){
    if(!session)return;
    saveDraft();
    if(!persist()){
      status.textContent='Pause could not be saved. QA practice stays open '+
        'at this exact question; nothing was overwritten.';
      return;
    }
    const queue=session.currentQueue(),cursor=session.currentIndex();
    showSetup();
    status.textContent='Paused and saved. Resume returns to question '+
      (Math.min(cursor+1,queue.length))+' of '+queue.length+
      (session.view==='revision'?' in revision':'')+'.';
    resumeBtn.focus?.();
  }
  function revise(){
    if(!session)return;
    const queue=session.startRevision();
    if(!queue){
      status.textContent='No mistakes to revise in this QA practice.';
      resultsReviseBtn.hidden=true;reviseBtn.hidden=true;
      return;
    }
    persist();show('quiz');render();
  }
  function finish(){
    if(!session){showSetup();return;}
    stopSpeech();saveDraft();persist({quiet:true});
    const outcomes=session.outcomes();
    const correct=outcomes.filter(o=>o==='correct').length;
    review.textContent='';
    review.append(el('p',{role:'status',
      text:correct+' of '+outcomes.length+' correct (latest attempt, synthetic QA only).'}));
    session.entries.forEach((e,i)=>{
      review.append(el('article',{text:e.publicItem.stem+'\n'+
        (outcomes[i]==='unattempted'?'Not attempted yet.'
          :outcomes[i]+' — solution: '+e.privateItem.solution)}));
    });
    resultsReviseBtn.hidden=session.revisionQueue().length===0;
    show('results');
    resultsHeading.focus?.();lastQaFocus=resultsHeading;
  }
  const handle={section,entry,open,close,resume,requestStart,
    syncLegacyVisibility,
    get session(){return session;},get snapshot(){return snapshot;},
    get view(){return view;},get qaOpen(){return qaOpen;}};
  section.__qaHandle=handle;
  refreshVoice();
  return handle;
}

if(typeof document!=='undefined'&&typeof localStorage!=='undefined'){
  mountQA({document,storage:localStorage,pathname:location.pathname});
}
