import {paperSpecs,validatePaper} from './engine.mjs';
import {formatVariants,reviewStructured,structuredReviewEligibility,hasExamWorking,parseSGNumber} from './sg-formats.mjs';
export {parseSGNumber};
// Internal sampling blueprint, not an official SEAB topic weighting.
const strands=['numberAlgebra','measurementGeometry','statistics'];
const source=q=>q.sourceId??q.id;
const shuffle=(items,rng)=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function pick(pool,counts,used,rng){const out=[];for(let i=0;i<strands.length;i++){const available=shuffle(pool.filter(q=>q.strand===strands[i]&&!used.has(source(q))),rng);const seenOps=new Set();for(let n=0;n<counts[i];n++){if(!available.length)throw Error('Insufficient eligible items for '+strands[i]);let j=available.findIndex(q=>!seenOps.has(q.calculation.op));if(j<0)j=0;const [q]=available.splice(j,1);out.push(q);used.add(source(q));seenOps.add(q.calculation.op)}}return shuffle(out,rng)}
export function buildSGPapers(bank,rng=Math.random){const used=new Set();const {mcq,structured}=formatVariants(bank);const numeric=bank.filter(q=>q.format==='numeric'&&q.ao!=='AO3');const eligible=(pool,key)=>pool.filter(q=>q.paperEligibility.includes(key));
const p1=[...pick(eligible(mcq.filter(q=>q.marks===1),'p1'),[5,4,1],used,rng),...pick(eligible(mcq.filter(q=>q.marks===2),'p1'),[5,2,1],used,rng),...pick(eligible(numeric,'p1'),[6,5,1],used,rng)];
const p2=[...pick(eligible(numeric,'p2'),[3,1,1],used,rng),...pick(eligible(structured,'p2'),[5,4,1],used,rng)];
for(const [key,paper] of Object.entries({p1,p2})){const errors=validatePaper(paper,key);if(errors.length)throw Error(errors.join('; '))}
return {p1,p2};}
export function scoreSGPaper(paper,responses={},reviews={}){
 let confirmed=0,pending=0;const detail=[];
 for(const q of paper){
  const r=responses[q.id]??{},answer=typeof r.answer==='string'||typeof r.answer==='number'?String(r.answer).trim():'';
  const working=hasExamWorking(r);let earned=0,maxPending=0,state='blank';
  if(q.format==='mcq'){
   if(answer){earned=answer===q.answer?q.marks:0;state=earned?'correct':'incorrect'}
  }else if(q.format==='numeric'){
   const n=parseSGNumber(answer);
   if(n!==null&&Math.abs(n-q.answer)<=(q.tolerance??1e-9)){earned=q.marks;state='correct'}
   else if(working){
    if(Object.hasOwn(reviews,q.id)){const m=reviews[q.id];if(m!==0&&m!==1)throw Error('Invalid short-answer review');earned=m;state='reviewed'}
    else{maxPending=1;state='pending'}
   }else if(answer)state='incorrect';
  }else if(q.format==='structured'){
   const eligible=structuredReviewEligibility(q,r);
   if(eligible.length){
    if(Object.hasOwn(reviews,q.id)){earned=reviewStructured(q,reviews[q.id],r);state='reviewed'}
    else{maxPending=eligible.length;state='pending'}
   }else if(answer)state='incorrect';
  }else throw Error('Unsupported format');
  confirmed+=earned;pending+=maxPending;
  detail.push({id:q.id,sourceId:source(q),state,earned,maxPending,marks:q.marks})
 }
 return {confirmed,pending,total:paper.reduce((n,q)=>n+q.marks,0),detail}
}
export function paperTiming(key,started,now=Date.now()){if(!paperSpecs[key]||!Number.isSafeInteger(started)||!Number.isFinite(now))throw Error('Invalid timing');const deadline=started+paperSpecs[key].minutes*60000;return {deadline,seconds:Math.max(0,Math.ceil((deadline-now)/1000)),expired:now>=deadline}}
