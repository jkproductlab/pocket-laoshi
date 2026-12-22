// PL-CORE-001 preserved copy: SG CF012.2 at 1a789aa31da738b9a66f0f68a88dca40740d70e5 (dev/pl-cf-012-sg-percentage). Logic unchanged; do not edit without re-pinning.
// CF012 experimental SG-P6-NA2 percentage change; original numeric items.
export function buildPercentageChange(){
 const rows=[];
 const rates=[5,10,15,20,25,30,35,40,45,50];
 for(let t=0;t<4;t++)for(let i=0;i<5;i++)for(const p of rates){
  const original=20*(5+i*3+t*2);
  const increase=t===0||t===2;
  const factor=100+(increase?p:-p);
  const answer=original*factor/100;
  if(!Number.isSafeInteger(answer)||answer<=0)throw Error('noninteger answer');
  const stem=t===0?'Increase '+original+' by '+p+'%.':t===1?'Decrease '+original+' by '+p+'%.':t===2?'A bicycle costs $'+original+'. Its price increases by '+p+'%. What is its new price in dollars?':'A bag costs $'+original+'. Its price is reduced by '+p+'%. What is its new price in dollars?';
  rows.push({id:'cf-sg-p6-percentage-change-v1-'+t+'-'+i+'-'+p,stem,answer:String(answer),unit:t<2?'number':'SGD',answerMode:'integer-only',original,percent:p,direction:increase?'increase':'decrease',template:t});
 }
 return rows;
}
