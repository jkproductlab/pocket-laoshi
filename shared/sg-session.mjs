import {validatePaper,paperSpecs} from './engine.mjs';
import {formatVariants,hasExamResponse} from './sg-formats.mjs';
import {loadPad} from './working-pad.mjs';
import {paperTiming,scoreSGPaper} from './sg-papers.mjs';
export const SESSION_KEY='pocket-laoshi-sg-v2-preview-session';
export const HISTORY_KEY='pocket-laoshi-sg-v2-preview-history';
const source=q=>q.sourceId??q.id;
const fingerprint=q=>JSON.stringify([q.id,q.stem,q.answer,q.marks,q.format,q.options,q.rubric,q.diagram,q.steps]);
export function createExamSet(papers,now=Date.now(),examMode='strict'){if(!['strict','flexible'].includes(examMode))throw Error('Invalid exam mode');if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid start');for(const key of ['p1','p2'])if(validatePaper(papers[key],key).length)throw Error('Invalid paper');if(new Set([...papers.p1,...papers.p2].map(source)).size!==45)throw Error('Repeated source');return {version:1,examMode,created:now,active:'p1',papers:Object.fromEntries(['p1','p2'].map(key=>[key,{ids:papers[key].map(q=>q.id),fingerprints:papers[key].map(fingerprint),started:key==='p1'?now:null,index:0,responses:{},reviews:{},submitted:null,pausedAt:null,pauseMs:0}]))}}
export function restoreExamSet(raw,bank,now=Date.now()){try{const s=JSON.parse(raw);if(s?.version!==1||!Number.isSafeInteger(s.created)||s.created<0||s.created>now||!['p1','p2'].includes(s.active))return null;const examMode=s.examMode??'strict';if(!['strict','flexible'].includes(examMode))return null;const variants=formatVariants(bank),lookup=new Map([...bank,...variants.mcq,...variants.structured].map(q=>[q.id,q])),papers={},states={};for(const key of ['p1','p2']){const p=s.papers[key];if(!p||!Array.isArray(p.ids)||!Array.isArray(p.fingerprints)||p.ids.length!==p.fingerprints.length)return null;const qs=p.ids.map(id=>lookup.get(id));if(qs.some(q=>!q)||validatePaper(qs,key).length||qs.some((q,i)=>fingerprint(q)!==p.fingerprints[i]))return null;papers[key]=qs;if(!Number.isInteger(p.index)||p.index<0||p.index>=qs.length)return null;if(p.started!==null&&(!Number.isSafeInteger(p.started)||p.started<s.created||p.started>now))return null;const pausedAt=p.pausedAt??null,pauseMs=p.pauseMs??0;if(!Number.isSafeInteger(pauseMs)||pauseMs<0|| (examMode==='strict'&&(pauseMs||pausedAt!==null)) || (p.started===null&&(pauseMs||pausedAt!==null)) || (p.started!==null&&pauseMs>now-p.started))return null;if(pausedAt!==null&&(!Number.isSafeInteger(pausedAt)||pausedAt<p.started+pauseMs||pausedAt>now||p.submitted!==null||pausedAt>=p.started+pauseMs+paperSpecs[key].minutes*60000))return null;if(p.submitted!==null&&(p.started===null||!Number.isSafeInteger(p.submitted)||p.submitted<p.started||p.submitted>now||p.submitted>paperTiming(key,p.started+pauseMs,now).deadline||p.submitted<p.started+pauseMs))return null;
const responses={},reviews={};if(!p.responses||typeof p.responses!=='object'||Array.isArray(p.responses)||!p.reviews||typeof p.reviews!=='object'||Array.isArray(p.reviews))return null;
for(const q of qs){
 const r=p.responses[q.id];
 if(r&&typeof r==='object'&&!Array.isArray(r)){
  const answer=typeof r.answer==='string'&&r.answer.length<=256?r.answer:'',working=typeof r.working==='string'&&r.working.length<=10000?r.working:'';
  if(q.format==='mcq'){if(q.options.some(o=>o.id===answer))responses[q.id]={answer,working:''}}
  else{const restored={answer,working,...(r.ink===true?{ink:true}:{})};if(hasExamResponse(restored))responses[q.id]=restored}
 }
 if(p.submitted!==null&&Object.hasOwn(p.reviews,q.id)){
  const review=p.reviews[q.id];
  try{const d=scoreSGPaper([q],responses,{[q.id]:review}).detail[0];if(d.state==='reviewed')reviews[q.id]=review}catch{/* Invalid or excessive saved review returns to pending; never retain awarded marks. */}
 }
}
if(p.started===null&&(p.submitted!==null||Object.keys(responses).length||Object.keys(reviews).length))return null;states[key]={ids:p.ids,fingerprints:p.fingerprints,started:p.started,index:p.index,responses,reviews,submitted:p.submitted,pausedAt,pauseMs}}if(states.p1.started!==s.created||new Set([...papers.p1,...papers.p2].map(source)).size!==45)return null;if(states.p2.started!==null&&(states.p1.submitted===null||states.p2.started<states.p1.submitted))return null;if(s.active==='p2'&&states.p2.started===null)return null;return {session:{version:1,examMode,created:s.created,active:s.active,papers:states},papers}}catch{return null}}
export function submitPaper(s,key,now=Date.now()){const p=s.papers[key];if(p.started===null||p.submitted!==null)return false;if(p.pausedAt!==null)return false;p.submitted=Math.min(now,sessionTiming(s,key,now).deadline);return true}
export function startSecond(s,now=Date.now()){if(s.papers.p1.submitted===null||s.papers.p2.started!==null)return false;s.active='p2';s.papers.p2.started=now;return true}
export function loadSGHistory(raw,bank){try{const h=JSON.parse(raw);if(!h||typeof h!=='object'||Array.isArray(h))return {};const out={};for(const q of bank){const r=h[q.id];if(r&&typeof r.correct==='boolean'&&Number.isSafeInteger(r.attempts)&&r.attempts>0)out[q.id]={correct:r.correct,attempts:r.attempts}}return out}catch{return {}}}
export function recordSG(history,id,correct){return {...history,[id]:{correct:!!correct,attempts:(history[id]?.attempts??0)+1}}}
export function applyPaperHistory(history,paper,responses,reviews={}){let h=history;for(const r of scoreSGPaper(paper,responses,reviews).detail)if(['correct','incorrect','reviewed'].includes(r.state))h=recordSG(h,r.sourceId,r.earned===r.marks);return h}

export function sessionTiming(s,key,now=Date.now()){const p=s.papers[key];if(p.started===null)throw Error('Paper not started');return paperTiming(key,p.started+(p.pauseMs??0),p.pausedAt??now)}
export function pausePaper(s,key,now=Date.now()){const p=s.papers[key];if(s.examMode!=='flexible'||p.started===null||p.submitted!==null||p.pausedAt!==null||sessionTiming(s,key,now).expired)return false;p.pausedAt=now;return true}
export function resumePaper(s,key,now=Date.now()){const p=s.papers[key];if(s.examMode!=='flexible'||p.pausedAt===null||p.submitted!==null||now<p.pausedAt)return false;p.pauseMs+=now-p.pausedAt;p.pausedAt=null;return true}


// Before submission, record only whether persisted handwriting exists for each non-MCQ.
// The ink itself stays in the protected working-pad store and is reviewed by a human.
export function snapshotExamInk(paper,responses,readRawInk){
 const next={...responses};
 for(const q of paper){
  if(q.format==='mcq')continue;
  const r={...(next[q.id]??{answer:'',working:''})};delete r.ink;
  if(loadPad(readRawInk(q)).strokes.length)r.ink=true;
  if(hasExamResponse(r))next[q.id]=r;else delete next[q.id];
 }
 return next;
}

// Review only a member of the submitted, unchanged paper. Scoring validates evidence,
// criterion membership and eligibility before any saved review can be changed.
export function commitExamReview(session,key,q,review){
 const p=session?.papers?.[key],i=p?.ids.indexOf(q.id)??-1;
 if(!p||p.submitted===null||p.submitted===undefined||i<0||p.fingerprints[i]!==fingerprint(q))throw Error('Review requires a submitted paper item');
 const before=scoreSGPaper([q],p.responses,p.reviews).detail[0];
 if(!['pending','reviewed'].includes(before.state))throw Error('No marks eligible for review');
 const next=Array.isArray(review)?[...review]:review;
 const after=scoreSGPaper([q],p.responses,{[q.id]:next}).detail[0];
 if(after.state!=='reviewed')throw Error('Invalid reviewed marks');
 p.reviews[q.id]=next;
 return after;
}
