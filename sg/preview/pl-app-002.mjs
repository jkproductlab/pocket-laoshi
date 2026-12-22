// PL-APP-002 SG — isolated synthetic QA practice mode inside the existing SG
// preview app flow. Entry button is injected into the Learn tab actions; the
// QA section reuses the app's existing styles/header/nav and hides/shows the
// existing sections without touching preview.mjs state. Normal banks,
// routing, working pad, voice tutor, missions, points and offline behaviour
// are unchanged; QA state lives only in the adapter's QA-namespaced slot
// (diagnostic R8 is in-memory only). Synthetic/formative only — not a learner
// record, not an exam, no personal data.
import {createSession,createDiagnostic,serialize,restore,saveSession,resetSession,
  qaStorageKey,listFamilies,DIAGNOSTIC_FAMILY_ID} from './pl-app-002-adapter.mjs';

export function mountQA({document,storage,pathname,speech}={}){
  const $=id=>document.getElementById(id);
  const home=$('home'),practiceBtn=$('practice');
  if(!home||!practiceBtn||!practiceBtn.parentNode)return null;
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

  let session=null,snapshot=null,queue=[],cursor=0,selectedOption=null;

  const status=el('p',{role:'status',class:'note'});
  const seedInput=el('input',{id:'qa002-seed',autocomplete:'off',maxlength:'64',
    placeholder:'Seed (same seed replays the same questions)'});
  const modeSelect=el('select',{id:'qa002-mode'},[
    el('option',{value:'mixed',text:'Mixed — all SG families & subtopics'}),
    ...listFamilies().map(f=>el('option',{value:'family:'+f.familyId,
      text:f.topic+' ('+f.subtopics.join(', ')+')'})),
    el('option',{value:'diagnostic',text:'R8 diagnostic — local only, never saved'}),
  ]);
  modeSelect.value='mixed';
  const countSelect=el('select',{id:'qa002-count'},
    [7,14,21,28].map(n=>el('option',{value:String(n),text:n+' questions'})));
  countSelect.value='14';
  const resumeBtn=el('button',{type:'button',class:'secondary',text:'Resume saved QA practice',hidden:''});
  const setup=el('div',{},[
    el('p',{class:'note',text:'Synthetic QA only (PL-APP-002). Answers are formative, '+
      'nothing here affects missions, points, history or revision schedule.'}),
    el('label',{for:'qa002-seed',text:'Seed'}),seedInput,
    el('label',{for:'qa002-mode',text:'Practice set'}),modeSelect,
    el('label',{for:'qa002-count',text:'Length'}),countSelect,
    el('div',{class:'actions'},[
      el('button',{type:'button',text:'Start QA practice',onclick:()=>start(false)}),
      resumeBtn,
      el('button',{type:'button',class:'secondary',text:'Reset saved QA practice',
        onclick:resetSaved}),
      el('button',{type:'button',class:'secondary',text:'Back',onclick:close}),
    ]),
  ]);
  resumeBtn.addEventListener('click',()=>start(true));

  const progress=el('div',{role:'status'});
  const question=el('h2',{tabindex:'-1'});
  const meta=el('p',{class:'note'});
  const optionsBox=el('div',{id:'qa002-options','aria-label':'Answer choices'});
  const answerInput=el('input',{id:'qa002-answer',autocomplete:'off',maxlength:'256',
    inputmode:'numeric'});
  const numericBox=el('div',{},[
    el('label',{for:'qa002-answer',text:'Your final answer (whole number, no unit)'}),
    answerInput]);
  const workingInput=el('textarea',{id:'qa002-working',maxlength:'10000'});
  const feedback=el('div',{role:'status',id:'qa002-feedback'});
  const hintBtn=el('button',{type:'button',class:'secondary',text:'Show hint',onclick:showHint});
  const revealBtn=el('button',{type:'button',class:'secondary',text:'Show solution',
    onclick:reveal,hidden:''});
  const nextBtn=el('button',{type:'button',text:'Next question',onclick:next,hidden:''});
  const listenBtn=el('button',{type:'button',class:'secondary',text:'▶ Listen',onclick:listen});
  const quiz=el('div',{hidden:''},[
    progress,meta,question,listenBtn,optionsBox,numericBox,
    el('label',{for:'qa002-working',text:'Working (synthetic draft, manual review only)'}),
    workingInput,
    el('div',{class:'actions'},[
      el('button',{type:'button',text:'Check answer',onclick:check}),hintBtn,revealBtn,nextBtn,
    ]),
    feedback,
    el('div',{class:'actions'},[
      el('button',{type:'button',class:'secondary',text:'Pause & save',onclick:pause}),
      el('button',{type:'button',class:'secondary',text:'Revise mistakes',onclick:revise}),
      el('button',{type:'button',class:'secondary',text:'Finish',onclick:finish}),
      el('button',{type:'button',class:'secondary',text:'Exit QA practice',onclick:close}),
    ]),
  ]);
  const review=el('div',{});
  const results=el('div',{hidden:''},[
    el('h2',{tabindex:'-1',text:'QA practice results'}),review,
    el('div',{class:'actions'},[
      el('button',{type:'button',class:'secondary',text:'Revise mistakes',onclick:revise}),
      el('button',{type:'button',class:'secondary',text:'Back to setup',onclick:showSetup}),
      el('button',{type:'button',class:'secondary',text:'Back',onclick:close}),
    ]),
  ]);
  const section=el('section',{id:'pl-app-002',hidden:'','aria-label':'Synthetic QA practice'},[
    el('h2',{tabindex:'-1',text:'QA synthetic practice'}),status,setup,quiz,results]);
  home.parentNode.append(section);

  const entry=el('button',{type:'button',class:'secondary',
    text:'QA synthetic practice (PL-APP-002)',onclick:open});
  practiceBtn.parentNode.append(entry);

  function show(view){
    setup.hidden=view!=='setup';quiz.hidden=view!=='quiz';results.hidden=view!=='results';
  }
  function refreshResume(){
    try{snapshot=storage.getItem(key);}catch{snapshot=null;}
    resumeBtn.hidden=!snapshot;
    if(snapshot)status.textContent='A saved QA practice is available to resume.';
  }
  function open(){
    home.hidden=true;const q=$('quiz'),r=$('results');
    if(q)q.hidden=true;if(r)r.hidden=true;
    section.hidden=false;showSetup();refreshResume();
  }
  function close(){
    stopSpeech();section.hidden=true;home.hidden=false;
  }
  function showSetup(){stopSpeech();show('setup');refreshResume();}
  function start(resume){
    try{
      if(resume){
        snapshot=storage.getItem(key);
        if(!snapshot){status.textContent='No saved QA practice found.';refreshResume();return;}
        session=restore(snapshot);
      }else if(modeSelect.value==='diagnostic'){
        session=createDiagnostic({count:5});snapshot=storage.getItem(key);
      }else{
        const familyId=modeSelect.value.startsWith('family:')
          ?modeSelect.value.slice(7):null;
        session=createSession({seed:seedInput.value||undefined,
          mode:familyId?'family':'mixed',familyId,count:Number(countSelect.value)});
        snapshot=storage.getItem(key);
        persist();
      }
    }catch(e){status.textContent='Could not start QA practice: '+e.message;return;}
    queue=session.entries.map(e=>e.publicItem.itemId);
    cursor=Math.min(session.index,queue.length-1);
    if(session.view==='revision'&&session.revisionQueue().length){
      queue=session.revisionQueue().map(r=>r.itemId);cursor=0;
    }
    status.textContent=session.kind==='diagnostic'
      ?'R8 diagnostic — local only, not saved, not part of revision.'
      :'Seed “'+session.seed+'” — same seed replays these exact questions.';
    show('quiz');render();
  }
  function persist(){
    if(!session||session.kind!=='practice')return true;
    session.index=cursor;
    const res=saveSession(storage,key,session,snapshot);
    if(res.ok){snapshot=res.snapshot;return true;}
    status.textContent=res.conflict
      ?'Saved QA practice changed elsewhere. Resume or reset before saving again.'
      :'QA practice could not be saved. Keep this page open.';
    return false;
  }
  function current(){
    const id=queue[cursor];
    return session.entries.find(e=>e.publicItem.itemId===id);
  }
  function render(){
    const entryItem=current();if(!entryItem){finish();return;}
    const p=entryItem.publicItem;
    progress.textContent='Question '+(cursor+1)+' of '+queue.length+
      (session.view==='revision'?' · revision':'');
    meta.textContent=p.topic+' · '+entryItem.subtopic+' · '+p.itemId;
    question.textContent=p.stem;
    selectedOption=null;optionsBox.textContent='';
    const isMcq=p.format==='single-select';
    optionsBox.hidden=!isMcq;numericBox.hidden=isMcq;
    if(isMcq)for(const opt of p.options){
      const b=el('button',{type:'button',class:'secondary','aria-pressed':'false',
        text:opt.text??opt.label??String(opt.value??opt.id),onclick:()=>{
          selectedOption=opt.id;
          for(const child of optionsBox.children??[])child.setAttribute('aria-pressed','false');
          b.setAttribute('aria-pressed','true');
        }});
      optionsBox.append(b);
    }
    const draft=session.drafts[p.itemId];
    answerInput.value=draft?.answer??'';workingInput.value=draft?.working??'';
    feedback.textContent='';feedback.className='';
    revealBtn.hidden=!entryItem.attempts.length;nextBtn.hidden=true;
    question.focus?.();
  }
  function saveDraft(){
    const entryItem=current();if(!entryItem||session.kind!=='practice')return;
    try{session.setDraft(entryItem.publicItem.itemId,
      answerInput.value,workingInput.value);}catch{/* bounded inputs */}
  }
  function check(){
    const entryItem=current();if(!entryItem)return;
    const input=entryItem.publicItem.format==='single-select'
      ?selectedOption:answerInput.value;
    let out;
    try{out=session.attempt(entryItem.publicItem.itemId,input,workingInput.value);}
    catch(e){feedback.textContent=e.message;return;}
    feedback.className=out.result==='correct'?'correct':'incorrect';
    feedback.textContent=out.feedback+(out.hint?'\nHint: '+out.hint:'')+
      (out.solution?'\nSolution: '+out.solution:'');
    revealBtn.hidden=false;nextBtn.hidden=false;
    persist();
  }
  function showHint(){
    const entryItem=current();if(!entryItem)return;
    feedback.textContent='Hint: '+entryItem.privateItem.hint;
  }
  function reveal(){
    const entryItem=current();if(!entryItem)return;
    try{const r=session.reveal(entryItem.publicItem.itemId);
      feedback.textContent='Solution: '+r.solution+' Answer: '+r.answer;}
    catch(e){feedback.textContent=e.message;}
  }
  function next(){
    saveDraft();
    if(cursor<queue.length-1){cursor++;persist();render();}
    else finish();
  }
  function pause(){
    saveDraft();
    if(session?.kind==='practice'&&persist())
      status.textContent='Paused and saved. Resume returns to this exact question.';
    else if(session?.kind==='diagnostic')
      status.textContent='Diagnostic is local-only and cannot be saved.';
    showSetup();
  }
  function revise(){
    if(!session)return;
    const rq=session.revisionQueue();
    if(!rq.length){status.textContent='No mistakes to revise in this QA practice.';return;}
    session.view='revision';queue=rq.map(r=>r.itemId);cursor=0;
    persist();show('quiz');render();
  }
  function finish(){
    if(!session){showSetup();return;}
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
    show('results');
  }
  function resetSaved(){
    let currentSnapshot;
    try{currentSnapshot=storage.getItem(key);}catch{currentSnapshot=null;}
    const res=resetSession(storage,key,currentSnapshot);
    status.textContent=res.ok?'Saved QA practice reset.'
      :'Reset could not be verified. Nothing was changed.';
    session=null;refreshResume();
  }
  function listen(){
    const entryItem=current();if(!entryItem||!speech?.speak)return;
    speech.speak(entryItem.publicItem.stem);
  }
  function stopSpeech(){speech?.stop?.();}
  return {section,entry,open,close,start,
    get session(){return session;},get snapshot(){return snapshot;}};
}

if(typeof document!=='undefined'&&typeof localStorage!=='undefined'){
  const speech=('speechSynthesis' in globalThis)?{
    speak(text){globalThis.speechSynthesis.cancel();
      globalThis.speechSynthesis.speak(new SpeechSynthesisUtterance(text));},
    stop(){globalThis.speechSynthesis.cancel();},
  }:null;
  mountQA({document,storage:localStorage,pathname:location.pathname,speech});
}
