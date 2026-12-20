// Offline experimental family; never imported by the application.
import {createHash} from 'node:crypto';
export const family = Object.freeze({
  id:'proper-fraction-division-decimal', revision:1, country:'SG',
  curriculum:'2021-primary-cohort', grade:6, subject:'mathematics', locale:'en-SG',
  objective:'PL-001 P5/P6 divide proper fraction by proper fraction',
  sourceIds:Array.from({length:9},(_,i)=>'sg-p6-fpr-'+String(i+10).padStart(3,'0')),
  provenance:'Original Pocket LaoShi draft family; curriculum and educator validation pending',
  domain:{denominatorMin:2,denominatorMax:10,reduced:true,unlikeDenominators:true,maxDecimalPlaces:3,maxValue:10},
  cognitiveDemand:'procedural', difficulty:'uncalibrated', marks:null,
  status:'experimental-not-for-release'
});
const gcd=(a,b)=>b?gcd(b,a%b):a;
const digest=s=>createHash('sha256').update(s).digest('hex');
function exact(n,d) {
  if(n<=0||d<=0||n>10*d)return null;
  const scaled=n*1000;
  if(scaled%d!==0)return null;
  const units=scaled/d;
  return String(Math.floor(units/1000))+(units%1000?'.'+String(units%1000).padStart(3,'0').replace(/0+$/,''):'');
}
export function evaluate(p,seed='cf001') {
  if(typeof seed!=='string'||!seed||seed.length>128)throw Error('invalid seed');
  if(!Array.isArray(p)||p.length!==4||!p.every(Number.isSafeInteger))throw Error('invalid operands');
  const [a,b,c,d]=p;
  if(b<2||b>10||d<2||d>10||a<=0||a>=b||c<=0||c>=d||gcd(a,b)!==1||gcd(c,d)!==1)throw Error('out of domain');
  const key=p.join('-');
  if(b===d)return {key,reason:'like-denominators'};
  const answer=exact(a*d,b*c);
  if(answer===null)return {key,reason:'answer-not-exact-within-display-domain'};
  const raw=[
    ['multiply-without-inverting',a*c,b*d],
    ['invert-dividend-instead',b*c,a*d],
    ['invert-both-fractions',b*d,a*c],
    ['add-instead',a*d+b*c,b*d],
    ['subtract-instead',a*d-b*c,b*d]
  ];
  const seen=new Set([answer]), alternatives=[], rejectedOptions=[];
  for(const [reason,n,den] of raw){
    const value=exact(n,den);
    if(value===null||seen.has(value)){rejectedOptions.push({reason,disposition:value===null?'outside-display-domain':'duplicate-or-correct'});continue;}
    seen.add(value);alternatives.push({reason,value});
  }
  const options=alternatives.length>=3?[{reason:'correct',value:answer},...alternatives.slice(0,3)].sort((x,y)=>digest(JSON.stringify([seed,key,x.reason])).localeCompare(digest(JSON.stringify([seed,key,y.reason])))):null;
  const item={id:'cf-sg-p6-fraction-div-v1-'+key,parameters:p.slice(),status:family.status,
    stem:'Calculate ('+a+'/'+b+') ÷ ('+c+'/'+d+'). Give your answer as a decimal.',
    answer,hint:'Multiply by the reciprocal of the divisor, then express the result as a decimal.',
    solution:a+'/'+b+' × '+d+'/'+c+' = '+(a*d)+'/'+(b*c)+' = '+answer,
    numeric:{answer},mcq:options?{options,correctIndex:options.findIndex(x=>x.reason==='correct')}:null,
    mcqExclusion:options?null:'insufficient-distinct-exact-alternatives',alternatives,rejectedOptions};
  return {key,item};
}
export function build(seed='cf001'){
  const fractions=[];
  for(let b=2;b<=10;b++)for(let a=1;a<b;a++)if(gcd(a,b)===1)fractions.push([a,b]);
  const items=[],exclusions=[];
  for(const left of fractions)for(const right of fractions){
    const result=evaluate([...left,...right],seed);
    if(result.item)items.push(result.item);else exclusions.push(result);
  }
  const counts={pairs:fractions.length**2,numeric:items.length,mcq:items.filter(i=>i.mcq).length,mcqExcluded:items.filter(i=>!i.mcq).length,excluded:exclusions.length};
  if(counts.numeric+counts.excluded!==counts.pairs||counts.mcq+counts.mcqExcluded!==counts.numeric)throw Error('coverage reconciliation failed');
  const payload={schemaVersion:1,family,seed,counts,exclusions,items};
  return {payload,sha256:digest(JSON.stringify(payload))};
}
