// PL-APP-001 successor replay/session core v3 (browser-compatible, no Node APIs).
// Fixes PL-CORE-001 residual warnings without modifying frozen 7005d818:
// 1. Type/length are validated before whitespace-blank classification, so an
//    oversized all-space string is invalid and round-trips as invalid.
// 2. A coherent aggregate serialized budget is enforced before every mutation
//    and at serialization. A rejected mutation changes nothing; no allowed
//    in-memory state can serialize to a snapshot restore refuses for size.
// Local replay validation is integrity checking, not authenticated security.
export const SESSION_VERSION=3;
export const LIMITS=Object.freeze({
  maxSessionItems:64,
  maxAttemptsPerItem:100,
  maxInputChars:256,
  maxWorkingChars:10000,
  maxSerializedChars:262144,
});
const RESULTS=['correct','incorrect','blank','invalid'];
const FORMATS=['numeric','single-select'];
function fail(code,message){const e=new Error(message);e.code=code;throw e;}
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function exactKeys(obj,allowed,label){
  if(!isObj(obj))fail('malformed-session',label+' must be an object');
  for(const k of Object.keys(obj))if(!allowed.includes(k))fail('malformed-session',label+' unknown key: '+k);
  for(const k of allowed)if(!(k in obj))fail('malformed-session',label+' missing key: '+k);
}
const canon=v=>Array.isArray(v)?v.map(canon):isObj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
export const canonicalJson=v=>JSON.stringify(canon(v));
function digest(text){ // cyrb53, explicitly non-cryptographic working fingerprint
  let h1=0xdeadbeef,h2=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0');
}

export function mark(privateItem,format,input){
  if(!FORMATS.includes(format))fail('unknown-format','unknown format');
  if(!isObj(privateItem)||typeof privateItem.answer!=='string')fail('malformed-private-item','private item malformed');
  if(input===null||input===undefined)return 'blank';
  // Length/type first: >256 spaces must not become blank.
  if(typeof input!=='string'||input.length>LIMITS.maxInputChars)return 'invalid';
  if(input.trim()==='')return 'blank';
  if(format==='single-select'){
    if(!Array.isArray(privateItem.optionIds)||!privateItem.optionIds.includes(input))return 'invalid';
    return input===privateItem.answer?'correct':'incorrect';
  }
  const text=input.trim();
  if(!/^-?\d+$/.test(text))return 'invalid';
  return BigInt(text)===BigInt(privateItem.answer)?'correct':'incorrect';
}
function storedAttempt(privateItem,format,input,working){
  const result=mark(privateItem,format,input);
  let base;
  if(typeof input==='string'&&input.length<=LIMITS.maxInputChars)base={input,inputKind:'string',result};
  else if(input===null||input===undefined)base={input:null,inputKind:'blank',result};
  else base={input:null,inputKind:'invalid-input',result};
  if(working!==undefined){
    if(typeof working!=='string'||working.length>LIMITS.maxWorkingChars)fail('malformed-working','working must be bounded text');
    base.workingDigest=working?digest(working):null;
    base.workingStatus=working?'manual-review':'none';
  }
  return base;
}
function snapshotObject(session,entries=session.entries,revision=session.revision){
  return {sessionVersion:SESSION_VERSION,edition:session.edition,fixtureVersion:session.fixtureVersion,
    revision,entries:entries.map(e=>({publicItem:e.publicItem,attempts:e.attempts}))};
}
function serializeObject(obj){
  const text=JSON.stringify(obj);
  if(text.length>LIMITS.maxSerializedChars)fail('serialized-budget-exceeded',
    `serialized session ${text.length} exceeds aggregate budget ${LIMITS.maxSerializedChars}`);
  return text;
}
export function createSession({edition,fixtureVersion=1,items}={}){
  if(!['sg','th'].includes(edition))fail('malformed-session','edition must be sg or th');
  if(!Array.isArray(items)||!items.length||items.length>LIMITS.maxSessionItems)
    fail('malformed-session','items must be a bounded non-empty array');
  const seen=new Set();
  const entries=items.map(item=>{
    if(!isObj(item)||!isObj(item.publicItem)||!isObj(item.privateItem))fail('malformed-session','fixture item malformed');
    const id=item.publicItem.itemId;
    if(typeof id!=='string'||!id||seen.has(id))fail('duplicate-item','duplicate/missing item id');
    if(item.publicItem.familyId==='sg-p6-na2-mcq-core')fail('quarantined-family','quarantined successor rejected');
    seen.add(id);
    return {publicItem:item.publicItem,privateItem:item.privateItem,attempts:[]};
  });
  const session={edition,fixtureVersion,revision:0,entries,
    attempt(itemId,input,options={}){
      exactKeys(options,Object.keys(options).filter(k=>k==='working'),'attempt options');
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item');
      if(entry.attempts.length>=LIMITS.maxAttemptsPerItem)fail('attempt-limit','attempt limit reached');
      const stored=storedAttempt(entry.privateItem,entry.publicItem.format,input,options.working);
      const prospective=entries.map(e=>e===entry?{...e,attempts:[...e.attempts,stored]}:e);
      serializeObject(snapshotObject(session,prospective,session.revision+1)); // budget before mutation
      entry.attempts.push(stored);session.revision++;
      return {result:stored.result,hint:stored.result==='correct'?null:entry.privateItem.hint,
        solution:stored.result==='correct'?entry.privateItem.solution:null,
        workingStatus:stored.workingStatus??'none',automatedMethodMarks:null,diagnosis:null};
    },
    reveal(itemId){const e=entries.find(x=>x.publicItem.itemId===itemId);if(!e)fail('unknown-item','unknown item');
      return {solution:e.privateItem.solution,answer:e.privateItem.answer};},
    revisionQueue(){return entries.filter(e=>e.attempts.length&&e.attempts.at(-1).result!=='correct')
      .map(e=>({itemId:e.publicItem.itemId,familyId:e.publicItem.familyId,topic:e.publicItem.topic,
        objectiveId:e.publicItem.objectiveId,lastResult:e.attempts.at(-1).result,diagnosis:null}));},
    serialize(){return serializeObject(snapshotObject(session));},
  };
  serializeObject(snapshotObject(session)); // creation itself must be restorable
  return session;
}
function validateAttempt(a,entry){
  const allowed=a.workingDigest!==undefined||a.workingStatus!==undefined
    ?['input','inputKind','result','workingDigest','workingStatus']:['input','inputKind','result'];
  exactKeys(a,allowed,'saved attempt');
  if(!RESULTS.includes(a.result))fail('malformed-session','saved result malformed');
  let recomputed;
  if(a.inputKind==='string'){
    if(typeof a.input!=='string'||a.input.length>LIMITS.maxInputChars)fail('malformed-session','saved input malformed');
    recomputed=mark(entry.privateItem,entry.publicItem.format,a.input);
  }else if(a.inputKind==='blank'){
    if(a.input!==null)fail('malformed-session','saved blank malformed');recomputed='blank';
  }else if(a.inputKind==='invalid-input'){
    if(a.input!==null)fail('malformed-session','saved invalid malformed');recomputed='invalid';
  }else fail('malformed-session','saved attempt kind malformed');
  if(recomputed!==a.result)fail('session-tamper','saved result does not recompute');
  if(allowed.length===5){
    if(!(a.workingDigest===null||/^[0-9a-f]{16}$/.test(a.workingDigest)))fail('malformed-session','working digest malformed');
    if(!['none','manual-review'].includes(a.workingStatus))fail('malformed-session','working status malformed');
    if((a.workingDigest===null)!==(a.workingStatus==='none'))fail('malformed-session','working fields inconsistent');
  }
  return {...a};
}
export function restoreSession(serialized,{edition,fixtureVersion=1,items}={}){
  if(typeof serialized!=='string'||serialized.length>LIMITS.maxSerializedChars)
    fail('malformed-session','serialized session must be bounded text');
  let parsed;try{parsed=JSON.parse(serialized);}catch{fail('malformed-session','serialized session is not JSON');}
  exactKeys(parsed,['sessionVersion','edition','fixtureVersion','revision','entries'],'serialized session');
  if(parsed.sessionVersion!==SESSION_VERSION)fail('unsupported-session-version',
    'session version '+String(parsed.sessionVersion)+' requires explicit migration; historical data is not reinterpreted');
  if(parsed.edition!==edition||parsed.fixtureVersion!==fixtureVersion)fail('session-mismatch','edition/fixture mismatch');
  if(!Number.isSafeInteger(parsed.revision)||parsed.revision<0)fail('malformed-session','revision malformed');
  if(!Array.isArray(parsed.entries)||parsed.entries.length>LIMITS.maxSessionItems)fail('malformed-session','entries malformed');
  const session=createSession({edition,fixtureVersion,items});
  if(parsed.entries.length!==session.entries.length)fail('session-mismatch','entry count mismatch');
  parsed.entries.forEach((saved,i)=>{
    exactKeys(saved,['publicItem','attempts'],'saved entry');
    const entry=session.entries[i];
    if(canonicalJson(saved.publicItem)!==canonicalJson(entry.publicItem))fail('session-mismatch','public item mismatch');
    if(!Array.isArray(saved.attempts)||saved.attempts.length>LIMITS.maxAttemptsPerItem)fail('malformed-session','attempts malformed');
    entry.attempts=saved.attempts.map(a=>validateAttempt(a,entry));
  });
  session.revision=parsed.revision;
  serializeObject(snapshotObject(session));
  return session;
}
// Explicit v2 -> v3 migration. Valid bounded v2 data is recomputed and copied;
// oversized/ambiguous historical attempts are rejected, never truncated or
// silently reclassified.
export function migrateV2Session(serialized,{edition,fixtureVersion=1,items}={}){
  if(typeof serialized!=='string'||serialized.length>1048576)fail('malformed-session','v2 snapshot too large');
  let p;try{p=JSON.parse(serialized);}catch{fail('malformed-session','v2 snapshot is not JSON');}
  exactKeys(p,['adapterVersion','entries'],'v2 session');
  if(p.adapterVersion!==2||!Array.isArray(p.entries))fail('unsupported-session-version','not a v2 session');
  const session=createSession({edition,fixtureVersion,items});
  if(p.entries.length!==session.entries.length)fail('session-mismatch','v2 entry count mismatch');
  p.entries.forEach((saved,i)=>{
    exactKeys(saved,['publicItem','attempts'],'v2 entry');
    const entry=session.entries[i];
    if(canonicalJson(saved.publicItem)!==canonicalJson(entry.publicItem))fail('session-mismatch','v2 public item mismatch');
    if(!Array.isArray(saved.attempts)||saved.attempts.length>LIMITS.maxAttemptsPerItem)fail('malformed-session','v2 attempts malformed');
    entry.attempts=saved.attempts.map(a=>validateAttempt(a,entry));
  });
  session.revision=1;
  return session; // serialize() enforces v3 aggregate budget; caller handles rejection
}
export function saveSession(storage,key,session,{expectedRevision}={}){
  const snapshot=session.serialize();
  let before=null;
  try{before=storage.getItem(key);}catch(e){return {ok:false,code:'storage-unavailable',recoverable:true,snapshot,error:String(e?.message||e)};}
  if(expectedRevision!==undefined&&before!==null){
    let rev;try{rev=JSON.parse(before).revision;}catch{rev=undefined;}
    if(rev!==expectedRevision)return {ok:false,code:'storage-conflict',recoverable:true,snapshot,
      error:'Saved QA session changed elsewhere; in-memory session retained.'};
  }
  try{
    storage.setItem(key,snapshot);
    if(storage.getItem(key)!==snapshot)throw Error('readback mismatch');
    return {ok:true,revision:session.revision,bytes:snapshot.length};
  }catch(e){
    // Do not delete/replace the previous value on failure; caller keeps memory
    // state and can export snapshot / retry after freeing space.
    return {ok:false,code:'storage-write-failed',recoverable:true,snapshot,error:String(e?.message||e)};
  }
}
export function isLocalQaEnabled(locationLike){
  const host=locationLike?.hostname??'';
  const protocol=locationLike?.protocol??'';
  const params=new URLSearchParams(locationLike?.search??'');
  return params.get('qa')==='pl-app-001'&&
    (protocol==='file:'||['localhost','127.0.0.1','::1','[::1]'].includes(host));
}
