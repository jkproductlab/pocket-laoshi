// PL-APP-003 SG — session adapter for calibrated synthetic practice.
// Mirrors PL-APP-002 isolation invariants in its own QA namespace: one
// QA-namespaced storage key, exact-snapshot CAS save/reset, deterministic
// replay from seed+mode+count, restore recomputes every result and the
// revision queue and rejects tampering. No learner history/session/
// revision/mission/points key is read or written; no hosted R8/diagnostic
// content; answers are client-visible formative only.
import {selectCalibrated,markCalibrated,normalizeSeed,CALIBRATION,
  CALIBRATED_FEEDBACK} from './pl-app-003-calibration.mjs';
export {CALIBRATION};
export const ADAPTER_CONTRACT='pl-app-003-sg-v1';
export const QA_STORAGE_PREFIX='pocket-laoshi-qa-pl-app-003-sg-v1';
export const QA_INK_PACK='qa-pl-app-003-sg-v1';
export const LIMITS=Object.freeze({maxCount:28,minCount:4,
  maxAttemptsPerItem:100,maxInputChars:256,maxWorkingChars:10000,
  maxSerializedChars:262144,maxSeedChars:64});
const RESULTS=['correct','incorrect','blank','invalid'];
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exactKeys=(obj,keys)=>isObj(obj)&&Object.keys(obj).length===keys.length&&
  keys.every(k=>Object.hasOwn(obj,k));
function fail(code,message){const e=new Error(message);e.code=code;throw e;}
export function qaStorageKey(pathname){
  if(typeof pathname!=='string'||!pathname)fail('malformed-path','pathname required');
  return QA_STORAGE_PREFIX+'@'+pathname;}
export function feedbackFor(result){return CALIBRATED_FEEDBACK[result]??'';}
export function mark(privateItem,format,input){
  return markCalibrated(privateItem,format,input);}

let idCounter=0;
function newSessionId(){const uuid=globalThis.crypto?.randomUUID?.();
  if(uuid)return uuid;idCounter++;
  return 'qa003-'+Date.now().toString(36)+'-'+idCounter.toString(36);}

export function createSession({seed,mode='mixed',count=14,sessionId}={}){
  const {items,meta}=selectCalibrated({seed,mode,count});
  const entries=items.map(item=>({subtopic:item.subtopic,tier:item.tier,
    publicItem:item.publicItem,privateItem:item.privateItem,attempts:[]}));
  const session={contract:ADAPTER_CONTRACT,kind:'practice',
    calibrationVersion:CALIBRATION.version,seed:meta.seed,mode,count,
    sessionId:sessionId??newSessionId(),selectionMeta:meta,entries,index:0,
    view:'all',revisionState:null,hintItemId:null,revealedItemId:null,drafts:{},
    attempt(itemId,input,working){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item');
      if(entry.attempts.length>=LIMITS.maxAttemptsPerItem)
        fail('attempt-limit','attempt limit reached');
      if(working!==undefined&&(typeof working!=='string'||
        working.length>LIMITS.maxWorkingChars))
        fail('malformed-working','working must be bounded text');
      const result=mark(entry.privateItem,entry.publicItem.format,input);
      const stored={input:typeof input==='string'&&input.length<=LIMITS.maxInputChars?input:null,
        inputKind:typeof input==='string'&&input.length<=LIMITS.maxInputChars?'string'
          :input===null||input===undefined?'blank':'invalid-input',
        result,workingStatus:working?'manual-review':'none'};
      entry.attempts.push(stored);delete session.drafts[itemId];
      if(session.hintItemId===itemId)session.hintItemId=null;
      if(session.revealedItemId===itemId)session.revealedItemId=null;
      return {result,feedback:feedbackFor(result),
        hint:result==='correct'?null:entry.privateItem.hint,
        solution:result==='correct'?entry.privateItem.solution:null,
        approach:result==='correct'?entry.privateItem.approach:null,
        workingStatus:stored.workingStatus,automatedMethodMarks:null,diagnosis:null};},
    reveal(itemId){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item');
      if(!entry.attempts.length)fail('not-attempted','attempt before revealing the solution');
      session.revealedItemId=itemId;
      return {solution:entry.privateItem.solution,answer:entry.privateItem.answer,
        approach:entry.privateItem.approach};},
    revisionQueue(){
      return entries.filter(e=>e.attempts.length&&e.attempts.at(-1).result!=='correct')
        .map(e=>({itemId:e.publicItem.itemId,subtopic:e.subtopic,tier:e.tier,
          topic:e.publicItem.topic,lastResult:e.attempts.at(-1).result,diagnosis:null}));},
    startRevision(){
      if(session.view==='revision'&&session.revisionState&&
         session.revisionState.index<session.revisionState.queue.length)
        return [...session.revisionState.queue];
      const queue=session.revisionQueue().map(r=>r.itemId);
      if(!queue.length)return null;
      session.view='revision';
      session.revisionState={queue,index:0,
        baseAttemptCounts:entries.map(e=>e.attempts.length)};
      return [...queue];},
    currentQueue(){return session.view==='revision'&&session.revisionState
      ?[...session.revisionState.queue]:entries.map(e=>e.publicItem.itemId);},
    currentIndex(){return session.view==='revision'&&session.revisionState
      ?session.revisionState.index:session.index;},
    setPosition(index){const queue=session.currentQueue();
      if(!Number.isSafeInteger(index)||index<0||index>queue.length)
        fail('malformed-position','position out of range');
      if(session.view==='revision'&&session.revisionState)
        session.revisionState.index=index;else session.index=index;},
    atEnd(){return session.currentIndex()>=session.currentQueue().length;},
    outcomes(){return entries.map(e=>e.attempts.length?e.attempts.at(-1).result:'unattempted');},
    setDraft(itemId,answer,working){
      if(!entries.some(e=>e.publicItem.itemId===itemId))fail('unknown-item','unknown item');
      if(typeof answer!=='string'||answer.length>LIMITS.maxInputChars||
         typeof working!=='string'||working.length>LIMITS.maxWorkingChars)
        fail('malformed-draft','draft text malformed');
      if(answer===''&&working==='')delete session.drafts[itemId];
      else session.drafts[itemId]={answer,working,status:'synthetic-draft-manual-review'};},
  };
  return session;
}

export function serialize(session){
  if(session.kind!=='practice')fail('not-persistable','only QA practice sessions can be saved');
  const obj={contract:ADAPTER_CONTRACT,calibrationVersion:session.calibrationVersion,
    sessionId:session.sessionId,seed:session.seed,mode:session.mode,
    count:session.count,index:session.index,view:session.view,
    fallback:session.selectionMeta.fallback.map(f=>({...f})),
    revision:session.revisionState?{queue:[...session.revisionState.queue],
      index:session.revisionState.index,
      baseAttemptCounts:[...session.revisionState.baseAttemptCounts]}:null,
    hintItemId:session.hintItemId,revealedItemId:session.revealedItemId,
    drafts:session.drafts,
    entries:session.entries.map(e=>({itemId:e.publicItem.itemId,attempts:e.attempts}))};
  const text=JSON.stringify(obj);
  if(text.length>LIMITS.maxSerializedChars)fail('serialized-budget-exceeded','snapshot too large');
  return text;
}
const SNAPSHOT_KEYS=['contract','calibrationVersion','sessionId','seed','mode',
  'count','index','view','fallback','revision','hintItemId','revealedItemId',
  'drafts','entries'];
export function restore(text){
  if(typeof text!=='string'||!text||text.length>LIMITS.maxSerializedChars)
    fail('malformed-session','saved QA session malformed');
  let obj;try{obj=JSON.parse(text);}catch{fail('malformed-session','saved QA session is not JSON');}
  if(!exactKeys(obj,SNAPSHOT_KEYS)||obj.contract!==ADAPTER_CONTRACT||
     obj.calibrationVersion!==CALIBRATION.version||
     typeof obj.sessionId!=='string'||!obj.sessionId||obj.sessionId.length>128||
     !Array.isArray(obj.entries)||!Array.isArray(obj.fallback))
    fail('malformed-session','saved QA session shape invalid');
  let session;
  try{session=createSession({seed:obj.seed,mode:obj.mode,count:obj.count,
    sessionId:obj.sessionId});}
  catch{fail('malformed-session','saved QA session selection invalid');}
  if(session.seed!==obj.seed||obj.entries.length!==session.entries.length)
    fail('session-mismatch','entry count mismatch on resume');
  // Fallback substitutions must recompute exactly (transparent, untampered).
  if(JSON.stringify(obj.fallback)!==JSON.stringify(session.selectionMeta.fallback))
    fail('session-tamper','saved fallback record does not recompute; resume rejected');
  obj.entries.forEach((saved,i)=>{
    const entry=session.entries[i];
    if(!exactKeys(saved,['itemId','attempts'])||saved.itemId!==entry.publicItem.itemId||
       !Array.isArray(saved.attempts)||saved.attempts.length>LIMITS.maxAttemptsPerItem)
      fail('session-mismatch','saved item identity mismatch on resume');
    entry.attempts=saved.attempts.map(a=>{
      if(!exactKeys(a,['input','inputKind','result','workingStatus'])||
         !RESULTS.includes(a.result)||
         !['string','blank','invalid-input'].includes(a.inputKind)||
         !['manual-review','none'].includes(a.workingStatus))
        fail('malformed-session','saved attempt malformed');
      let recomputed;
      if(a.inputKind==='string'){
        if(typeof a.input!=='string'||a.input.length>LIMITS.maxInputChars)
          fail('malformed-session','saved attempt input malformed');
        recomputed=mark(entry.privateItem,entry.publicItem.format,a.input);
      }else if(a.input!==null)fail('malformed-session','saved attempt input malformed');
      else recomputed=a.inputKind==='blank'?'blank':'invalid';
      if(recomputed!==a.result)
        fail('session-tamper','saved result does not recompute; resume rejected, nothing regraded');
      return {input:a.input,inputKind:a.inputKind,result:a.result,workingStatus:a.workingStatus};});});
  if(!Number.isSafeInteger(obj.index)||obj.index<0||obj.index>session.entries.length||
     !['all','revision'].includes(obj.view)||!isObj(obj.drafts))
    fail('malformed-session','saved position malformed');
  session.index=obj.index;session.view=obj.view;
  if(obj.view==='revision'){
    const r=obj.revision;
    if(!exactKeys(r,['queue','index','baseAttemptCounts'])||
       !Array.isArray(r.queue)||!r.queue.length||
       !r.queue.every(id=>typeof id==='string')||
       new Set(r.queue).size!==r.queue.length||
       !Number.isSafeInteger(r.index)||r.index<0||r.index>r.queue.length||
       !Array.isArray(r.baseAttemptCounts)||
       r.baseAttemptCounts.length!==session.entries.length||
       !r.baseAttemptCounts.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&
         n<=session.entries[i].attempts.length))
      fail('malformed-session','saved revision queue malformed');
    const derived=session.entries.filter((e,i)=>r.baseAttemptCounts[i]>0&&
      e.attempts[r.baseAttemptCounts[i]-1].result!=='correct')
      .map(e=>e.publicItem.itemId);
    if(derived.length!==r.queue.length||derived.some((id,i)=>id!==r.queue[i]))
      fail('session-tamper','saved revision queue does not recompute; resume rejected');
    session.revisionState={queue:[...r.queue],index:r.index,
      baseAttemptCounts:[...r.baseAttemptCounts]};
  }else if(obj.revision!==null)
    fail('malformed-session','saved position malformed: revision state inconsistent with view');
  for(const [id,d] of Object.entries(obj.drafts)){
    if(!exactKeys(d,['answer','working','status'])||
       d.status!=='synthetic-draft-manual-review')
      fail('malformed-session','saved draft malformed');
    try{session.setDraft(id,d.answer,d.working);}
    catch{fail('malformed-session','saved draft malformed');}}
  for(const field of ['hintItemId','revealedItemId']){
    const id=obj[field];
    if(id!==null&&!session.entries.some(e=>e.publicItem.itemId===id))
      fail('malformed-session','saved '+field+' malformed');
    session[field]=id;}
  if(session.revealedItemId&&
     !session.entries.find(e=>e.publicItem.itemId===session.revealedItemId).attempts.length)
    fail('malformed-session','saved revealed state malformed');
  return session;
}
// Exact-snapshot CAS, identical contract to PL-APP-002.
export function saveSession(storage,key,session,expected){
  let current;try{current=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(current!==expected)return {ok:false,conflict:true,current};
  let text;try{text=serialize(session);}
  catch(e){return {ok:false,conflict:false,error:e.code??'serialize-failed'};}
  try{storage.setItem(key,text);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  let readback;try{readback=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(readback!==text)return readback===expected
    ?{ok:false,conflict:false,error:'readback-mismatch'}
    :{ok:false,conflict:true,current:readback};
  return {ok:true,snapshot:text};
}
export function resetSession(storage,key,expected){
  let current;try{current=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(current!==expected)return {ok:false,conflict:true,current};
  try{storage.removeItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  let readback;try{readback=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(readback!==null)return readback===expected
    ?{ok:false,conflict:false,error:'readback-mismatch'}
    :{ok:false,conflict:true,current:readback};
  return {ok:true,snapshot:null};
}
export {normalizeSeed};
