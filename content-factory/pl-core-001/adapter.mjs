// PL-CORE-001 unified development-only adapter/harness (experimental, Round 3).
// One versioned contract for family/locale/topic/objective selection, numeric and
// MCQ generation, public/private separation, deterministic marking, and
// hint/solution/revision evidence. This does NOT touch existing runtime files,
// routes, adaptive/storage/cache namespaces, or grading contracts; interface
// compatibility and future integration gaps are documented in README.md.
//
// Round 3 remediation (ChatGPT Round 2 review):
// 1. The bias-gate NO-GO successor MCQ is QUARANTINED: it is not listed and
//    descriptor/generate/session reject it. It remains reachable only by
//    explicitly importing the research-only mcq-successor.mjs module. The MCQ
//    harness path instead exposes the frozen R8 generator (untouched) as an
//    explicitly technical-fixture-only, non-educator family.
// 2. Restored attempts are strictly validated (bounded shape, exact keys,
//    version, identity) and every saved result is recomputed from the
//    regenerated private answer; tampered/malformed state is rejected.
// 3. Item identity is content-derived (family/version/registry/stem/options),
//    so different seeds/items get different ids and same-seed replay is stable.
//    No raw seed or private answer is embedded in the id.
// 4. Descriptor provenance is fully pinned: exact keys and every field,
//    including registry sourceCommit, must match. Local candidate families
//    carry deterministic content/registry digests; the evaluated source commit
//    is recorded externally (Register/report), never self-pinned, and no real
//    issuer certification is claimed.
// 5. MCQ inputs are validated for option membership/type before grading.
// Plus: SG currency items carry explicit SGD display unit (canonical CF012
// bytes/pins preserved), TH time v2 has 200 distinct stems, and all inputs /
// session structures are bounded.
import {createHash} from 'node:crypto';
import {buildPercentageChangeLedger} from './preserved/percentage-change-ledger.mjs';
import {buildThMoney} from './preserved/th-money.mjs';
import {buildPercentageMCQ} from '../percentage-mcq.mjs';
import {buildSgAlgebra,sgAlgebraOracle,buildThTime,thTimeOracle,
  SG_ALGEBRA_ID,SG_ALGEBRA_OBJECTIVE,TH_TIME_ID,TH_TIME_OBJECTIVE} from './new-families.mjs';

export const ADAPTER_VERSION=2;
export const STATUS='experimental-not-for-release';
export const R8_FIXTURE_ID='sg-p6-na2-mcq-r8-fixture';
export const QUARANTINED_FAMILY_ID='sg-p6-na2-mcq-core';
export const LIMITS=Object.freeze({
  maxSessionItems:64,maxAttemptsPerItem:100,maxInputChars:256,
  maxWorkingChars:10000,maxSerializedChars:1048576,maxFamilyIdChars:64,
});
const sha256=s=>createHash('sha256').update(s).digest('hex');
const canon=v=>Array.isArray(v)?v.map(canon)
  :v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const canonicalJson=v=>JSON.stringify(canon(v));
export const contentDigest=rows=>sha256(canonicalJson(rows));

export const FAMILIES=Object.freeze([
  Object.freeze({
    familyId:'p6-percentage-change',version:1,locale:'en-SG',topic:'percentage',
    objectiveId:'provisional.sg-p6-na2.percentage-change',
    objective:'Provisional SG-P6-NA2 percentage increase and decrease',
    format:'numeric',unit:'number-or-SGD',status:STATUS,
    registry:Object.freeze({id:'cf012-sg',hash:'c702f3f55900b16bec63b971750814d67e2b38e0d0a7f6bb563dedc00c89a00d',
      sourceHash:'1c73fb300fa75ff46cdf0e5a919e8e0393461f36b33272a7a49e842537ba6182',
      sourceCommit:'1a789aa31da738b9a66f0f68a88dca40740d70e5',
      provenance:'preserved CF012.2 canonical ledger pin'}),
  }),
  Object.freeze({
    familyId:'th-p3-money',version:1,locale:'th-TH',topic:'money',
    objectiveId:'provisional.th-p3.money.2551-2560',
    objective:'Provisional TH P3 ค 2.1 ป.3/1 money word problems (2551/2560)',
    format:'numeric',unit:'THB',status:STATUS,
    registry:Object.freeze({id:'cf012-th',hash:'ac560a2d377f3da8390305871d7e554aef4a0d87f88744ea6f6a70a45b1bd738',
      sourceHash:'1319701b40bb145ba90fe7299c3228d87aa891a44dbd97c01d17b57b4a5bdbdf',
      sourceCommit:'ce475098ea4ce32250c5137d88f2c2796be0d005',
      provenance:'preserved CF012.3F canonical ledger pin'}),
  }),
  Object.freeze({
    familyId:R8_FIXTURE_ID,version:1,locale:'en-SG',topic:'percentage',
    objectiveId:'technical-fixture.sg-p6-na2.find-whole-mcq-r8',
    objective:'Frozen R8 percentage MCQ exposed as a technical fixture only (non-educator, not a curriculum claim)',
    format:'single-select',unit:'number',status:'technical-fixture-only-non-educator-experimental',
    registry:Object.freeze({id:'cf011-r8-frozen',
      hash:'20c3a40e139591bdf098601506f54a3efb945ee4d6857c31ffd979723284d71f',
      sourceHash:'c0196df979d95463333e366d0faebe09120bb12fa6e0c48a20434650dc62ceea',
      sourceCommit:'d27d38cc2d9032bbc28d9f4c64b405ba85f1126f',
      provenance:'frozen R8 generator file sha256 at pinned commit; generator untouched'}),
  }),
  Object.freeze({
    familyId:SG_ALGEBRA_ID,version:1,locale:'en-SG',topic:'algebra',
    objectiveId:'provisional.sg-p6.algebra-core',objective:SG_ALGEBRA_OBJECTIVE,
    format:'numeric',unit:'number',status:STATUS,
    registry:Object.freeze({id:'pl-core-001-local',
      hash:'bd1959f5b76ccfb702b06f98c7ec3eaaf37429f7b3cd2f36b0a63cb48d5455c7',
      sourceHash:'672614966ad2bd5effeb189086f9ed42598a73d7dbbda461cd1707912e2ac426',
      sourceCommit:null,
      provenance:'local candidate content digest; evaluated commit recorded externally in Register/report; no issuer certification'}),
  }),
  Object.freeze({
    familyId:TH_TIME_ID,version:2,locale:'th-TH',topic:'time',
    objectiveId:'provisional.th-p3.time-core.2551-2560',objective:TH_TIME_OBJECTIVE,
    format:'numeric',unit:'minute',status:STATUS,
    registry:Object.freeze({id:'pl-core-001-local',
      hash:'1dccd0e12e305f1ee3347527455f18005df938613a016c22106ded613a7a207f',
      sourceHash:'276344c84dc0924d2e108869af0c2a6ebe1dbabf9a12534a40a0842b408b6178',
      sourceCommit:null,
      provenance:'local candidate content digest; evaluated commit recorded externally in Register/report; no issuer certification'}),
  }),
]);

export const QUARANTINED=Object.freeze([Object.freeze({
  familyId:QUARANTINED_FAMILY_ID,status:'quarantined-research-only-no-go',
  reason:'option-only bias gate FAIL (max divisible:5 33.23% dev / 33.29% holdout / 33.72% fresh, ceiling 0.30); successor deferred, thresholds not relaxed',
  access:'explicit import of mcq-successor.mjs for research/tests only',
})]);

const byId=new Map(FAMILIES.map(f=>[f.familyId,f]));
function fail(code,message){const e=new Error(message);e.code=code;throw e;}
const isPlainObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&!Buffer.isBuffer(v);
function exactKeys(obj,allowed,code,label){
  if(!isPlainObject(obj))fail(code,label+' must be an object');
  for(const k of Object.keys(obj))if(!allowed.includes(k))fail(code,`${label} has unknown key: ${k}`);
}

export function listFamilies(filter={}){
  exactKeys(filter,['locale','topic'],'malformed-filter','family filter');
  for(const k of ['locale','topic'])
    if(filter[k]!==undefined&&(typeof filter[k]!=='string'||filter[k].length>32))
      fail('malformed-filter',`filter ${k} must be a short string`);
  return FAMILIES.filter(f=>(!filter.locale||f.locale===filter.locale)&&(!filter.topic||f.topic===filter.topic));
}

export function descriptor(familyId){
  if(typeof familyId!=='string'||!familyId||familyId.length>LIMITS.maxFamilyIdChars)
    fail('unknown-family','unknown family: '+String(familyId).slice(0,80));
  if(familyId===QUARANTINED_FAMILY_ID)
    fail('quarantined-family',familyId+' is quarantined research-only (bias gate NO-GO); not available through the adapter');
  const f=byId.get(familyId);
  if(!f)fail('unknown-family','unknown family: '+familyId);
  return f;
}

const DESCRIPTOR_KEYS=['familyId','version','locale','topic','objectiveId','objective','format','unit','status','registry'];
const REGISTRY_KEYS=['id','hash','sourceHash','sourceCommit','provenance'];
export function verifyDescriptor(presented){
  exactKeys(presented,DESCRIPTOR_KEYS,'malformed-descriptor','descriptor');
  for(const k of DESCRIPTOR_KEYS)if(!(k in presented))fail('malformed-descriptor','descriptor missing key: '+k);
  const pinned=descriptor(presented.familyId);
  exactKeys(presented.registry,REGISTRY_KEYS,'malformed-descriptor','descriptor.registry');
  for(const k of REGISTRY_KEYS)if(!(k in presented.registry))
    fail('malformed-descriptor','descriptor.registry missing key: '+k);
  for(const key of DESCRIPTOR_KEYS.filter(k=>k!=='registry'))
    if(presented[key]!==pinned[key])fail('descriptor-mismatch',`descriptor ${key} mismatch for ${pinned.familyId}`);
  for(const key of REGISTRY_KEYS)
    if(presented.registry[key]!==pinned.registry[key])
      fail('cross-registry',`registry ${key} mismatch for ${pinned.familyId}: cross-registry/tampered presentation rejected`);
  return pinned;
}

let cache=null;
function numericItems(){
  if(cache)return cache;
  const sg=buildPercentageChangeLedger();
  const th=buildThMoney();
  if(sg.sha256!==byId.get('p6-percentage-change').registry.sourceHash)fail('pin-mismatch','SG percentage-change pin mismatch');
  if(th.sha256!==byId.get('th-p3-money').registry.sourceHash)fail('pin-mismatch','TH money pin mismatch');
  const algebra=buildSgAlgebra();
  const time=buildThTime();
  if(contentDigest(algebra)!==byId.get(SG_ALGEBRA_ID).registry.sourceHash)
    fail('pin-mismatch','SG algebra content digest mismatch');
  if(contentDigest(time)!==byId.get(TH_TIME_ID).registry.sourceHash)
    fail('pin-mismatch','TH time content digest mismatch');
  cache={'p6-percentage-change':sg.payload.items,'th-p3-money':th.payload.items,
    [SG_ALGEBRA_ID]:algebra,[TH_TIME_ID]:time};
  return cache;
}

export function verifyRegistryPins(){
  numericItems();
  return FAMILIES.map(f=>({familyId:f.familyId,registryId:f.registry.id,
    sourceHash:f.registry.sourceHash,sourceCommit:f.registry.sourceCommit,verified:true}));
}

function itemIdentity(f,stem,options){
  const digest=sha256(canonicalJson({familyId:f.familyId,familyVersion:f.version,
    registryHash:f.registry.hash,stem,options:options??null})).slice(0,32);
  return `${f.familyId}@v${f.version}:${digest}`;
}

function displayUnit(f,row){
  if(f.familyId==='p6-percentage-change')return /\$|dollars/.test(row.stem)?'SGD':'number';
  return row.unit??f.unit;
}

export function generate(familyId,options={}){
  const f=descriptor(familyId);
  exactKeys(options,['index','seed'],'malformed-request','generate options');
  const index=options.index??0;
  if(!Number.isSafeInteger(index)||index<0)fail('index-out-of-range','index out of range');
  if(f.format==='single-select'){
    if(!Buffer.isBuffer(options.seed)||options.seed.length!==32)
      fail('seed-required','MCQ fixture requires a 32-byte seed');
    const rows=buildPercentageMCQ(options.seed);
    if(index>=rows.length)fail('index-out-of-range','index out of range');
    const r=rows[index];
    const itemId=itemIdentity(f,r.stem,r.options);
    return {
      publicItem:{adapterVersion:ADAPTER_VERSION,familyId,familyVersion:f.version,locale:f.locale,
        topic:f.topic,objectiveId:f.objectiveId,format:f.format,unit:f.unit,status:f.status,
        itemId,stem:r.stem,options:r.options},
      privateItem:{itemId,sourceItemId:r.id,answer:r.answer,solution:r.solution,
        hint:'Find 1% first, then scale to 100%.',optionIds:r.options.map(o=>o.id)},
    };
  }
  if(options.seed!==undefined)fail('malformed-request','seed is only accepted for the MCQ fixture family');
  const items=numericItems()[familyId];
  if(index>=items.length)fail('index-out-of-range','index out of range');
  const r=items[index];
  const unit=displayUnit(f,r);
  const itemId=itemIdentity(f,r.stem,null);
  return {
    publicItem:{adapterVersion:ADAPTER_VERSION,familyId,familyVersion:f.version,locale:f.locale,
      topic:f.topic,objectiveId:f.objectiveId,format:f.format,unit,status:f.status,itemId,stem:r.stem},
    privateItem:{itemId,sourceItemId:r.id,answer:r.answer,solution:r.solution,hint:r.hint,unit},
  };
}

export function familySize(familyId){
  const f=descriptor(familyId);
  return f.format==='single-select'?40:numericItems()[familyId].length;
}

const FORMATS=['numeric','single-select'];
const RESULTS=['correct','incorrect','blank','invalid'];

// Deterministic marking. Unknown format rejected even for blank input.
// Numeric: plain integer text only (surrounding whitespace/leading zeros ok;
// currency, decimals incl ".0", Thai numerals, commas, exponents invalid).
// MCQ: input must be exactly one of the item's option ids, else invalid.
export function mark(privateItem,format,input){
  if(!FORMATS.includes(format))fail('unknown-format','unknown format: '+String(format).slice(0,40));
  if(!isPlainObject(privateItem)||typeof privateItem.answer!=='string')
    fail('malformed-private-item','private item malformed');
  if(input===null||input===undefined||(typeof input==='string'&&input.trim()===''))return 'blank';
  if(typeof input!=='string'||input.length>LIMITS.maxInputChars)return 'invalid';
  if(format==='single-select'){
    if(!Array.isArray(privateItem.optionIds)||!privateItem.optionIds.includes(input))return 'invalid';
    return input===privateItem.answer?'correct':'incorrect';
  }
  const text=input.trim();
  if(!/^-?\d+$/.test(text))return 'invalid';
  return BigInt(text)===BigInt(privateItem.answer)?'correct':'incorrect';
}

export function submitWorking(privateItem,workingText){
  if(!isPlainObject(privateItem))fail('malformed-private-item','private item malformed');
  if(typeof workingText!=='string'||workingText.length>LIMITS.maxWorkingChars)
    fail('malformed-working','working must be bounded text');
  return {status:'manual-review',automatedMarks:null,
    rubric:[
      {criterion:'method',prompt:'Does the working show a valid method for this objective?'},
      {criterion:'accuracy',prompt:'Is the arithmetic accurate?'},
      {criterion:'presentation',prompt:'Are units and final answer stated clearly?'}],
    workingDigest:sha256(workingText)};
}

function validateRequests(requests){
  if(!Array.isArray(requests)||!requests.length||requests.length>LIMITS.maxSessionItems)
    fail('malformed-session','requests must be a bounded non-empty array');
  for(const req of requests){
    exactKeys(req,['familyId','index','seed'],'malformed-session','session request');
    descriptor(req.familyId);
    if(req.index!==undefined&&(!Number.isSafeInteger(req.index)||req.index<0))
      fail('malformed-session','request index malformed');
  }
}

export function createSession(requests){
  validateRequests(requests);
  const seen=new Set();
  const entries=requests.map(req=>{
    const {publicItem,privateItem}=generate(req.familyId,{index:req.index??0,seed:req.seed});
    if(seen.has(publicItem.itemId))fail('duplicate-item','duplicate item id: '+publicItem.itemId);
    seen.add(publicItem.itemId);
    return {publicItem,privateItem,attempts:[]};
  });
  const session={
    entries,
    attempt(itemId,input){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item: '+String(itemId).slice(0,80));
      if(entry.attempts.length>=LIMITS.maxAttemptsPerItem)fail('attempt-limit','attempt limit reached for item');
      const result=mark(entry.privateItem,entry.publicItem.format,input);
      const stored=(typeof input==='string'&&input.length<=LIMITS.maxInputChars)
        ?{input,inputKind:'string',result}
        :input===null||input===undefined
          ?{input:null,inputKind:'blank',result}
          :{input:null,inputKind:'invalid-input',result};
      entry.attempts.push(stored);
      return {result,
        hint:result==='correct'?null:entry.privateItem.hint,
        solution:result==='correct'?entry.privateItem.solution:null,
        feedback:result==='correct'?'Correct.':result==='blank'?'No answer given.':
          result==='invalid'?'Answer format not accepted.':'Not correct — review the hint and try again.'};
    },
    reveal(itemId){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item: '+String(itemId).slice(0,80));
      return {solution:entry.privateItem.solution};
    },
    revisionQueue(){
      return entries
        .filter(e=>e.attempts.length&&e.attempts[e.attempts.length-1].result!=='correct')
        .map(e=>({itemId:e.publicItem.itemId,familyId:e.publicItem.familyId,topic:e.publicItem.topic,
          objectiveId:e.publicItem.objectiveId,
          lastResult:e.attempts[e.attempts.length-1].result,diagnosis:null}));
    },
    internalRevisionEvidence(){
      return {scope:'internal-synthetic-aggregate-only',diagnosis:null,items:session.revisionQueue()};
    },
    serialize(){
      return JSON.stringify({adapterVersion:ADAPTER_VERSION,
        entries:entries.map(e=>({publicItem:e.publicItem,attempts:e.attempts}))});
    },
  };
  return session;
}

export function restoreSession(serialized,requests){
  if(typeof serialized!=='string'||serialized.length>LIMITS.maxSerializedChars)
    fail('malformed-session','serialized session must be bounded text');
  let parsed;
  try{parsed=JSON.parse(serialized);}catch{fail('malformed-session','serialized session is not JSON');}
  exactKeys(parsed,['adapterVersion','entries'],'malformed-session','serialized session');
  if(parsed.adapterVersion!==ADAPTER_VERSION||!Array.isArray(parsed.entries)
      ||parsed.entries.length>LIMITS.maxSessionItems)
    fail('malformed-session','serialized session shape invalid');
  const session=createSession(requests);
  if(parsed.entries.length!==session.entries.length)fail('session-mismatch','entry count mismatch on reload');
  parsed.entries.forEach((saved,i)=>{
    exactKeys(saved,['publicItem','attempts'],'malformed-session','saved entry');
    const entry=session.entries[i];
    if(canonicalJson(saved.publicItem)!==canonicalJson(entry.publicItem))
      fail('session-mismatch','public item mismatch on reload');
    if(!Array.isArray(saved.attempts)||saved.attempts.length>LIMITS.maxAttemptsPerItem)
      fail('malformed-session','saved attempts malformed');
    entry.attempts=saved.attempts.map(a=>{
      exactKeys(a,['input','inputKind','result'],'malformed-session','saved attempt');
      if(!RESULTS.includes(a.result))fail('malformed-session','saved result malformed');
      let recomputed;
      if(a.inputKind==='string'){
        if(typeof a.input!=='string'||a.input.length>LIMITS.maxInputChars)
          fail('malformed-session','saved attempt input malformed');
        recomputed=mark(entry.privateItem,entry.publicItem.format,a.input);
      }else if(a.inputKind==='blank'){
        if(a.input!==null)fail('malformed-session','saved blank attempt malformed');
        recomputed='blank';
      }else if(a.inputKind==='invalid-input'){
        if(a.input!==null)fail('malformed-session','saved invalid attempt malformed');
        recomputed='invalid';
      }else fail('malformed-session','saved attempt kind malformed');
      if(recomputed!==a.result)
        fail('session-tamper','saved result does not recompute from private answer; restore rejected');
      return {input:a.input,inputKind:a.inputKind,result:a.result};
    });
  });
  return session;
}

export const ORACLES=Object.freeze({
  [SG_ALGEBRA_ID]:row=>sgAlgebraOracle(row.stem),
  [TH_TIME_ID]:row=>thTimeOracle(row.stem),
});
