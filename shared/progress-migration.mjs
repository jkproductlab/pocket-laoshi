// Explicitly allowlisted one-way migration of synthetic V0.3 QA learning records.
// Never migrate production, other editions, older previews, exams or student accounts.
import {loadRevision,serializeRevision} from './revision.mjs';
import {loadPoints,serializePoints} from './points.mjs';
import {restoreMission,dayKey} from './mission.mjs';
const PACKS={sg:'sg-p6-maths',th:'th-p3-maths'};
export function migrationKeys(path,packId){
 const match=/^\/pocket-laoshi-staging\/(v0301|v032|v035|v035-integrated|v0351|v0353|v03531|v03532)\/(sg|th)\/preview(?:\/index\.html|\/)?$/.exec(path);
 if(!match||PACKS[match[2]]!==packId)return null;
 const version=match[1],ed=match[2],base='/pocket-laoshi-staging/',key=v=>'pocket-laoshi-staging-'+v+'-adaptive-v1-'+packId+'-revision@'+base+v+'/'+ed+'/preview';
 const prior=version==='v03532'?'v03531':version==='v03531'?'v0353':version==='v0353'?'v0352':version==='v0351'?'v035-integrated':version==='v035-integrated'?'v035':version==='v035'?'v034':version==='v032'?'v0301':'v030';
 const fallback=version.startsWith('v035')?prior:'v030';
 const candidates=version==='v03532'?['v03531','v0353','v0352','v0351','v035-integrated','v035','v034']:version==='v03531'?['v0353','v0352','v0351','v035-integrated','v035','v034']:version==='v0353'?['v0352','v0351','v035-integrated','v035','v034']:version==='v0351'?['v035-integrated','v035','v034']:[...new Set([prior,fallback])];
 return {source:key(prior),target:key(version),fallback:key(fallback),version,ed,prior,fallbackVersion:fallback,candidates};
}
export function migratePreviewProgress({storage,path,packId,targetKey,items,historyKey=null,now=Date.now()}){
 const keys=migrationKeys(path,packId);if(!keys||keys.target!==targetKey)return {status:'not-applicable',copied:0};
 if(['v0353','v03531','v03532'].includes(keys.version))return migrateReliable({storage,keys,packId,items,historyKey,now});
 let copied=0;
 try{
  const marker=keys.target+'-migration-v2';
  const sourceMarker=keys.target+'-migration-source-v1';
  const historyName=keys.ed==='sg'?'sg-history':'th-v2-draft-progress';
  const hk=v=>'pocket-laoshi-staging-'+v+'-'+historyName;
  if(historyKey!==null&&historyKey!==hk(keys.version))return {status:'not-applicable',copied};
  const suffixes=['','-achievement-points-v1','-mission-v1'];
  const revKey=v=>'pocket-laoshi-staging-'+v+'-adaptive-v1-'+packId+'-revision@/pocket-laoshi-staging/'+v+'/'+keys.ed+'/preview';
  // Select one source snapshot for the new remediation version; do not mix generations.
  const pinned=keys.version==='v0351'?storage.getItem(sourceMarker):null;
  if(pinned!==null&&!keys.candidates.includes(pinned))return {status:'storage-error',copied};
  const sourceVersion=keys.version==='v0351'?(pinned??keys.candidates.find(v=>suffixes.some(s=>storage.getItem(revKey(v)+s)!==null)||(historyKey!==null&&storage.getItem(hk(v))!==null))):null;
  const source=sourceVersion?revKey(sourceVersion):keys.source;
  const fallback=sourceVersion?source:keys.fallback;
  const rawHistory=historyKey===null?null:storage.getItem(hk(sourceVersion??keys.prior))??storage.getItem(hk(sourceVersion??keys.fallbackVersion));
  if(storage.getItem(marker)!==null)return {status:'already-checked',copied};
  const present=rawHistory!==null||suffixes.some(s=>storage.getItem(source+s)!==null||storage.getItem(fallback+s)!==null);
  if(!present)return {status:'no-source',copied};
  if(sourceVersion&&pinned===null)storage.setItem(sourceMarker,sourceVersion);
  for(const suffix of suffixes){
   const to=keys.target+suffix,raw=storage.getItem(source+suffix)??storage.getItem(fallback+suffix);
   if(raw===null||storage.getItem(to)!==null)continue;
   let value=null;
   if(suffix===''){const records=loadRevision(raw,items,now);if(Object.keys(records).length)value=serializeRevision(records)}
   else if(suffix==='-achievement-points-v1'){const ledger=loadPoints(raw);ledger.days=ledger.days.filter(d=>d<=dayKey(now));if(ledger.days.length)value=serializePoints(ledger)}
   else {const mission=restoreMission(raw,items,now);if(mission)value=JSON.stringify(mission)}
   if(value!==null){storage.setItem(to,value);copied++}
  }
  if(historyKey!==null&&rawHistory!==null&&storage.getItem(historyKey)===null){
   let src;try{src=JSON.parse(rawHistory)}catch{}
   const history=Object.create(null);
   if(src&&typeof src==='object'&&!Array.isArray(src))for(const item of items){
    const r=Object.hasOwn(src,item.id)?src[item.id]:null;
    if(r&&typeof r.correct==='boolean'&&Number.isSafeInteger(r.attempts)&&r.attempts>0)history[item.id]={correct:r.correct,attempts:r.attempts};
   }
   if(Object.keys(history).length){storage.setItem(historyKey,JSON.stringify(history));copied++}
  }
  storage.setItem(marker,'1');return {status:'checked',copied};
 }catch{return {status:'storage-error',copied}}
}

// V0353: select a usable generation, freeze validated serialized values before
// writing anything, and resume without overwriting any destination record.
// A fresh destination with its own progress is deliberately not merged.
function migrateReliable({storage,keys,packId,items,historyKey,now}){
 let copied=0;
 try{
  const hk=v=>'pocket-laoshi-staging-'+v+'-'+(keys.ed==='sg'?'sg-history':'th-v2-draft-progress');
  if(historyKey!==null&&historyKey!==hk(keys.version))return {status:'not-applicable',copied};
  const rev=v=>'pocket-laoshi-staging-'+v+'-adaptive-v1-'+packId+'-revision@/pocket-laoshi-staging/'+v+'/'+keys.ed+'/preview';
  const suffixes=['','-achievement-points-v1','-mission-v1'];
  const destinations=[...suffixes.map(s=>keys.target+s),...(historyKey?[historyKey]:[])];
  const marker=keys.target+'-migration-v3',planKey=marker+'-plan';
  if(storage.getItem(marker)==='1')return {status:'already-checked',copied};
  const validate=(i,raw)=>{
   if(raw===null)return null;
   if(i===0){const v=loadRevision(raw,items,now);return Object.keys(v).length?serializeRevision(v):null}
   if(i===1){const v=loadPoints(raw);v.days=v.days.filter(d=>d<=dayKey(now));return v.days.length?serializePoints(v):null}
   if(i===2){const v=restoreMission(raw,items,now);return v?JSON.stringify(v):null}
   let src;try{src=JSON.parse(raw)}catch{return null}
   const out=Object.create(null);
   if(src&&typeof src==='object'&&!Array.isArray(src))for(const item of items){const r=Object.hasOwn(src,item.id)?src[item.id]:null;if(r&&typeof r.correct==='boolean'&&Number.isSafeInteger(r.attempts)&&r.attempts>0)out[item.id]={correct:r.correct,attempts:r.attempts}}
   return Object.keys(out).length?JSON.stringify(out):null;
  };
  const strict=['v03531','v03532'].includes(keys.version);
  let plan;const stored=storage.getItem(planKey);
  if(stored!==null){
   try{plan=JSON.parse(stored)}catch{return {status:'storage-error',copied}}
   if(plan?.schema!==1||!keys.candidates.includes(plan.source)||!Array.isArray(plan.values)||plan.values.length!==destinations.length||plan.values.some(v=>v!==null&&typeof v!=='string'))return {status:'storage-error',copied};
   if(strict){
    if(plan.target!==keys.target||plan.historyKey!==historyKey||typeof plan.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(plan.day)||plan.day>dayKey(now))return {status:'storage-error',copied};
    // Check all frozen values before writing any. An expired mission alone may be omitted.
    for(let i=0;i<plan.values.length;i++){const value=plan.values[i];if(value===null)continue;if(i===2&&plan.day!==dayKey(now)){const prior=restoreMission(value,items,new Date(plan.day+'T12:00:00').getTime());if(!prior||JSON.stringify(prior)!==value)return {status:'storage-error',copied};continue}
     if(validate(i,value)!==value)return {status:'storage-error',copied};
    }
    // A changed destination means learning has continued; abandon the import, not the learner's records.
    if(destinations.some((key,i)=>{const existing=storage.getItem(key);return existing!==null&&existing!==plan.values[i]}))return {status:'destination-existing',copied};
   }
  }else{
   // Never backfill a partially populated destination from an unrelated generation.
   if(destinations.some(k=>storage.getItem(k)!==null))return {status:'destination-existing',copied};
   for(const source of keys.candidates){
    const values=[...suffixes.map(s=>storage.getItem(rev(source)+s)),...(historyKey?[storage.getItem(hk(source))]:[])].map((raw,i)=>validate(i,raw));
    // A generated but untouched daily mission alone is not meaningful progress.
    const mission=values[2]&&JSON.parse(values[2]);
    if(!values[0]&&!values[1]&&!values[3]&&!mission?.done?.length)continue;
    plan={schema:1,source,values,...(strict?{target:keys.target,historyKey,day:dayKey(now)}:{})};break;
   }
   if(!plan)return {status:'no-source',copied};
   storage.setItem(planKey,JSON.stringify(plan));
  }
  for(let i=0;i<destinations.length;i++){
   const key=destinations[i];if(storage.getItem(key)!==null||plan.values[i]===null)continue;
   const value=validate(i,plan.values[i]);if(value!==null){storage.setItem(key,value);copied++}
  }
  storage.setItem(marker,'1');
  // Remove the duplicate full records after success.
  try{storage.removeItem(planKey)}catch{}
  return {status:'checked',copied};
 }catch{return {status:'storage-error',copied}}
}

