// Offline diagnostic only: consumes trusted rows with private answer IDs.
export function auditNumericMCQ(rows){
 if(!Array.isArray(rows)||!rows.length)throw Error('rows required');
 const rules=[];
 for(let d=2;d<=500;d++)rules.push(['divisible:'+d,v=>v%d===0]);
 for(let d=0;d<10;d++)rules.push(['last-digit:'+d,v=>v%10===d]);
 const stats=rules.map(([rule])=>({rule,soleMatches:0,soleCorrect:0,expectedCorrect:0}));
 const positions=[0,0,0,0],ranks=[0,0,0,0];
 for(const row of rows){
  const vs=row.options.map(o=>Number(o.text)),a=row.options.findIndex(o=>o.id===row.answer);
  if(vs.length!==4||a<0||vs.some(v=>!Number.isSafeInteger(v)||v<=0)||new Set(vs).size!==4)throw Error('invalid audit row');
  positions[a]++;ranks[vs.filter(v=>v<vs[a]).length]++;
  rules.forEach(([,match],i)=>{
   const hits=vs.map(match),n=hits.filter(Boolean).length,s=stats[i];
   if(n===1){s.soleMatches++;if(hits[a])s.soleCorrect++;}
   s.expectedCorrect+=n===0?0.25:hits[a]?1/n:0;
  });
 }
 return {count:rows.length,positions,ranks,rules:stats.map(s=>({...s,accuracy:s.expectedCorrect/rows.length,solePrecision:s.soleMatches?s.soleCorrect/s.soleMatches:null})).sort((a,b)=>b.accuracy-a.accuracy)};
}
