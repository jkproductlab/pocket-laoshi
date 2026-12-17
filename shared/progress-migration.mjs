// Explicitly allowlisted one-way migration of synthetic V0.3 QA learning records.
// Never migrate production, other editions, older previews, exams or student accounts.
import {loadRevision,serializeRevision} from './revision.mjs';
import {loadPoints,serializePoints} from './points.mjs';
import {restoreMission,dayKey} from './mission.mjs';
const PACKS={sg:'sg-p6-maths',th:'th-p3-maths'};
export function migrationKeys(path,packId){
 const match=/^\/pocket-laoshi-staging\/v0301\/(sg|th)\/preview(?:\/index\.html|\/)?$/.exec(path);
 if(!match||PACKS[match[1]]!==packId)return null;
 const ed=match[1],base='/pocket-laoshi-staging/',key=v=>'pocket-laoshi-staging-'+v+'-adaptive-v1-'+packId+'-revision@'+base+v+'/'+ed+'/preview';
 return {source:key('v030'),target:key('v0301')};
}
export function migratePreviewProgress({storage,path,packId,targetKey,items,now=Date.now()}){
 const keys=migrationKeys(path,packId);if(!keys||keys.target!==targetKey)return {status:'not-applicable',copied:0};
 let copied=0;
 try{
  const marker=keys.target+'-migration-v030-v1';
  if(storage.getItem(marker)!==null)return {status:'already-checked',copied};
  const suffixes=['','-achievement-points-v1','-mission-v1'];
  const present=suffixes.some(s=>storage.getItem(keys.source+s)!==null);
  if(!present)return {status:'no-source',copied};
  for(const suffix of suffixes){
   const to=keys.target+suffix,raw=storage.getItem(keys.source+suffix);
   if(raw===null||storage.getItem(to)!==null)continue;
   let value=null;
   if(suffix===''){const records=loadRevision(raw,items,now);if(Object.keys(records).length)value=serializeRevision(records)}
   else if(suffix==='-achievement-points-v1'){const ledger=loadPoints(raw);ledger.days=ledger.days.filter(d=>d<=dayKey(now));if(ledger.days.length)value=serializePoints(ledger)}
   else {const mission=restoreMission(raw,items,now);if(mission)value=JSON.stringify(mission)}
   if(value!==null){storage.setItem(to,value);copied++}
  }
  storage.setItem(marker,'1');return {status:'checked',copied};
 }catch{return {status:'storage-error',copied}}
}
