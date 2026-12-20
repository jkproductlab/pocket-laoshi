// CF011 experimental percentage MCQ generator; not a production bank.
export function buildPercentageMCQ(){
 const rows=[];
 const percents=[10,20,25,40,50];
 for(let n=0;n<40;n++){
  const p=percents[n%5], whole=200+100*n, part=whole*p/100;
  const values=[whole,part,whole+part,whole-part];
  // At 50%, part and whole-part coincide; use additive misconception instead.
  if(new Set(values).size!==4) values[3]=whole+p;
  const shift=n%4;
  const options=Array.from({length:4},(_,j)=>({id:'o'+(j+1),text:String(values[(j-shift+4)%4])}));
  rows.push({id:'sg-p6-na2-mcq-'+String(n+1).padStart(3,'0'),stem:p+'% of a number is '+part+'. What is the number?',format:'single-select',options,answer:'o'+(shift+1),solution:part+' × 100 ÷ '+p+' = '+whole});
 }
 return rows;
}
export function evaluateOption(options,answer,input){
 if(!Array.isArray(options)||options.length!==4||new Set(options.map(o=>o.id)).size!==4||!options.some(o=>o.id===answer))throw Error('invalid trusted options');
 if(typeof input!=='string'||!options.some(o=>o.id===input))return 'invalid';
 return input===answer?'correct':'incorrect';
}
