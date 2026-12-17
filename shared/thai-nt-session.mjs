import {NT_MINUTES} from './thai-nt.mjs';
export const SESSION_KEY='pocket-laoshi-th-v2-nt-session';
export const signature=paper=>JSON.stringify(paper.map(q=>[q.id,q.format,q.marks,q.stem,q.answer,q.options??null,q.diagram??null,q.unit??null,q.solution]));
export function createSession(paper,now=Date.now(),examMode='strict'){if(!['strict','flexible'].includes(examMode))throw Error('Invalid mode');return {version:1,examMode,pausedAt:null,pauseMs:0,paper:signature(paper),started:now,deadline:now+NT_MINUTES*60000,index:0,responses:{}}}
export function restoreSession(raw,paper,now=Date.now()){try{const s=JSON.parse(raw);if(!s||s.version!==1||s.paper!==signature(paper)||!Number.isSafeInteger(s.started)||s.started<0||s.started>now||!Number.isSafeInteger(s.pauseMs??0)||(s.pauseMs??0)<0||(s.pauseMs??0)>now-s.started||s.deadline!==s.started+NT_MINUTES*60000+(s.pauseMs??0)||!Number.isInteger(s.index)||s.index<0||s.index>=paper.length||!s.responses||typeof s.responses!=='object'||Array.isArray(s.responses))return null;const examMode=s.examMode??'strict',pausedAt=s.pausedAt??null,pauseMs=s.pauseMs??0;if(!['strict','flexible'].includes(examMode)|| (examMode==='strict'&&(pauseMs||pausedAt!==null)) || (pausedAt!==null&&(!Number.isSafeInteger(pausedAt)||pausedAt<s.started+pauseMs||pausedAt>now||pausedAt>=s.deadline)))return null;const responses={};for(const q of paper){const v=s.responses[q.id];if(typeof v!=='string'||v.length>10000)continue;if(q.format==='mcq'&&!q.options.some(o=>o.id===v))continue;responses[q.id]=v}return {...s,examMode,pausedAt,pauseMs,responses}}catch{return null}}

export function ntTimeLeft(s,now=Date.now()){return Math.max(0,Math.ceil((s.deadline-(s.pausedAt??now))/1000))}
export function pauseNT(s,now=Date.now()){if(s.examMode!=='flexible'||s.pausedAt!==null||!ntTimeLeft(s,now))return false;s.pausedAt=now;return true}
export function resumeNT(s,now=Date.now()){if(s.examMode!=='flexible'||s.pausedAt===null||now<s.pausedAt)return false;const elapsed=now-s.pausedAt;s.pauseMs+=elapsed;s.deadline+=elapsed;s.pausedAt=null;return true}

// Persist transitions before switching the screen. Failed writes leave the live session unchanged.
export function transitionNT(s,kind,persist,now=Date.now()){
 if(!s||typeof persist!=='function')return null;
 const next={...s,responses:{...s.responses}};
 if(kind==='pause'){if(!pauseNT(next,now))return null}
 else if(kind==='resume'){if(!resumeNT(next,now))return null}
 else return null;
 try{if(persist(next)===false)return null;return next}catch{return null}
}
