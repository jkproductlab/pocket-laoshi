import {hashText} from './canonical.mjs';
import {buildCanonicalLedger} from './canonical-ledger.mjs';
import {exactDecimal} from './exact-decimal.mjs';
export const mixedId='p6-mixed-division-form';
const status='experimental-not-for-release',seed='cf009';
const domain=[
 ...Array.from({length:40},(_,i)=>i+3).map(q=>[0,q,[2,3,4,6,8][parseInt(hashText(String(q)).slice(0,8),16)%5]]),
 ...[7,11,14,19,23,28,35,42].flatMap(n=>[2,4,5,8,10].map(d=>[1,n,d]))
];
export function buildMixed(id=mixedId){
 if(id!==mixedId)throw Error('unknown mixed family');
 return buildCanonicalLedger({family:{id,revision:1,objective:'Provisional SG P6 division with mixed answer formats',status},domain,seed,evaluate:p=>{
  const [kind,v,d]=p,n=kind===0?v*d:v,answer=exactDecimal(n,d);
  if(answer===null)throw Error('unexpected nonterminating quotient');
  return {item:{id:'cf-sg-'+id+'-v1-'+p.join('-'),parameters:p.slice(),status,format:'numeric',unit:'number',stem:'Calculate '+n+' ÷ '+d+'. '+(kind===0?'Give a whole-number answer.':'Give a decimal or fraction.'),answer,hint:kind===0?'Find the whole number that multiplied by '+d+' gives '+n+'.':'Divide '+n+' by '+d+'; an equivalent fraction is also allowed.',solution:n+' ÷ '+d+' = '+answer+'.'}};
 }});
}
