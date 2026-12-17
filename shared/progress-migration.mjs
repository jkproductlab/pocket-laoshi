// Explicitly allowlisted one-way migration of synthetic V0.3 QA learning records.
// Never migrate production, other editions, older previews, exams or student accounts.
import {loadRevision,serializeRevision} from './revision.mjs';
import {loadPoints,serializePoints} from './points.mjs';
import {restoreMission,dayKey} from './mission.mjs';
const PACKS={sg:'sg-p6-maths',th:'th-p3-maths'};
export function migrationKeys(path,packId){
 const match=/^\/pocket-laoshi-staging\/(v0301|v032|v035|v035-integrated|v0351)\/(sg|th)\/preview(?:\/index\.html|\/)?$/.exec(path);
 if(!match||PACKS[match[2]]!==packId)return null;
 const version=match[1],ed=match[2],base='/pocket-laoshi-staging/',key=v=>'pocket-laoshi-staging-'+v+'-adaptive-v1-'+packId+'-revision@'+base+v+'/'+ed+'/preview';
 const prior=version==='v0351'?'v035-integrated':version==='v035-integrated'?'v035':version==='v035'?'v034':version==='v032'?'v0301':'v030';
 const fallback=version.startsWith('v035')?prior:'v030';
 const candidates=version==='v0351'?['v035-integrated','v035','v034']:[...new Set([prior,fallback])];
 return {source:key(prior),target:key(version),fallback:key(fallback),version,ed,prior,fallbackVersion:fallback,candidates};
}
export function migratePreviewProgress({storage,path,packId,targetKey,items,historyKey=null,now=Date.now()}){
 const keys=migrationKeys(path,packId);if(!keys||keys.target!==targetKey)return {status:'not-applicable',copied:0};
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
