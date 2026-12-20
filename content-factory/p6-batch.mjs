// Five bounded numeric families. No runtime imports, no teacher certification.
import {buildCanonicalLedger} from './canonical-ledger.mjs';
const status='experimental-not-for-release',seed='cf005';
const range=(a,b,s=1)=>Array.from({length:Math.floor((b-a)/s)+1},(_,i)=>a+i*s);
const cart=(...axes)=>axes.reduce((p,axis)=>p.flatMap(a=>axis.map(x=>[...a,x])),[[]]);
const ids=(prefix,n,m,step=1)=>range(n,m,step).map(i=>prefix+String(i).padStart(3,'0'));
const specs={
 'p6-order-of-operations':{objective:'PL-001 P5/P6 order of operations',unit:'number',anchors:ids('sg-p6-num-',1,22,3),domain:cart(range(1200,3825,375),range(24,45,3),range(5,12)),solve:([x,y,z])=>[x+y*z,'Calculate '+x+' + '+y+' × '+z+'.','Multiply before adding.',y+' × '+z+' = '+y*z+'; '+x+' + '+y*z+' = '+(x+y*z)+'.']},
 'p6-percent-of-whole':{objective:'PL-001 P5/P6 percentage of whole',unit:'number',anchors:ids('sg-p6-fpr-',46,54),domain:cart([...range(100,260,20),101,125],[10,20,25,30,40,50,60,75,80]),solve:([n,p])=>n*p%100?null:[n*p/100,'Find '+p+'% of '+n+'.','Multiply the whole by the percentage divided by 100.',n+' × '+p+' ÷ 100 = '+n*p/100+'.']},
 'p6-equivalent-ratio':{objective:'PL-001 P5/P6 equivalent ratios',unit:'beads',anchors:ids('sg-p6-fpr-',82,91),domain:[[2,5],[4,9],[4,7],[5,9],[4,11],[3,7],[4,5],[5,6],[2,7],[3,5]].flatMap(([a,b])=>[8,12,16,20,24,27,30,35,39,40,55,60].map(k=>[a,b,k])),solve:([a,b,k])=>k%a?null:[k/a*b,'The ratio of red beads to blue beads is '+a+':'+b+'. There are '+k+' red beads. How many blue beads are there?','Find how many beads one ratio unit represents.',k+' ÷ '+a+' = '+k/a+'; '+k/a+' × '+b+' = '+k/a*b+' beads.']},
 'p6-liquid-capacity':{objective:'PL-001 P5/P6 liquid volume and capacity',unit:'ml',anchors:ids('sg-p6-geo-',54,61),domain:cart(range(20,55,5),range(10,24,2),range(5,12)),solve:([l,w,h])=>[l*w*h,'A rectangular tank has internal base dimensions '+l+' cm by '+w+' cm. Water is '+h+' cm deep. How much water is in the tank in millilitres?','Find volume in cubic centimetres. One cubic centimetre is one millilitre.',l+' × '+w+' × '+h+' = '+l*w*h+' cm³ = '+l*w*h+' ml.']},
 'p6-arithmetic-mean':{objective:'PL-001 average of a set of data',unit:'number',anchors:ids('sg-p6-stat-',1,5),domain:[...cart([12,16,20,24],[18,22,23,26,30,31],[24,28,32,35,36],[26,30,33,34,38,42]),[8,14,17,21,25],[45,52,63,68,72]],solve:p=>{const total=p.reduce((a,b)=>a+b,0);return p.some((x,i)=>i&&x<p[i-1])||total%p.length?null:[total/p.length,'The recorded values are '+p.join(', ')+'. Find their arithmetic mean.','Add all values, then divide by the number of values.',p.join(' + ')+' = '+total+'; '+total+' ÷ '+p.length+' = '+total/p.length+'.'];}}
};
export const batchIds=Object.freeze(Object.keys(specs));
export function batchSpec(id){if(!Object.hasOwn(specs,id))throw Error('unknown batch family');const s=specs[id];return {objective:s.objective,unit:s.unit,anchors:s.anchors.slice(),domain:s.domain.map(p=>p.slice())};}
export function buildBatch(id){
 const s=specs[id];if(!Object.hasOwn(specs,id))throw Error('unknown batch family');
 return buildCanonicalLedger({family:{id,revision:1,objective:s.objective,status},domain:s.domain,seed,evaluate:p=>{
  const r=s.solve(p);if(!r)return {reason:id==='p6-equivalent-ratio'?'noninteger-ratio-unit':id==='p6-arithmetic-mean'?'nonascending-values-or-noninteger-mean':'noninteger-percentage'};
  const [answer,stem,hint,solution]=r;
  return {item:{id:'cf-sg-'+id+'-v1-'+p.join('-'),parameters:p.slice(),status,format:'numeric',unit:s.unit,stem,answer:String(answer),hint,solution}};
 }});
}
export const batchItemKeys=Object.freeze(['id','parameters','status','format','unit','stem','answer','hint','solution']);
