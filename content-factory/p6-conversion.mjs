import {hashText} from './canonical.mjs';
import {buildCanonicalLedger} from './canonical-ledger.mjs';
import {exactDecimal} from './exact-decimal.mjs';
import {evaluateExactAnswer} from './exact-answer.mjs';
const status='experimental-not-for-release',seed='cf007';
const specs={
 'p6-capacity-ml-to-l':{objective:'Provisional SG P6 convert millilitres to litres',unit:'L',whole:[0,1,2,5,10],remainder:[5,13,40,76,125,208,347,500,905,999],
 stem:(n,variant)=>variant===0?'Convert '+n+' ml to litres.':variant===1?'A measuring container holds '+n+' ml of water. Express this amount in litres.':'A water sample has a volume of '+n+' ml. What is its volume in litres?'},
 'p6-distance-m-to-km':{objective:'Provisional SG P6 convert metres to kilometres',unit:'km',whole:[0,1,3,7,12],remainder:[7,19,50,103,216,378,490,625,800,967],
 stem:(n,variant)=>variant===0?'Convert '+n+' m to kilometres.':variant===1?'A walking route is '+n+' m long. Express its length in kilometres.':'A marked route segment measures '+n+' m. Express its length in kilometres.'}
};
export const conversionIds=Object.freeze(Object.keys(specs));
export function buildConversion(id){
 if(!Object.hasOwn(specs,id))throw Error('unregistered conversion family');
 const s=specs[id],domain=s.whole.flatMap(w=>s.remainder.map(r=>[w,r]));
 return buildCanonicalLedger({family:{id,revision:1,objective:s.objective,status},domain,seed,evaluate:p=>{
  const n=p[0]*1000+p[1],answer=exactDecimal(n,1000),variant=parseInt(hashText(id+':'+p.join(':')).slice(0,8),16)%3,from=s.unit==='L'?'ml':'m';
  if(answer===null||evaluateExactAnswer(answer,answer)!=='correct')throw Error('answer contract');
  return {item:{id:'cf-sg-'+id+'-v1-'+p.join('-'),parameters:p.slice(),status,format:'numeric',unit:s.unit,stem:s.stem(n,variant),answer,hint:'There are 1000 '+from+' in one '+(s.unit==='L'?'litre':'kilometre')+'. Divide by 1000.',solution:n+' ÷ 1000 = '+answer+' '+s.unit+'.'}};
 }});
}
