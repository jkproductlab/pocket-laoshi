// CF011 R8: seeded magnitude-aware experimental distractor selection.
import {createHmac,randomBytes} from 'node:crypto';
// Generate in trusted environment; caller must persist securely and enforce issuance uniqueness.
export function generateMCQSeed(){return randomBytes(32);}
function gcd(a,b){return b===0?a:gcd(b,a%b);}
function permutation(label,seed){
 const digest=s=>createHmac('sha256',seed).update(s).digest('hex');
 return Array.from({length:40},(_,i)=>i).sort((a,b)=>digest(label+':'+a).localeCompare(digest(label+':'+b)));
}
export function buildPercentageMCQ(seed){
 if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('generation seed');
 const digest=s=>createHmac('sha256',seed).update(s).digest('hex');
 const quantities=permutation('cf011-r4-quantity',seed);
 const positions=[],ranks=[];
 permutation('cf011-r2-position',seed).forEach((n,i)=>positions[n]=i%4);
 permutation('cf011-r2-rank',seed).forEach((n,i)=>ranks[n]=i%4);
 const rows=[];
 for(let n=0;n<40;n++){
  const p=[10,20,25,40,50][n%5],unit=100/gcd(p,100),whole=unit*(30+quantities[n]*3+parseInt(digest('quantity:'+n).slice(0,4),16)%3),part=whole*p/100;
  const id='sg-p6-na2-mcq-'+String(n+1).padStart(3,'0');
  const lower=[...Array.from({length:12},(_,j)=>whole-unit*(j+1)),...Array.from({length:8},(_,j)=>whole*(0.55+j*0.05)),part,whole-part,whole/2,whole/4,part/2,whole*3/4,whole-unit,whole-2*unit,whole-3*unit].map(v=>Math.round(v/unit)*unit).filter((v,i,a)=>Number.isSafeInteger(v)&&v>0&&v<whole&&a.indexOf(v)===i);
  const upper=[...Array.from({length:12},(_,j)=>whole+unit*(j+1)),...Array.from({length:8},(_,j)=>whole*(1.1+j*0.1)),whole+part,whole*1.5,whole*2,whole*1.25,whole+unit,whole+2*unit,whole+3*unit].map(v=>Math.round(v/unit)*unit).filter((v,i,a)=>v>whole&&a.indexOf(v)===i);
  // Prefer comparable digit lengths where possible, without requiring them.
  // Seeded ordering varies the selected misconception/nearby-value candidates.
  const choose=(pool,count,side)=>{
   const digits=String(whole).length;
   const ordered=pool.slice().sort((a,b)=>{
    const da=String(a).length===digits?0:1,db=String(b).length===digits?0:1;
    return da-db||digest('distractor:'+n+':'+side+':'+a).localeCompare(digest('distractor:'+n+':'+side+':'+b));
   });
   return ordered.slice(0,count);
  };
  const rank=ranks[n],values=[...choose(lower,rank,'lower'),whole,...choose(upper,3-rank,'upper')];
  if(values.length!==4||new Set(values).size!==4)throw Error('distractor diversity');
  const options=values.map(v=>({id:'o-'+digest(id+':'+v).slice(0,24),text:String(v)}));
  const answer=options.find(o=>o.text===String(whole));
  const distractors=options.filter(o=>o!==answer).sort((a,b)=>digest('order:'+a.id).localeCompare(digest('order:'+b.id)));
  distractors.splice(positions[n],0,answer);
  rows.push({id,stem:p+'% of a number is '+part+'. What is the number?',format:'single-select',options:distractors,answer:answer.id,solution:part+' × 100 ÷ '+p+' = '+whole});
 }
 return rows;
}
export function evaluateOption(options,answer,input){
 if(!Array.isArray(options)||options.length!==4||new Set(options.map(o=>o.id)).size!==4||new Set(options.map(o=>o.text)).size!==4||!options.some(o=>o.id===answer))throw Error('invalid trusted options');
 if(typeof input!=='string'||!options.some(o=>o.id===input))return 'invalid';
 return input===answer?'correct':'incorrect';
}
