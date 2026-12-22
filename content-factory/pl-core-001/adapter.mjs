// PL-CORE-001 unified development-only adapter/harness (experimental).
// One versioned contract for family/locale/topic/objective selection, numeric and
// MCQ generation, public/private separation, deterministic marking, and
// hint/solution/revision evidence. This does NOT touch existing runtime files,
// routes, adaptive/storage/cache namespaces, or grading contracts; interface
// compatibility and future integration gaps are documented in README.md.
import {createHash} from 'node:crypto';
import {buildPercentageChangeLedger} from './preserved/percentage-change-ledger.mjs';
import {buildThMoney} from './preserved/th-money.mjs';
import {buildSuccessorMCQ,successorOracle} from './mcq-successor.mjs';
import {buildSgAlgebra,sgAlgebraOracle,buildThTime,thTimeOracle,
  SG_ALGEBRA_ID,SG_ALGEBRA_OBJECTIVE,TH_TIME_ID,TH_TIME_OBJECTIVE} from './new-families.mjs';

export const ADAPTER_VERSION=1;
export const STATUS='experimental-not-for-release';

// Registry identities are pinned and kept separate: no silent cross-registry
// issuance/reissue. Presenting an item under another registry is rejected.
export const FAMILIES=Object.freeze([
  Object.freeze({
    familyId:'p6-percentage-change',version:1,locale:'en-SG',topic:'percentage',
    objectiveId:'provisional.sg-p6-na2.percentage-change',
    objective:'Provisional SG-P6-NA2 percentage increase and decrease',
    format:'numeric',unit:'number',
    registry:Object.freeze({id:'cf012-sg',hash:'c702f3f55900b16bec63b971750814d67e2b38e0d0a7f6bb563dedc00c89a00d',
      sourceHash:'1c73fb300fa75ff46cdf0e5a919e8e0393461f36b33272a7a49e842537ba6182',
      sourceCommit:'1a789aa31da738b9a66f0f68a88dca40740d70e5'}),
  }),
  Object.freeze({
    familyId:'th-p3-money',version:1,locale:'th-TH',topic:'money',
    objectiveId:'provisional.th-p3.money.2551-2560',
    objective:'Provisional TH P3 ค 2.1 ป.3/1 money word problems (2551/2560)',
    format:'numeric',unit:'THB',
    registry:Object.freeze({id:'cf012-th',hash:'ac560a2d377f3da8390305871d7e554aef4a0d87f88744ea6f6a70a45b1bd738',
      sourceHash:'1319701b40bb145ba90fe7299c3228d87aa891a44dbd97c01d17b57b4a5bdbdf',
      sourceCommit:'ce475098ea4ce32250c5137d88f2c2796be0d005'}),
  }),
  Object.freeze({
    familyId:'sg-p6-na2-mcq-core',version:1,locale:'en-SG',topic:'percentage',
    objectiveId:'provisional.sg-p6-na2.find-whole-mcq-successor',
    objective:'Provisional SG-P6-NA2 percentage: find whole given part and percent (successor MCQ, bias gate NO-GO, R8 retained)',
    format:'single-select',unit:'number',
    registry:Object.freeze({id:'pl-core-001',hash:null,sourceHash:null,sourceCommit:null}),
  }),
  Object.freeze({
    familyId:SG_ALGEBRA_ID,version:1,locale:'en-SG',topic:'algebra',
    objectiveId:'provisional.sg-p6.algebra-core',objective:SG_ALGEBRA_OBJECTIVE,
    format:'numeric',unit:'number',
    registry:Object.freeze({id:'pl-core-001',hash:null,sourceHash:null,sourceCommit:null}),
  }),
  Object.freeze({
    familyId:TH_TIME_ID,version:1,locale:'th-TH',topic:'time',
    objectiveId:'provisional.th-p3.time-core.2551-2560',objective:TH_TIME_OBJECTIVE,
    format:'numeric',unit:'minute',
    registry:Object.freeze({id:'pl-core-001',hash:null,sourceHash:null,sourceCommit:null}),
  }),
]);

const byId=new Map(FAMILIES.map(f=>[f.familyId,f]));

export function listFamilies({locale,topic}={}){
  return FAMILIES.filter(f=>(!locale||f.locale===locale)&&(!topic||f.topic===topic));
}

function fail(code,message){const e=new Error(message);e.code=code;throw e;}

export function descriptor(familyId){
  const f=byId.get(familyId);
  if(!f)fail('unknown-family','unknown family: '+familyId);
  return f;
}

// Verify a presented descriptor still matches the pinned identity.
// Tampered registry hash / version / objective is rejected fail-closed.
export function verifyDescriptor(presented){
  if(!presented||typeof presented!=='object')fail('malformed-descriptor','descriptor must be an object');
  const pinned=descriptor(presented.familyId);
  for(const key of ['version','locale','topic','objectiveId','format','unit'])
    if(presented[key]!==pinned[key])fail('descriptor-mismatch',`descriptor ${key} mismatch for ${pinned.familyId}`);
  const reg=presented.registry;
  if(!reg||reg.id!==pinned.registry.id||reg.hash!==pinned.registry.hash||reg.sourceHash!==pinned.registry.sourceHash)
    fail('cross-registry',`registry identity mismatch for ${pinned.familyId}: cross-registry presentation rejected`);
  return pinned;
}

let cache=null;
function numericItems(){
  if(cache)return cache;
  const sg=buildPercentageChangeLedger();
  const th=buildThMoney();
  if(sg.sha256!==byId.get('p6-percentage-change').registry.sourceHash)fail('pin-mismatch','SG percentage-change pin mismatch');
  if(th.sha256!==byId.get('th-p3-money').registry.sourceHash)fail('pin-mismatch','TH money pin mismatch');
  cache={
    'p6-percentage-change':sg.payload.items,
    'th-p3-money':th.payload.items,
    [SG_ALGEBRA_ID]:buildSgAlgebra(),
    [TH_TIME_ID]:buildThTime(),
  };
  return cache;
}

// generate(familyId, {index} | {seed}) -> {publicItem, privateItem}
// publicItem never contains answer, solution, or misconception codes.
export function generate(familyId,{index=0,seed}={}){
  const f=descriptor(familyId);
  if(f.format==='single-select'){
    if(!Buffer.isBuffer(seed)||seed.length!==32)fail('seed-required','MCQ family requires a 32-byte seed');
    const rows=buildSuccessorMCQ(seed);
    if(!Number.isSafeInteger(index)||index<0||index>=rows.length)fail('index-out-of-range','index out of range');
    const r=rows[index];
    return {
      publicItem:{adapterVersion:ADAPTER_VERSION,familyId,familyVersion:f.version,locale:f.locale,
        topic:f.topic,objectiveId:f.objectiveId,format:f.format,unit:f.unit,
        itemId:r.id,stem:r.stem,options:r.options},
      privateItem:{itemId:r.id,answer:r.answer,solution:r.solution,
        hint:'Find 1% first, then scale to 100%.',
        privateOptionCodes:r.privateOptionCodes,oracleAnswer:String(successorOracle(r))},
    };
  }
  const items=numericItems()[familyId];
  if(!Number.isSafeInteger(index)||index<0||index>=items.length)fail('index-out-of-range','index out of range');
  const r=items[index];
  return {
    publicItem:{adapterVersion:ADAPTER_VERSION,familyId,familyVersion:f.version,locale:f.locale,
      topic:f.topic,objectiveId:f.objectiveId,format:f.format,unit:f.unit,
      itemId:r.id,stem:r.stem},
    privateItem:{itemId:r.id,answer:r.answer,solution:r.solution,hint:r.hint},
  };
}

export function familySize(familyId){
  const f=descriptor(familyId);
  return f.format==='single-select'?40:numericItems()[familyId].length;
}

// Deterministic marking. Blank is a distinct outcome, never conflated with
// incorrect. Numeric contract is plain integer only (preserved CF012 contract):
// currency symbols, decimals, Thai numerals etc. are invalid, not incorrect.
export function mark(privateItem,format,input){
  if(input===null||input===undefined||(typeof input==='string'&&input.trim()===''))return 'blank';
  if(format==='single-select'){
    if(typeof input!=='string')return 'invalid';
    return input===privateItem.answer?'correct':'incorrect';
  }
  if(format==='numeric'){
    if(typeof input!=='string'||!/^-?\d+$/.test(input.trim()))return 'invalid';
    return BigInt(input.trim())===BigInt(privateItem.answer)?'correct':'incorrect';
  }
  fail('unknown-format','unknown format: '+format);
}

// Structured/working evidence: provisional manual rubric only.
// No automated method marks are awarded.
export function submitWorking(privateItem,workingText){
  if(typeof workingText!=='string')fail('malformed-working','working must be text');
  return {
    status:'manual-review',automatedMarks:null,
    rubric:[
      {criterion:'method',prompt:'Does the working show a valid method for this objective?'},
      {criterion:'accuracy',prompt:'Is the arithmetic accurate?'},
      {criterion:'presentation',prompt:'Are units and final answer stated clearly?'},
    ],
    workingDigest:createHash('sha256').update(workingText).digest('hex'),
  };
}

// Local synthetic session harness: deterministic replay, serialize/restore
// (reload), attempt recording, revision queue. No learner data; synthetic only.
// A single wrong MCQ answer never produces a diagnosis: revision evidence
// records the private code for aggregate analysis but feedback stays generic.
export function createSession(requests){
  if(!Array.isArray(requests)||!requests.length)fail('malformed-session','requests required');
  const seen=new Set();
  const entries=requests.map(req=>{
    if(!req||typeof req!=='object')fail('malformed-session','request must be an object');
    const {publicItem,privateItem}=generate(req.familyId,{index:req.index??0,seed:req.seed});
    if(seen.has(publicItem.itemId))fail('duplicate-item','duplicate item id: '+publicItem.itemId);
    seen.add(publicItem.itemId);
    return {publicItem,privateItem,attempts:[]};
  });
  const session={
    entries,
    attempt(itemId,input){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item: '+itemId);
      const result=mark(entry.privateItem,entry.publicItem.format,input);
      entry.attempts.push({input:typeof input==='string'?input:null,result});
      return {
        result,
        hint:result==='correct'?null:entry.privateItem.hint,
        solution:result==='correct'?entry.privateItem.solution:null,
        feedback:result==='correct'?'Correct.':result==='blank'?'No answer given.':
          result==='invalid'?'Answer format not accepted.':'Not correct — review the hint and try again.',
      };
    },
    reveal(itemId){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)fail('unknown-item','unknown item: '+itemId);
      return {solution:entry.privateItem.solution};
    },
    revisionQueue(){
      return entries
        .filter(e=>e.attempts.length&&e.attempts[e.attempts.length-1].result!=='correct')
        .map(e=>({itemId:e.publicItem.itemId,familyId:e.publicItem.familyId,topic:e.publicItem.topic,
          objectiveId:e.publicItem.objectiveId,
          lastResult:e.attempts[e.attempts.length-1].result,
          // Aggregate-only private code; not a learner diagnosis.
          privateOptionCode:e.privateItem.privateOptionCodes?.[e.attempts[e.attempts.length-1].input]??null,
          diagnosis:null}));
    },
    serialize(){
      return JSON.stringify({adapterVersion:ADAPTER_VERSION,
        entries:entries.map(e=>({publicItem:e.publicItem,attempts:e.attempts}))});
    },
  };
  return session;
}

// Reload: public state restores exactly; private items are regenerated from the
// same requests (deterministic replay) and matched by item id.
export function restoreSession(serialized,requests){
  let parsed;
  try{parsed=JSON.parse(serialized);}catch{fail('malformed-session','serialized session is not JSON');}
  if(!parsed||parsed.adapterVersion!==ADAPTER_VERSION||!Array.isArray(parsed.entries))
    fail('malformed-session','serialized session shape invalid');
  const session=createSession(requests);
  if(parsed.entries.length!==session.entries.length)fail('session-mismatch','entry count mismatch on reload');
  parsed.entries.forEach((saved,i)=>{
    const entry=session.entries[i];
    if(saved.publicItem?.itemId!==entry.publicItem.itemId)fail('session-mismatch','item id mismatch on reload');
    if(JSON.stringify(saved.publicItem)!==JSON.stringify(entry.publicItem))
      fail('session-mismatch','public item mismatch on reload');
    entry.attempts=saved.attempts;
  });
  return session;
}

export const ORACLES=Object.freeze({
  [SG_ALGEBRA_ID]:row=>sgAlgebraOracle(row.stem),
  [TH_TIME_ID]:row=>thTimeOracle(row.stem),
});
