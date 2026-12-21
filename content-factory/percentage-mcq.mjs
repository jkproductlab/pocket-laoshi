// CF011 R2: deterministic experimental placement, not secret randomness.
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
function permutation(label){
 return Array.from({length:40},(_,i)=>i).sort((a,b)=>hash(label+':'+a).localeCompare(hash(label+':'+b)));
}
export function buildPercentageMCQ(){
 const positions=[],ranks=[];
 permutation('cf011-r2-position').forEach((n,i)=>positions[n]=i%4);
 permutation('cf011-r2-rank').forEach((n,i)=>ranks[n]=i%4);
 const rows=[];
 for(let n=0;n<40;n++){
  const p=[10,20,25,40,50][n%5],whole=200+100*n,part=whole*p/100;
  const id='sg-p6-na2-mcq-'+String(n+1).padStart(3,'0');
  const lower=[part,whole-part,whole/2,whole-p,part*p/100,part/2].filter((v,i,a)=>Number.isSafeInteger(v)&&v>0&&v<whole&&a.indexOf(v)===i);
  const upper=[whole+part,whole+p,whole*2].filter((v,i,a)=>v>whole&&a.indexOf(v)===i);
  const rank=ranks[n],values=[...lower.slice(0,rank),whole,...upper.slice(0,3-rank)];
  if(values.length!==4||new Set(values).size!==4)throw Error('distractor diversity');
  const options=values.map(v=>({id:'o-'+hash(id+':'+v).slice(0,24),text:String(v)}));
  const answer=options.find(o=>o.text===String(whole));
  const distractors=options.filter(o=>o!==answer).sort((a,b)=>hash('order:'+a.id).localeCompare(hash('order:'+b.id)));
  distractors.splice(positions[n],0,answer);
  rows.push({id,stem:p+'% of a number is '+part+'. What is the number?',format:'single-select',options:distractors,answer:answer.id,solution:part+' × 100 ÷ '+p+' = '+whole});
 }
 return rows;
}
export function evaluateOption(options,answer,input){
 if(!Array.isArray(options)||options.length!==4||new Set(options.map(o=>o.id)).size!==4||!options.some(o=>o.id===answer))throw Error('invalid trusted options');
 if(typeof input!=='string'||!options.some(o=>o.id===input))return 'invalid';
 return input===answer?'correct':'incorrect';
}
