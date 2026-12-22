// PL-APP-002 SG — versioned adapter (contract pl-app-002-sg-v1) integrating
// the pinned PL-CORE-001 numeric engine (7005d818) into the existing SG
// preview app flow as an isolated synthetic QA practice mode.
//
// Eligible SG families in the pinned engine: p6-percentage-change and
// sg-p6-algebra-core (numeric only). No diagnostic items, data or execution
// ship in the preview bundle; any frozen diagnostic set lives only in a
// separate local test harness under qa/ (not hosted, not precached). The
// quarantined successor sg-p6-na2-mcq-core is rejected everywhere. Variation
// beyond the two topics comes from the seven sub-variant buckets
// (percentage plain/SGD x increase/decrease; algebra evaluate/solve/word)
// with seeded rotation over the full fixture pool.
//
// Isolation invariants:
// - Storage uses exactly one QA-namespaced key (qaStorageKey); no learner
//   history/session/practice/revision/mission/points key is read or
//   written, and no migration or regrading of learner data occurs. QA ink
//   uses its own path-scoped pack namespace (see pl-app-002.mjs).
// - Sessions are synthetic/formative only; answers are client-visible.
// - Selection is deterministic: same seed + mode + count replays the exact
//   same stable item identities in the same order; a different seed rotates
//   to a different selection. Restore recomputes every saved result from the
//   pinned private answer and rejects tampered/malformed snapshots.
// - Revision resume is exact: entering revision snapshots the stable queue
//   identities plus the per-entry attempt counts at that moment, so the
//   queue and position survive a revised item becoming correct, and restore
//   re-derives the queue from those counts to reject tampering.
import {FIXTURES} from './pl-app-002-fixtures.mjs';

export const ADAPTER_CONTRACT='pl-app-002-sg-v1';
export const ADAPTER_VERSION=2;
export const SOURCE_CORE_COMMIT='7005d818b735564596b974e22587c7209961565f';
export const QUARANTINED_FAMILY_ID='sg-p6-na2-mcq-core';
export const QA_STORAGE_PREFIX='pocket-laoshi-qa-pl-app-002-sg-v1';
export const QA_INK_PACK='qa-pl-app-002-sg-v1';
export const LIMITS=Object.freeze({maxCount:28,minCount:4,maxAttemptsPerItem:100,
  maxInputChars:256,maxWorkingChars:10000,maxSerializedChars:262144,maxSeedChars:64});
const RESULTS=['correct','incorrect','blank','invalid'];
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exactKeys=(obj,keys)=>isObj(obj)&&Object.keys(obj).length===keys.length&&
  keys.every(k=>Object.hasOwn(obj,k));
function fail(code,message){const e=new Error(message);e.code=code;throw e;}

export function qaStorageKey(pathname){
  if(typeof pathname!=='string'||!pathname)fail('malformed-path','pathname required');
  return QA_STORAGE_PREFIX+'@'+pathname;
}

// --- fixture validation (pinned shape, exact families, numeric only) ---
function validateFixtures(fixtures){
  if(!isObj(fixtures)||fixtures.adapterContract!==ADAPTER_CONTRACT||
     fixtures.sourceCoreCommit!==SOURCE_CORE_COMMIT||fixtures.edition!=='sg'||
     fixtures.fixtureVersion!==2||fixtures.quarantinedFamilyId!==QUARANTINED_FAMILY_ID||
     !Array.isArray(fixtures.families)||fixtures.families.length!==2||
     !exactKeys(fixtures,["fixtureVersion", "edition", "adapterContract", "sourceCoreCommit", "freezeCommit", "clientVisibleAnswers", "formativeOnly", "secureExam", "families", "quarantinedFamilyId"]))
    fail('malformed-fixtures','fixture pool does not match the pinned contract');
  const ids=new Set();
  for(const fam of fixtures.families){
    if(!['p6-percentage-change','sg-p6-algebra-core'].includes(fam.familyId)||
       fam.format!=='numeric'||!Array.isArray(fam.items)||fam.items.length<28)
      fail('malformed-fixtures','numeric family malformed: '+fam.familyId);
    for(const item of fam.items){
      const p=item?.publicItem,q=item?.privateItem;
      if(!isObj(p)||!isObj(q)||p.familyId!==fam.familyId||p.format!=='numeric'||
         typeof p.itemId!=='string'||!p.itemId||ids.has(p.itemId)||
         q.itemId!==p.itemId||typeof q.answer!=='string'||!/^-?\d+$/.test(q.answer)||
         typeof item.subtopic!=='string'||!item.subtopic)
        fail('malformed-fixtures','fixture item malformed');
      ids.add(p.itemId);
    }
  }
  return fixtures;
}
validateFixtures(FIXTURES);

export function listFamilies(){
  return FIXTURES.families.map(f=>({familyId:f.familyId,version:f.version,
    topic:f.topic,objectiveId:f.objectiveId,format:f.format,status:f.status,
    poolSize:f.items.length,
    subtopics:[...new Set(f.items.map(i=>i.subtopic))]}));
}
export function descriptor(familyId){
  if(familyId===QUARANTINED_FAMILY_ID)
    fail('quarantined-family',familyId+' is quarantined research-only; not available');
  const fam=listFamilies().find(f=>f.familyId===familyId);
  if(!fam)fail('unknown-family','unknown family: '+String(familyId).slice(0,80));
  return fam;
}

// --- deterministic seeded rotation ---
function hashSeed(text){ // cyrb53, non-cryptographic selection seed
  let h1=0xdeadbeef,h2=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);
    h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0)*4294967296+(h1>>>0);
}
function rng(seedText){
  let a=hashSeed(seedText)%4294967296;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;
    t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;};
}
export function normalizeSeed(seed){
  if(seed===undefined||seed===null||seed==='')return 'pl-app-002-sg';
  if(typeof seed!=='string'||seed.length>LIMITS.maxSeedChars)
    fail('malformed-seed','seed must be short text');
  return seed.trim()||'pl-app-002-sg';
}
function bucketsFor(mode,familyId){
  const fams=mode==='family'?FIXTURES.families.filter(f=>f.familyId===familyId)
    :FIXTURES.families;
  const buckets=new Map();
  for(const fam of fams)for(const item of fam.items){
    if(!buckets.has(item.subtopic))buckets.set(item.subtopic,[]);
    buckets.get(item.subtopic).push(item);
  }
  return [...buckets.entries()].map(([subtopic,items])=>({subtopic,items}));
}
// Round-robin across subtopic buckets; within a bucket a seeded shuffle
// without replacement, reshuffled per cycle. Same seed replays exactly.
export function selectItems({seed,mode='mixed',familyId=null,count=14}={}){
  if(!['mixed','family'].includes(mode))fail('malformed-selection','mode must be mixed or family');
  if(mode==='family')descriptor(familyId);
  if(!Number.isSafeInteger(count)||count<LIMITS.minCount||count>LIMITS.maxCount)
    fail('malformed-selection','count out of range');
  const seedText=normalizeSeed(seed);
  const buckets=bucketsFor(mode,familyId).map(({subtopic,items})=>{
    const rand=rng(seedText+'|'+mode+'|'+(familyId??'')+'|'+subtopic);
    const order=[...items];
    for(let i=order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    return {subtopic,order,cursor:0,cycle:0,rand};
  });
  // Seeded bucket start offset so rotation entry point also varies by seed.
  const start=Math.floor(rng(seedText+'|start')()*buckets.length);
  const picked=[],seen=new Set();
  let guard=0;
  while(picked.length<count&&guard++<count*buckets.length*4){
    const bucket=buckets[(start+picked.length)%buckets.length];
    if(bucket.cursor>=bucket.order.length){ // new cycle: reshuffle, avoid repeats within session if pool allows
      bucket.cycle++;bucket.cursor=0;
      const rand=rng(seedText+'|'+bucket.subtopic+'|cycle'+bucket.cycle);
      for(let i=bucket.order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[bucket.order[i],bucket.order[j]]=[bucket.order[j],bucket.order[i]];}
    }
    const item=bucket.order[bucket.cursor++];
    if(seen.has(item.publicItem.itemId))continue;
    seen.add(item.publicItem.itemId);picked.push(item);
  }
  if(picked.length<count)fail('selection-exhausted','pool cannot fill count without repeats');
  return picked;
}

// --- marking (deterministic, mirrors pinned engine contract; numeric only) ---
export function mark(privateItem,format,input){
  if(format!=='numeric')fail('unknown-format','unknown format');
  if(!isObj(privateItem)||typeof privateItem.answer!=='string')
    fail('malformed-private-item','private item malformed');
  if(input===null||input===undefined)return 'blank';
  if(typeof input!=='string'||input.length>LIMITS.maxInputChars)return 'invalid';
  if(input.trim()==='')return 'blank';
  const text=input.trim();
  if(!/^-?\d+$/.test(text))return 'invalid';
  return BigInt(text)===BigInt(privateItem.answer)?'correct':'incorrect';
}
const FEEDBACK={correct:'Correct.',incorrect:'Not correct — review the hint and try again.',
  blank:'No answer given.',invalid:'Answer format not accepted. Type a whole number with no unit.'};
export function feedbackFor(result){return FEEDBACK[result]??'';}

// --- session state (pure; UI owns rendering) ---
let idCounter=0;
function newSessionId(){
  const uuid=globalThis.crypto?.randomUUID?.();
  if(uuid)return uuid;
  idCounter++;
  return 'qa002-'+Date.now().toString(36)+'-'+idCounter.toString(36);
}
export function createSession({seed,mode='mixed',familyId=null,count=14,sessionId}={}){
  const items=selectItems({seed,mode,familyId,count});
  return makeSession({seed:normalizeSeed(seed),mode,familyId,count,
    sessionId:sessionId??newSessionId(),items});
}
function makeSession({seed,mode,familyId,count,sessionId,items}){
  const entries=items.map(item=>({subtopic:item.subtopic,publicItem:item.publicItem,
    privateItem:item.privateItem,attempts:[]}));
  const session={contract:ADAPTER_CONTRACT,kind:'practice',seed,mode,familyId,count,sessionId,
    entries,index:0,view:'all',revisionState:null,hintItemId:null,revealedItemId:null,drafts:{},
    attempt(itemId,input,working){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item');
      if(entry.attempts.length>=LIMITS.maxAttemptsPerItem)fail('attempt-limit','attempt limit reached');
      if(working!==undefined&&(typeof working!=='string'||working.length>LIMITS.maxWorkingChars))
        fail('malformed-working','working must be bounded text');
      const result=mark(entry.privateItem,entry.publicItem.format,input);
      const stored={input:typeof input==='string'&&input.length<=LIMITS.maxInputChars?input:null,
        inputKind:typeof input==='string'&&input.length<=LIMITS.maxInputChars?'string'
          :input===null||input===undefined?'blank':'invalid-input',
        result,workingStatus:working?'manual-review':'none'};
      entry.attempts.push(stored);
      delete session.drafts[itemId];
      if(session.hintItemId===itemId)session.hintItemId=null;
      if(session.revealedItemId===itemId)session.revealedItemId=null;
      return {result,feedback:FEEDBACK[result],
        hint:result==='correct'?null:entry.privateItem.hint,
        solution:result==='correct'?entry.privateItem.solution:null,
        workingStatus:stored.workingStatus,automatedMethodMarks:null,diagnosis:null};
    },
    reveal(itemId){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item');
      if(!entry.attempts.length)fail('not-attempted','attempt before revealing the solution');
      session.revealedItemId=itemId;
      return {solution:entry.privateItem.solution,answer:entry.privateItem.answer};
    },
    // Current mistakes (latest attempt not correct), in entry order.
    revisionQueue(){
      return entries.filter(e=>e.attempts.length&&e.attempts.at(-1).result!=='correct')
        .map(e=>({itemId:e.publicItem.itemId,familyId:e.publicItem.familyId,
          subtopic:e.subtopic,topic:e.publicItem.topic,lastResult:e.attempts.at(-1).result,
          diagnosis:null}));
    },
    // Enter revision with a stable queue snapshot. The queue identities and
    // position do not shrink or move when a revised item becomes correct.
    // Returns the queue, or null when there is nothing to revise. Re-entering
    // an unfinished revision keeps its exact queue and position.
    startRevision(){
      if(session.view==='revision'&&session.revisionState&&
         session.revisionState.index<session.revisionState.queue.length)
        return [...session.revisionState.queue];
      const queue=session.revisionQueue().map(r=>r.itemId);
      if(!queue.length)return null;
      session.view='revision';
      session.revisionState={queue,index:0,
        baseAttemptCounts:entries.map(e=>e.attempts.length)};
      return [...queue];
    },
    currentQueue(){
      return session.view==='revision'&&session.revisionState
        ?[...session.revisionState.queue]
        :entries.map(e=>e.publicItem.itemId);
    },
    currentIndex(){
      return session.view==='revision'&&session.revisionState
        ?session.revisionState.index:session.index;
    },
    // Position may equal the queue length (end state -> results on resume).
    setPosition(index){
      const queue=session.currentQueue();
      if(!Number.isSafeInteger(index)||index<0||index>queue.length)
        fail('malformed-position','position out of range');
      if(session.view==='revision'&&session.revisionState)
        session.revisionState.index=index;
      else session.index=index;
    },
    atEnd(){return session.currentIndex()>=session.currentQueue().length;},
    outcomes(){return entries.map(e=>e.attempts.length?e.attempts.at(-1).result:'unattempted');},
    setDraft(itemId,answer,working){
      if(!entries.some(e=>e.publicItem.itemId===itemId))fail('unknown-item','unknown item');
      if(typeof answer!=='string'||answer.length>LIMITS.maxInputChars||
         typeof working!=='string'||working.length>LIMITS.maxWorkingChars)
        fail('malformed-draft','draft text malformed');
      if(answer===''&&working==='')delete session.drafts[itemId];
      else session.drafts[itemId]={answer,working,status:'synthetic-draft-manual-review'};
    },
  };
  return session;
}

// --- pause / resume / reset (single QA slot, exact-snapshot CAS) ---
export function serialize(session){
  if(session.kind!=='practice')
    fail('not-persistable','only QA practice sessions can be saved');
  const obj={contract:ADAPTER_CONTRACT,sessionId:session.sessionId,seed:session.seed,
    mode:session.mode,familyId:session.familyId,count:session.count,
    index:session.index,view:session.view,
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
const SNAPSHOT_KEYS=['contract','sessionId','seed','mode','familyId','count','index',
  'view','revision','hintItemId','revealedItemId','drafts','entries'];
export function restore(text){
  if(typeof text!=='string'||!text||text.length>LIMITS.maxSerializedChars)
    fail('malformed-session','saved QA session malformed');
  let obj;try{obj=JSON.parse(text);}catch{fail('malformed-session','saved QA session is not JSON');}
  if(!isObj(obj)||obj.contract!==ADAPTER_CONTRACT||
     typeof obj.sessionId!=='string'||!obj.sessionId||obj.sessionId.length>128||
     !['mixed','family'].includes(obj.mode)||!Array.isArray(obj.entries)||
     (obj.mode==='mixed'&&obj.familyId!==null)||
     (obj.mode==='family'&&typeof obj.familyId!=='string'))
    fail('malformed-session','saved QA session shape invalid');
  // Legacy snapshots (pre-revision-state) are resumable only in the all view;
  // a legacy revision position cannot be verified exactly, so reject it
  // rather than guessing a queue. Unknown/extra fields are tampering.
  const legacy=!Object.hasOwn(obj,'revision');
  if(legacy){
    if(obj.view!=='all'||!exactKeys(obj,SNAPSHOT_KEYS.filter(k=>
      !['revision','hintItemId','revealedItemId'].includes(k))))
      fail('malformed-session','saved QA session malformed');
  }else if(!exactKeys(obj,SNAPSHOT_KEYS))
    fail('malformed-session','saved QA session malformed');
  // Replay the seeded selection: identities must match exactly, in order.
  let session;
  try{session=createSession({seed:obj.seed,mode:obj.mode,familyId:obj.familyId,
    count:obj.count,sessionId:obj.sessionId});}
  catch{fail('malformed-session','saved QA session selection invalid');}
  if(session.seed!==obj.seed||obj.entries.length!==session.entries.length)
    fail('session-mismatch','entry count mismatch on resume');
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
      return {input:a.input,inputKind:a.inputKind,result:a.result,workingStatus:a.workingStatus};
    });
  });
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
    // Re-derive the queue exactly as startRevision built it: entries whose
    // latest attempt at the base counts was not correct, in entry order.
    const derived=session.entries.filter((e,i)=>r.baseAttemptCounts[i]>0&&
      e.attempts[r.baseAttemptCounts[i]-1].result!=='correct')
      .map(e=>e.publicItem.itemId);
    if(derived.length!==r.queue.length||derived.some((id,i)=>id!==r.queue[i]))
      fail('session-tamper','saved revision queue does not recompute; resume rejected');
    session.revisionState={queue:[...r.queue],index:r.index,
      baseAttemptCounts:[...r.baseAttemptCounts]};
  }else if(!legacy&&obj.revision!==null)
    fail('malformed-session','saved position malformed: revision state inconsistent with view');
  for(const [id,d] of Object.entries(obj.drafts)){
    if(!exactKeys(d,['answer','working','status'])||
       d.status!=='synthetic-draft-manual-review')
      fail('malformed-session','saved draft malformed');
    try{session.setDraft(id,d.answer,d.working);}
    catch{fail('malformed-session','saved draft malformed');}
  }
  if(!legacy){
    for(const field of ['hintItemId','revealedItemId']){
      const id=obj[field];
      if(id!==null&&!session.entries.some(e=>e.publicItem.itemId===id))
        fail('malformed-session','saved '+field+' malformed');
      session[field]=id;
    }
    if(session.revealedItemId&&
       !session.entries.find(e=>e.publicItem.itemId===session.revealedItemId).attempts.length)
      fail('malformed-session','saved revealed state malformed');
  }
  return session;
}
// storage: {getItem,setItem,removeItem}. expected: exact snapshot last read
// or written by this tab, or null for absent. Mismatch = recoverable
// conflict; storage failures are reported, never thrown into a false
// success, and nothing is overwritten silently.
export function saveSession(storage,key,session,expected){
  let current;
  try{current=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(current!==expected)return {ok:false,conflict:true,current};
  let text;
  try{text=serialize(session);}
  catch(e){return {ok:false,conflict:false,error:e.code??'serialize-failed'};}
  try{storage.setItem(key,text);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  let readback;
  try{readback=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(readback!==text)
    return readback===expected
      ?{ok:false,conflict:false,error:'readback-mismatch'}
      :{ok:false,conflict:true,current:readback};
  return {ok:true,snapshot:text};
}
export function resetSession(storage,key,expected){
  let current;
  try{current=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(current!==expected)return {ok:false,conflict:true,current};
  try{storage.removeItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  let readback;
  try{readback=storage.getItem(key);}
  catch{return {ok:false,conflict:false,error:'storage-unavailable'};}
  if(readback!==null)
    return readback===expected
      ?{ok:false,conflict:false,error:'readback-mismatch'}
      :{ok:false,conflict:true,current:readback};
  return {ok:true,snapshot:null};
}
export {FIXTURES};
