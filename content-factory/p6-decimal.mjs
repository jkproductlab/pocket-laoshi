import {buildCanonicalLedger} from './canonical-ledger.mjs';
import {exactDecimal,isCanonicalDecimal} from './exact-decimal.mjs';
const status='experimental-not-for-release',seed='cf006';
const cart=(...axes)=>axes.reduce((p,axis)=>p.flatMap(a=>axis.map(x=>[...a,x])),[[]]);
export const decimalSpecs=Object.freeze({
 'p6-mean-unsorted':{objective:'Provisional SG P6 mean of unsorted measurements',domain:cart([12,19,25,31],[7,14,20,29],[9,16,23,32],[3,4]),solve:([a,b,c,k])=>{
  const v=k===3?[a,b,c]:[a,b,c,11],total=v.reduce((x,y)=>x+y,0),ans=exactDecimal(total,k);
  if(ans===null)return {reason:'nonterminating-decimal'};
  return {answer:ans,stem:'Recorded lengths in centimetres are '+v.join(', ')+'. Find the mean length in centimetres.',hint:'Add all '+k+' lengths and divide by '+k+'.',solution:v.join(' + ')+' = '+total+'; '+total+' ÷ '+k+' = '+ans+' cm.'};
 }},
 'p6-mean-missing':{objective:'Provisional SG P6 missing measurement from mean',domain:cart([18,23,27,35],[17,21,26,30],[25,35,44,51],[0,1]),solve:([a,b,m,variant])=>{
  // mean is m/2 centimetres; three readings, two supplied.
  b+=variant*2; const n=3*m-2*(a+b),mean=exactDecimal(m,2);
  if(n<=0)return {reason:'nonpositive-missing-length'};
  const ans=exactDecimal(n,2),total=exactDecimal(3*m,2);
  return {answer:ans,stem:variant===0?'Three ribbons have a mean length of '+mean+' cm. Two are '+a+' cm and '+b+' cm. Find the third length in centimetres.':'The mean of three measured lengths is '+mean+' cm. The first is '+a+' cm and the last is '+b+' cm. What is the middle length in centimetres?',hint:'Multiply the mean by three, then subtract the two known lengths.',solution:mean+' × 3 = '+total+'; '+total+' − '+a+' − '+b+' = '+ans+' cm.'};
 }}
});
export const decimalIds=Object.freeze(Object.keys(decimalSpecs));
export function buildDecimal(id){
 if(!Object.hasOwn(decimalSpecs,id))throw Error('unknown decimal family');
 const s=decimalSpecs[id];return buildCanonicalLedger({family:{id,revision:1,objective:s.objective,status},domain:s.domain,seed,evaluate:p=>{
  const result=s.solve(p);if(result.reason)return result;
  if(!isCanonicalDecimal(result.answer))throw Error('noncanonical decimal');
  return {item:{id:'cf-sg-'+id+'-v1-'+p.join('-'),parameters:p.slice(),status,format:'numeric',unit:'cm',...result}};
 }});
}
