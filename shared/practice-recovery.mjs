import {dayKey} from './mission.mjs';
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
export function replayMark(storage,journalKey,allowed){
 try{
  const raw=storage.getItem(journalKey);if(raw===null)return true;
  const j=JSON.parse(raw);
  if(j?.schema!==1||!Array.isArray(j.entries)||!j.entries.length||j.entries.length>allowed.length||new Set(j.entries.map(e=>e[0])).size!==j.entries.length||j.entries.some(e=>!Array.isArray(e)||e.length!==2||!allowed.includes(e[0])||typeof e[1]!=='string'))return false;
  for(const [key,value] of j.entries)storage.setItem(key,value);
  storage.removeItem(journalKey);return true;
 }catch{return false}
}
export function commitMark(storage,journalKey,allowed,entries){
 try{
  if(storage.getItem(journalKey)!==null)return {accepted:false,complete:false};
  if(!entries.length||entries.length>allowed.length||new Set(entries.map(e=>e[0])).size!==entries.length||entries.some(e=>!allowed.includes(e[0])||typeof e[1]!=='string'))return {accepted:false,complete:false};
  storage.setItem(journalKey,JSON.stringify({schema:1,entries}));
 }catch{return {accepted:false,complete:false}}
 return {accepted:true,complete:replayMark(storage,journalKey,allowed)};
}
