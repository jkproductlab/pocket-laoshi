// PL-APP-002 TH — versioned adapter + isolated synthetic QA session core.
// Integrates the pinned PL-CORE-001 numeric engine (7005d818, adapter v2)
// into the existing TH preview flow as a QA-only practice mode. Pure module:
// no DOM, no learner storage access, no migration/regrading of any existing
// progress. The only persistence is one QA-namespaced slot (see
// qaStorageKey) written through exact-snapshot compare-and-swap helpers.
// Answers are client-visible (formative QA only, never a secure exam).
export const ADAPTER=Object.freeze({
  id:'pl-app-002-th-numeric',version:1,edition:'th',locale:'th-TH',
  engineAdapterVersion:2,
  sourceCoreCommit:'7005d818b735564596b974e22587c7209961565f',
  families:Object.freeze([
    Object.freeze({familyId:'th-p3-money',version:1,topic:'money',unit:'THB',unitLabel:'บาท'}),
    Object.freeze({familyId:'th-p3-time-core',version:2,topic:'time',unit:'minute',unitLabel:'นาที'}),
  ]),
});
export const SESSION_VERSION=1;
export const QA_KEY_PREFIX='pocket-laoshi-qa-pl-app-002-th-v1';
// Base only: actual ink keys are scoped by normalized preview path +
// session version + item identity (see qaInkKey). The pre-correction
// unscoped '...-ink@<item>' keys are never read, migrated or deleted.
export const QA_INK_PREFIX='pocket-laoshi-qa-pl-app-002-th-ink';
export const LIMITS=Object.freeze({
  poolPerFamily:200,minCount:4,maxCount:40,defaultCount:10,
  maxAttemptsPerItem:20,maxInputChars:64,maxSeedChars:64,maxSerializedChars:262144,
});
export const SELECTIONS=Object.freeze(['mixed','th-p3-money','th-p3-time-core']);
const RESULTS=['correct','incorrect','blank','invalid'];
function fail(code,message){const e=new Error(message);e.code=code;throw e;}
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);

// Deterministic non-cryptographic hash (cyrb53) + mulberry32 PRNG. Same seed
// always yields the same rotation on every device: stable identity + replay.
export function hashText(text){
  let h1=0xdeadbeef,h2=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);
    h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0');
}
function rngFrom(seedText){
  let a=parseInt(hashText(seedText).slice(0,8),16)>>>0;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;
    t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;};
}
function shuffled(rows,seedText){
  const out=[...rows],rng=rngFrom(seedText);
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}

// Validate the generated pool against the pinned adapter contract. Any drift
// (family, version, locale, size, duplicate identity, non-integer answer)
// is a hard failure, never a silent fallback to learner banks.
export function validatePool(pool){
  if(!isObj(pool)||pool.poolVersion!==1||pool.adapterVersion!==ADAPTER.engineAdapterVersion||
     pool.edition!=='th'||pool.sourceCoreCommit!==ADAPTER.sourceCoreCommit||
     pool.clientVisibleAnswers!==true||pool.formativeOnly!==true||pool.secureExam!==false)
    fail('pool-mismatch','pool header does not match pinned PL-APP-002 adapter');
  if(!Array.isArray(pool.families)||pool.families.length!==ADAPTER.families.length)
    fail('pool-mismatch','pool must carry exactly the eligible TH families');
  const seen=new Set();
  pool.families.forEach((fam,fi)=>{
    const want=ADAPTER.families[fi];
    if(!isObj(fam)||fam.familyId!==want.familyId||fam.version!==want.version||
       fam.topic!==want.topic||fam.unit!==want.unit||fam.locale!=='th-TH'||
       fam.format!=='numeric'||fam.status!=='experimental-not-for-release'||
       !Array.isArray(fam.items)||fam.items.length!==LIMITS.poolPerFamily)
      fail('pool-mismatch','family mismatch: '+want.familyId);
    fam.items.forEach((row,index)=>{
      if(!Array.isArray(row)||row.length!==6||row[0]!==index||
         typeof row[1]!=='string'||!row[1].startsWith(fam.familyId+'@v'+fam.version+':')||
         seen.has(row[1])||typeof row[2]!=='string'||!row[2].trim()||
         typeof row[3]!=='string'||!/^\d+$/.test(row[3])||
         typeof row[4]!=='string'||!row[4].trim()||
         typeof row[5]!=='string'||!row[5].trim())
        fail('pool-mismatch','item mismatch: '+fam.familyId+' #'+index);
      seen.add(row[1]);
    });
  });
  return pool;
}
export function poolItems(pool){
  validatePool(pool);
  const byId=new Map();
  for(const fam of pool.families)
    for(const [sourceIndex,itemId,stem,answer,solution,hint] of fam.items)
      byId.set(itemId,Object.freeze({itemId,familyId:fam.familyId,familyVersion:fam.version,
        topic:fam.topic,unit:fam.unit,unitLabel:ADAPTER.families.find(f=>f.familyId===fam.familyId).unitLabel,
        sourceIndex,stem,answer,solution,hint}));
  return byId;
}
export function poolStats(pool){
  const byId=poolItems(pool);
  return {families:pool.families.map(f=>({familyId:f.familyId,topic:f.topic,items:f.items.length,
    distinctStems:new Set(f.items.map(r=>r[2])).size})),
    totalItems:byId.size,distinctItemIds:byId.size};
}

function checkSeed(seed){
  if(typeof seed!=='string'||!seed.trim()||seed.length>LIMITS.maxSeedChars)
    fail('bad-seed','seed must be 1..'+LIMITS.maxSeedChars+' chars');
  return seed.trim();
}
function checkSelection(selection){
  if(!SELECTIONS.includes(selection))fail('bad-selection','unknown selection: '+String(selection));
  return selection;
}
function checkCount(count){
  if(!Number.isInteger(count)||count<LIMITS.minCount||count>LIMITS.maxCount)
    fail('bad-count','count must be an integer '+LIMITS.minCount+'..'+LIMITS.maxCount);
  return count;
}

// Deterministic rotation over the FULL eligible pool (200 per family), not a
// fixed first-N subset: the seed shuffles each family, mixed interleaves
// money/time round-robin. Different seeds rotate to different items; the
// same seed+selection+count replays byte-identical item identities.
export function sessionItemIds(pool,{seed,selection='mixed',count=LIMITS.defaultCount}={}){
  validatePool(pool);seed=checkSeed(seed);selection=checkSelection(selection);count=checkCount(count);
  const queues=pool.families
    .filter(f=>selection==='mixed'||f.familyId===selection)
    .map(f=>shuffled(f.items.map(r=>r[1]),seed+'|'+f.familyId+'@v'+f.version));
  const out=[];
  for(let round=0;out.length<count;round++)
    for(const q of queues){if(out.length<count)out.push(q[round]);}
  if(new Set(out).size!==out.length)fail('rotation','duplicate item in session');
  return out;
}
export function createSession(pool,{seed,selection='mixed',count=LIMITS.defaultCount}={}){
  const itemIds=sessionItemIds(pool,{seed,selection,count});
  seed=checkSeed(seed);
  return {
    version:SESSION_VERSION,adapterId:ADAPTER.id,adapterVersion:ADAPTER.version,
    sourceCoreCommit:ADAPTER.sourceCoreCommit,edition:'th',synthetic:true,
    sessionId:'qa002-'+hashText([seed,selection,count,...itemIds].join('|')),
    seed,selection,count,itemIds,index:0,view:'question',paused:false,
    attempts:{},drafts:{},hints:{},revision:0,
  };
}
// Replay = recompute identities from seed alone and compare with the session.
export function replayMatches(pool,state){
  try{
    const ids=sessionItemIds(pool,{seed:state.seed,selection:state.selection,count:state.count});
    return ids.length===state.itemIds.length&&ids.every((id,i)=>id===state.itemIds[i]);
  }catch{return false;}
}

// Deterministic marking. Accepts Arabic or Thai digits, thousands commas and
// an optional trailing unit (บาท/นาที/THB/minute); anything else is invalid,
// empty is blank. No partial credit, no diagnosis.
export function normalizeInput(input){
  if(input===null||input===undefined)return {kind:'blank'};
  if(typeof input!=='string'||input.length>LIMITS.maxInputChars)return {kind:'invalid'};
  let text=input.trim().replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-0x0e50));
  text=text.replace(/\s*(บาท|นาที|THB|minutes?|mins?)$/i,'').trim();
  if(text==='')return {kind:'blank'};
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.0+)?$/.test(text))return {kind:'invalid'};
  return {kind:'number',value:BigInt(text.replace(/,/g,'').replace(/\.0+$/,''))};
}
export function mark(item,input){
  const n=normalizeInput(input);
  if(n.kind!=='number')return n.kind;
  return n.value===BigInt(item.answer)?'correct':'incorrect';
}
// Thai-first deterministic feedback; solution revealed only after an attempt.
export function feedbackFor(item,result,lang='th'){
  const th={correct:'✓ ถูกต้อง!',incorrect:'✗ ยังไม่ถูกต้อง ลองทบทวนวิธีคิดด้านล่าง',
    blank:'ยังไม่ได้ตอบ ลองเขียนคำตอบก่อนนะ',invalid:'คำตอบต้องเป็นตัวเลขจำนวนเต็ม เช่น 42'};
  const en={correct:'✓ Correct!',incorrect:'✗ Not yet — review the worked solution below.',
    blank:'No answer yet — write a number first.',invalid:'Answer must be a whole number, e.g. 42.'};
  if(!RESULTS.includes(result))fail('bad-result','unknown result');
  const head=lang==='en'?en[result]:lang==='bi'?th[result]+' / '+en[result]:th[result];
  return result==='correct'||result==='incorrect'?head+'\n'+item.solution:head;
}
export function hintFor(item,lang='th'){
  return lang==='en'?'Hint (Thai): '+item.hint:item.hint;
}

function clone(state){return JSON.parse(JSON.stringify(state));}
function totalAttempts(state){
  return Object.values(state.attempts).reduce((n,rows)=>n+rows.length,0);
}
export function attempt(pool,state,itemId,input){
  const item=poolItems(pool).get(itemId);
  if(!item||!state.itemIds.includes(itemId))fail('unknown-item','item not in session');
  if(state.paused)fail('paused','session is paused');
  const rows=state.attempts[itemId]??[];
  if(rows.length>=LIMITS.maxAttemptsPerItem)fail('attempt-limit','attempt limit reached');
  const next=clone(state);
  const result=mark(item,input);
  (next.attempts[itemId]??=[]).push({
    input:typeof input==='string'&&input.length<=LIMITS.maxInputChars?input:null,result});
  next.revision=totalAttempts(next);
  return {state:next,result};
}
export function setDraft(state,itemId,draft){
  if(!state.itemIds.includes(itemId))fail('unknown-item','item not in session');
  if(typeof draft!=='string'||draft.length>LIMITS.maxInputChars)fail('bad-draft','draft too long');
  const next=clone(state);next.drafts[itemId]=draft;return next;
}
export function showHint(state,itemId){
  if(!state.itemIds.includes(itemId))fail('unknown-item','item not in session');
  const next=clone(state);next.hints[itemId]=true;return next;
}
export function moveTo(state,index,view='question'){
  if(!Number.isInteger(index)||index<0||index>=state.itemIds.length)fail('bad-index','index out of range');
  if(!['question','results','revision'].includes(view))fail('bad-view','unknown view');
  const next=clone(state);next.index=index;next.view=view;return next;
}
export function setPaused(state,paused){
  const next=clone(state);next.paused=paused===true;return next;
}
// Revision is a view over the same session: latest attempt not correct
// (incorrect/blank/invalid), identities and attempts preserved.
export function revisionItemIds(state){
  return state.itemIds.filter(id=>{
    const rows=state.attempts[id];
    return rows?.length&&rows[rows.length-1].result!=='correct';
  });
}
export function sessionSummary(state){
  let correct=0,answered=0;
  for(const id of state.itemIds){
    const rows=state.attempts[id];
    if(rows?.length){answered++;if(rows[rows.length-1].result==='correct')correct++;}
  }
  return {total:state.itemIds.length,answered,correct,
    unanswered:state.itemIds.length-answered,revision:revisionItemIds(state).length,
    attempts:totalAttempts(state)};
}

// --- Isolated persistence: one QA slot, exact-snapshot CAS, no migration ---
export function normalizePreviewPath(pathname){
  return String(pathname||'/').replace(/(?:index|nt)\.html$/,'').replace(/\/$/,'')||'/';
}
export function qaStorageKey(pathname){
  return QA_KEY_PREFIX+'@'+normalizePreviewPath(pathname);
}
// QA ink namespace for exactly one preview deployment + session version.
// The trailing '/' boundary means '/th/preview' ink can never match or be
// reset by '/th/preview2' (or any other preview path), and the item id
// itself carries its family version (e.g. th-p3-money@v1:...). Learner ink
// ('pocket-laoshi-ink-v1@...') is a different namespace, never touched.
export function qaInkPrefix(pathname){
  return QA_INK_PREFIX+'-v'+SESSION_VERSION+'@'+normalizePreviewPath(pathname)+'/';
}
export function qaInkKey(pathname,itemId){
  if(typeof itemId!=='string'||!itemId)fail('bad-item','ink item id required');
  return qaInkPrefix(pathname)+itemId;
}
export function isQaInkKey(pathname,key){
  return typeof key==='string'&&key.startsWith(qaInkPrefix(pathname));
}
export function serializeSession(pool,state){
  validateState(pool,state);
  const raw=JSON.stringify(state);
  if(raw.length>LIMITS.maxSerializedChars)fail('too-large','serialized session too large');
  return raw;
}
export function validateState(pool,state){
  if(!isObj(state)||state.version!==SESSION_VERSION||state.adapterId!==ADAPTER.id||
     state.adapterVersion!==ADAPTER.version||state.sourceCoreCommit!==ADAPTER.sourceCoreCommit||
     state.edition!=='th'||state.synthetic!==true)
    fail('malformed-session','session header mismatch (no migration from other versions/data)');
  checkSeed(state.seed);checkSelection(state.selection);checkCount(state.count);
  if(!Array.isArray(state.itemIds)||state.itemIds.length!==state.count||
     !replayMatches(pool,state))
    fail('malformed-session','item identities do not replay from seed');
  const expectedId='qa002-'+hashText([state.seed,state.selection,state.count,...state.itemIds].join('|'));
  if(state.sessionId!==expectedId)fail('malformed-session','sessionId mismatch');
  if(!Number.isInteger(state.index)||state.index<0||state.index>=state.count||
     !['question','results','revision'].includes(state.view)||typeof state.paused!=='boolean')
    fail('malformed-session','position/view/paused malformed');
  for(const field of ['attempts','drafts','hints'])
    if(!isObj(state[field]))fail('malformed-session',field+' malformed');
  const byId=poolItems(pool);
  for(const [id,rows] of Object.entries(state.attempts)){
    if(!state.itemIds.includes(id)||!Array.isArray(rows)||!rows.length||
       rows.length>LIMITS.maxAttemptsPerItem)fail('malformed-session','attempts malformed');
    for(const row of rows){
      if(!isObj(row)||!RESULTS.includes(row.result)||
         !(row.input===null||(typeof row.input==='string'&&row.input.length<=LIMITS.maxInputChars))||
         mark(byId.get(id),row.input)!==row.result)
        fail('malformed-session','attempt does not re-mark deterministically');
    }
  }
  for(const [id,draft] of Object.entries(state.drafts))
    if(!state.itemIds.includes(id)||typeof draft!=='string'||draft.length>LIMITS.maxInputChars)
      fail('malformed-session','draft malformed');
  for(const [id,shown] of Object.entries(state.hints))
    if(!state.itemIds.includes(id)||shown!==true)fail('malformed-session','hint flag malformed');
  if(state.revision!==totalAttempts(state)||!Number.isSafeInteger(state.revision))
    fail('malformed-session','revision must equal total attempts');
  return state;
}
export function restoreSession(pool,raw){
  if(raw===null||raw===undefined)return null;
  if(typeof raw!=='string'||raw.length>LIMITS.maxSerializedChars)
    fail('malformed-session','stored session malformed');
  let state;try{state=JSON.parse(raw);}catch{fail('malformed-session','stored session is not JSON');}
  return validateState(pool,state);
}
// CAS save/reset: caller presents the exact raw snapshot last read/written
// (null = absent). Any other current value is a recoverable conflict; the
// stored value is left untouched. Readback must match before success.
export function saveSession(storage,key,pool,state,expectedRaw){
  const raw=serializeSession(pool,state);
  let current;try{current=storage.getItem(key);}catch{return {ok:false,reason:'storage'};}
  if(current!==expectedRaw)return {ok:false,reason:'conflict',currentRaw:current};
  try{storage.setItem(key,raw);}catch{return {ok:false,reason:'storage'};}
  let readback;try{readback=storage.getItem(key);}catch{return {ok:false,reason:'storage'};}
  if(readback!==raw)return {ok:false,reason:'readback',currentRaw:readback};
  return {ok:true,raw};
}
export function resetSession(storage,key,expectedRaw){
  let current;try{current=storage.getItem(key);}catch{return {ok:false,reason:'storage'};}
  if(current!==expectedRaw)return {ok:false,reason:'conflict',currentRaw:current};
  try{storage.removeItem(key);}catch{return {ok:false,reason:'storage'};}
  let readback;try{readback=storage.getItem(key);}catch{return {ok:false,reason:'storage'};}
  if(readback!==null)return {ok:false,reason:'readback',currentRaw:readback};
  return {ok:true,raw:null};
}
