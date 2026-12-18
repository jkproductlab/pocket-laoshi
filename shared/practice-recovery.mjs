import {dayKey,restoreMission} from './mission.mjs';
import {loadRevision} from './revision.mjs';
import {loadPoints} from './points.mjs';
// A single bounded local practice checkpoint per edition and preview path.
const modes=new Set(['practice','revision','adaptive','scheduled','mission','mission-extra']);
export const practiceKey=(path,pack)=>'pocket-laoshi-practice-v1@'+JSON.stringify([path.replace(/index\.html$/,'').replace(/\/$/,''),pack]);
export const questionVersion=q=>String(q.revision??q.version??1);
export function restorePractice(raw,bank,pack,now=Date.now()){
 try{
  const s=JSON.parse(raw);
  if(s?.schema!==1||s.pack!==pack||!modes.has(s.mode)||!Array.isArray(s.queue)||!s.queue.length||s.queue.length>100||!Number.isInteger(s.index)||s.index<0||s.index>=s.queue.length||typeof s.marked!=='boolean'||typeof s.answer!=='string'||s.answer.length>256||typeof s.hint!=='boolean'||!Array.isArray(s.responses))return null;
  if(['mission','mission-extra'].includes(s.mode)&&s.day!==dayKey(now))return null;
  if(s.day!==undefined&&(typeof s.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s.day)||s.day>dayKey(now)))return null;
  const byId=new Map(bank.map(q=>[q.id,q])),queue=s.queue.map(r=>{const q=byId.get(r.id);return q&&questionVersion(q)===r.version?q:null});
  if(queue.some(q=>!q)||new Set(queue.map(q=>q.id)).size!==queue.length||s.responses.length!==s.index+Number(s.marked))return null;
  if(s.responses.some((r,i)=>r.id!==queue[i].id||typeof r.correct!=='boolean'||typeof r.answer!=='string'||r.answer.length>256))return null;
  if(pack==='th-p3-maths'&&s.answer&&!queue[s.index].options?.some(o=>o.id===s.answer))return null;
  if(s.marked&&s.responses.at(-1)?.answer!==s.answer)return null;
  return {...s,queue};
 }catch{return null}
}
export function savePractice(storage,key,snapshot){
 try{storage.setItem(key,JSON.stringify(snapshot));return true}catch{return false}
}
export function clearPractice(storage,key){try{storage.removeItem(key);return true}catch{return false}}

// Write-ahead redo journal: replay exact serialized values, never increment on recovery.
// Only the caller's explicitly allowlisted keys may be written.
export function replayMark(storage,journalKey,allowed,validate=()=>true){
 try{
  const raw=storage.getItem(journalKey);if(raw===null)return true;
  const j=JSON.parse(raw);
  if(j?.schema!==1||!Array.isArray(j.entries)||!j.entries.length||j.entries.length>allowed.length||new Set(j.entries.map(e=>e[0])).size!==j.entries.length||j.entries.some(e=>!Array.isArray(e)||e.length!==2||!allowed.includes(e[0])||typeof e[1]!=='string'))return false;
  if(!validate(j.entries,storage))return false;
  for(const [key,value] of j.entries)storage.setItem(key,value);
  storage.removeItem(journalKey);return true;
 }catch{return false}
}
export function commitMark(storage,journalKey,allowed,entries,validate=()=>true){
 try{
  if(storage.getItem(journalKey)!==null)return {accepted:false,complete:false};
  if(!entries.length||entries.length>allowed.length||new Set(entries.map(e=>e[0])).size!==entries.length||entries.some(e=>!allowed.includes(e[0])||typeof e[1]!=='string'))return {accepted:false,complete:false};
  if(!validate(entries,storage))return {accepted:false,complete:false};
  storage.setItem(journalKey,JSON.stringify({schema:1,entries}));
 }catch{return {accepted:false,complete:false}}
 return {accepted:true,complete:replayMark(storage,journalKey,allowed,validate)};
}

// A page-lifetime exclusive writer lock. Same edition/path also covers NT.
// Unsupported browsers retain single-tab operation with explicit limitations.
export async function acquirePracticeWriter(locks,key){
 if(!locks?.request)return {status:'unsupported'};
 return new Promise(resolve=>{
  try{Promise.resolve(locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>{
   if(!lock){resolve({status:'busy'});return}
   return new Promise(release=>resolve({status:'acquired',release}));
  })).catch(()=>resolve({status:'unavailable'}))}catch{resolve({status:'unavailable'})}
 });
}
export function readPracticeBaseline(storage,keys){return keys.map(key=>[key,storage.getItem(key)])}
export function practiceBaselineMatches(storage,baseline){try{return Array.isArray(baseline)&&baseline.length>0&&baseline.every(([key,value])=>storage.getItem(key)===value)}catch{return false}}
// Invalid journals are preserved verbatim in a bounded recovery slot. Never
// overwrite an earlier quarantine, discard a valid pending journal, or clear on quota failure.
export function recoverMarkJournal(storage,journalKey,allowed,validate=()=>true){
 try{
  const raw=storage.getItem(journalKey);if(raw===null)return 'clean';
  let valid=false;try{const j=JSON.parse(raw);valid=j?.schema===1&&Array.isArray(j.entries)&&j.entries.length>0&&j.entries.length<=allowed.length&&j.entries.every(e=>Array.isArray(e)&&e.length===2&&allowed.includes(e[0])&&typeof e[1]==='string')&&new Set(j.entries.map(e=>e[0])).size===j.entries.length&&j.entries.every(e=>{try{const v=JSON.parse(e[1]);return v!==null&&typeof v==='object'&&!Array.isArray(v)}catch{return false}})}catch{}
  if(valid){try{valid=validate(JSON.parse(raw).entries,storage)}catch{return 'blocked'}}
  if(valid)return replayMark(storage,journalKey,allowed,validate)?'replayed':'blocked';
  const quarantine=Array.from({length:4},(_,i)=>journalKey+'-quarantine'+(i?'-'+i:'')).find(k=>{const v=storage.getItem(k);return v===null||v===raw});
  if(!quarantine)return 'blocked';
  const existing=storage.getItem(quarantine);
  if(existing===null)storage.setItem(quarantine,raw);
  if(storage.getItem(quarantine)!==raw||storage.getItem(journalKey)!==raw)return 'blocked';
  storage.removeItem(journalKey);return 'quarantined';
 }catch{return 'blocked'}
}

// A marking transaction must describe one actual marked question, preserve
// existing history and earned days, and contain compatible typed records.
// Validate the entire transaction before any replay writes, including retries.
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
// JSON objects are unordered; arrays (queues, responses and days) remain ordered.
const same=(a,b)=>{
 if(a===b)return true;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 if(!object(a)||!object(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
};
export function validateMarkEntries(entries,storage,{keys,bank,items,pack,correctAnswer,now=Date.now()}){
 const [historyKey,revisionKey,missionKey,pointsKey,checkpointKey]=keys;
 const stored=new Map(keys.map(k=>[k,storage.getItem(k)]));
 try{
 const map=new Map(entries);
 if(map.size!==entries.length||!map.has(historyKey)||!map.has(revisionKey)||!map.has(checkpointKey)||map.has(missionKey)!==map.has(pointsKey))return false;
 // A prior-day pending mark may be recovered without restoring the old mission as today's.
 const rawCheckpoint=JSON.parse(map.get(checkpointKey)),day=rawCheckpoint?.day;
 const recoveryTime=typeof day==='string'&&day<dayKey(now)?new Date(day+'T12:00:00').getTime():now;
 const cp=restorePractice(map.get(checkpointKey),bank,pack,recoveryTime);
 if(!cp?.marked)return false;
 const priorCheckpoint=stored.get(checkpointKey);if(priorCheckpoint!==null){const prior=JSON.parse(priorCheckpoint);if(prior.pack!==cp.pack||prior.mode!==cp.mode||prior.index!==cp.index||!same(prior.queue,rawCheckpoint.queue)||!same(prior.responses.slice(0,cp.index),cp.responses.slice(0,cp.index)))return false;if(prior.marked&&!same(prior,rawCheckpoint))return false;}
 const q=cp.queue[cp.index],last=cp.responses.at(-1);
 if(correctAnswer(q,cp.answer)!==last.correct)return false;
 const h=JSON.parse(map.get(historyKey)),old=JSON.parse(stored.get(historyKey)??'{}');
 const known=new Set(bank.map(q=>q.id));
 if(!object(h)||!object(old)||!Object.entries(h).every(([id,r])=>known.has(id)&&object(r)&&typeof r.correct==='boolean'&&Number.isSafeInteger(r.attempts)&&r.attempts>0))return false;
 if(h[q.id]?.correct!==last.correct)return false;
 for(const [id,r] of Object.entries(old)){if(id!==q.id&&!same(h[id],r))return false}
 for(const id of Object.keys(h)){if(id!==q.id&&!Object.hasOwn(old,id))return false}
 const previous=old[q.id]?.attempts??0,after=h[q.id].attempts;
 if(after!==previous+1&&!(after===previous&&same(old[q.id],h[q.id])))return false;
 const revision=JSON.parse(map.get(revisionKey)),loaded=loadRevision(map.get(revisionKey),items,now);
 if(revision?.schema!==1||!object(revision.records)||!same(revision.records,loaded))return false;
 const oldRevision=loadRevision(stored.get(revisionKey),items,now);
 for(const [id,r] of Object.entries(oldRevision)){if(id!==q.id&&!same(loaded[id],r))return false;if(id===q.id&&(!loaded[id]||loaded[id].last<r.last))return false}
 for(const id of Object.keys(loaded)){if(id!==q.id&&!Object.hasOwn(oldRevision,id))return false}
 if(!loaded[q.id]||loaded[q.id].correct!==last.correct)return false;
 if(map.has(missionKey)){
  if(!['mission','mission-extra'].includes(cp.mode))return false;
  const raw=JSON.parse(map.get(missionKey)),mission=restoreMission(map.get(missionKey),items,recoveryTime);
  if(!mission||!same(raw,mission)||!mission.done.includes(q.id))return false;
  const prior=restoreMission(stored.get(missionKey),items,recoveryTime);
  if(prior&&(!same(prior.review,mission.review)||!same(prior.practice,mission.practice)||!same(prior.optional,mission.optional)||prior.done.some(id=>!mission.done.includes(id))))return false;
  const points=JSON.parse(map.get(pointsKey)),ledger=loadPoints(map.get(pointsKey)),previousPoints=loadPoints(stored.get(pointsKey));
  if(!same(points,ledger)||previousPoints.days.some(d=>!ledger.days.includes(d))||ledger.days.some(d=>d!==day&&!previousPoints.days.includes(d)))return false;
 }
 return true;
}catch{return false}
}
