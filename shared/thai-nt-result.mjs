// Save a single latest completed draft assessment with provisional human reviews.
import {signature,restoreSession} from './thai-nt-session.mjs';
import {scoreNT} from './thai-nt.mjs';
import {reviewMarks} from './thai-nt-rubric.mjs';
export const RESULT_KEY='pocket-laoshi-th-v2-nt-result-v1';
export function createResult(session,paper,responses,now=Date.now()){
 const valid=restoreSession(JSON.stringify({...session,responses}),paper,now);
 if(!valid)throw Error('Invalid completed assessment');
 return {schema:1,paper:signature(paper),session:valid,submitted:now,reviews:{}};
}
export function restoreResult(raw,paper,now=Date.now()){
 try{
  const r=JSON.parse(raw);if(r?.schema!==1||r.paper!==signature(paper)||!Number.isSafeInteger(r.submitted)||r.submitted>now)return null;
  const session=restoreSession(JSON.stringify(r.session),paper,r.submitted);if(!session||r.submitted<session.started||!r.reviews||typeof r.reviews!=='object'||Array.isArray(r.reviews))return null;
  const pending=new Set(scoreNT(paper,session.responses).detail.filter(x=>x.state==='review').map(x=>x.id)),reviews={};
  for(const q of paper)if(pending.has(q.id)&&Object.hasOwn(r.reviews,q.id)){try{reviewMarks(q,r.reviews[q.id]);reviews[q.id]=[...r.reviews[q.id]]}catch{}}
  return {schema:1,paper:r.paper,session,submitted:r.submitted,reviews};
 }catch{return null}
}
export function withReview(result,paper,id,selected){
 if(!scoreNT(paper,result.session.responses).detail.some(x=>x.id===id&&x.state==='review'))throw Error('Not pending method review');
 const q=paper.find(q=>q.id===id),reviews={...result.reviews};
 if(selected===null)delete reviews[id];else{reviewMarks(q,selected);reviews[id]=[...selected]}
 return {...result,reviews};
}
export function unansweredCount(paper,responses){return paper.filter(q=>!String(responses[q.id]??'').trim()).length}
