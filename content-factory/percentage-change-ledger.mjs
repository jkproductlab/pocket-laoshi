import {buildCanonicalLedger} from './canonical-ledger.mjs';
import {buildPercentageChange} from './percentage-change.mjs';
export const percentageChangeId='p6-percentage-change';
export const percentageChangeObjective='Provisional SG-P6-NA2 percentage increase and decrease';
export function buildPercentageChangeLedger(){
 const status='experimental-not-for-release';
 const rows=buildPercentageChange();
 const domain=rows.map(r=>[r.template,r.original,r.percent]);
 const lookup=new Map(rows.map(r=>[[r.template,r.original,r.percent].join(':'),r]));
 return buildCanonicalLedger({family:{id:percentageChangeId,revision:1,objective:percentageChangeObjective,status},domain,seed:'cf012',evaluate:parameters=>{
  const r=lookup.get(parameters.join(':'));
  const factor=100+(r.direction==='increase'?r.percent:-r.percent);
  return {item:{id:r.id,parameters,status,format:'numeric',unit:'number',stem:r.stem,answer:r.answer,hint:'Find the percentage change, then add or subtract it from the original amount.',solution:r.original+' × '+factor+' ÷ 100 = '+r.answer+'.'}};
 }});
}
