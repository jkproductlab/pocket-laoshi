import {buildCanonicalLedger} from './canonical-ledger.mjs';
import {hashText} from './canonical.mjs';
import {exactDecimal} from './exact-decimal.mjs';
const status='experimental-not-for-release',seed='cf008';
const cart=(...axes)=>axes.reduce((p,axis)=>p.flatMap(a=>axis.map(x=>[...a,x])),[[]]);
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const specs={
 'p6-capacity-l-to-ml':{edition:'sg',objective:'Provisional SG P6 reverse capacity conversion',unit:'ml',domain:cart([0,1,3,6,12],[7,16,45,109,236,423,680,975]),solve:([w,r])=>{
  const n=w*1000+r,l=exactDecimal(n,1000);
  return [String(n),'Convert '+l+' L to millilitres. Give a whole-number answer.','Multiply the number of litres by 1000.',l+' × 1000 = '+n+' ml.'];
 }},
 'p6-compound-distance':{edition:'sg',objective:'Provisional SG P6 add distances in mixed units',unit:'km',domain:cart([1,2,4,8],[125,250,375,600,875],[45,180,320,650]),solve:([w,r,m])=>{
  const a=w*1000+r,total=a+m,km=exactDecimal(a,1000),answer=exactDecimal(total,1000);
  return [answer,'A route has one section of '+km+' km and another of '+m+' m. Find the total length in kilometres. Give a decimal or fraction.','Convert both distances to metres, add them, then divide by 1000.',km+' × 1000 = '+a+' m; '+a+' + '+m+' = '+total+' m; '+total+' ÷ 1000 = '+answer+' km.'];
 }},
 'th-p3-multiply-subtract':{edition:'th',objective:'Provisional TH P3 two-step multiply then subtract (draft anchor arithmetic only)',unit:'number',domain:cart(range(8,17),range(4,7),range(3,7)),solve:([boxes,each,given])=>{
  const words=['notebooks','pencils','oranges','books','balls'],word=words[parseInt(hashText([boxes,each,given].join(':')).slice(0,8),16)%words.length],total=boxes*each;
  return [String(total-given),'There are '+boxes+' boxes of '+word+', with '+each+' in each box. '+given+' are given away. How many remain? Give a whole-number answer.','Multiply to find the total first, then subtract the number given away.',boxes+' × '+each+' = '+total+'; '+total+' − '+given+' = '+(total-given)+'.'];
 }}
};
export const portabilityIds=Object.freeze(Object.keys(specs));
export function buildPortability(id){
 if(!Object.hasOwn(specs,id))throw Error('unregistered portability family');
 const s=specs[id];return buildCanonicalLedger({family:{id,revision:1,objective:s.objective,status},domain:s.domain,seed,evaluate:p=>{
  const [answer,stem,hint,solution]=s.solve(p);
  return {item:{id:'cf-'+(s.edition==='sg'?'sg-'+id:id)+'-v1-'+p.join('-'),parameters:p.slice(),status,format:'numeric',unit:s.unit,stem,answer,hint,solution}};
 }});
}
