// A single bounded local practice checkpoint per edition and preview path.
const modes=new Set(['practice','revision','adaptive','scheduled','mission','mission-extra']);
export const practiceKey=(path,pack)=>'pocket-laoshi-practice-v1@'+JSON.stringify([path.replace(/index\.html$/,'').replace(/\/$/,''),pack]);
export const questionVersion=q=>String(q.revision??q.version??1);
export function restorePractice(raw,bank,pack){
 try{
  const s=JSON.parse(raw);
  if(s?.schema!==1||s.pack!==pack||!modes.has(s.mode)||!Array.isArray(s.queue)||!s.queue.length||s.queue.length>100||!Number.isInteger(s.index)||s.index<0||s.index>=s.queue.length||typeof s.marked!=='boolean'||typeof s.answer!=='string'||s.answer.length>256||typeof s.hint!=='boolean'||!Array.isArray(s.responses))return null;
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
