// PL-CORE-001 evidence generator (development-only, synthetic).
// Predeclared disjoint dev/holdout seeds: sha256("pl-core-001-dev-<i>") and
// sha256("pl-core-001-holdout-<i>"), i=0..63, 40 items each (2560 per dataset).
// Holdout was not used for tuning; generator design used dev-scale prototypes.
// Usage: node content-factory/pl-core-001/evidence.mjs
import {createHash} from 'node:crypto';
import {auditNumericMCQ} from '../mcq-answer-bias.mjs';
import {buildSuccessorMCQ,successorOracle} from './mcq-successor.mjs';
import {buildSgAlgebra,sgAlgebraOracle,buildThTime,thTimeOracle} from './new-families.mjs';
import {buildPercentageChangeLedger} from './preserved/percentage-change-ledger.mjs';
import {buildThMoney} from './preserved/th-money.mjs';
import {exerciseTrustBoundary} from './trust.mjs';

const seed=(label,i)=>createHash('sha256').update(`pl-core-001-${label}-${i}`).digest();

function assess(label){
  const all=[];
  for(let i=0;i<64;i++)all.push(...buildSuccessorMCQ(seed(label,i)));
  let oracleOk=0;
  const codes={};
  let misconceptionDistractors=0,totalDistractors=0,itemsWithAtLeast2=0;
  const distRanks=[0,0,0,0];
  for(const r of all){
    if(successorOracle(r)===r.whole)oracleOk++;
    const cs=Object.values(r.privateOptionCodes).filter(c=>c!=='KEY');
    cs.forEach(c=>{codes[c]=(codes[c]||0)+1;});
    const mis=cs.filter(c=>c!=='M10').length;
    misconceptionDistractors+=mis;totalDistractors+=3;
    if(mis>=2)itemsWithAtLeast2++;
    const values=r.options.map(o=>Number(o.text));
    const sum=values.reduce((a,b)=>a+b,0);
    const d=Math.abs(4*r.whole-sum);
    const others=values.filter(v=>v!==r.whole).map(v=>Math.abs(4*v-sum));
    distRanks[others.filter(x=>x<d).length]++;
  }
  const report=auditNumericMCQ(all);
  const perStratum={};
  for(const p of [10,20,25,40,50]){
    const sub=all.filter(r=>r.percent===p);
    const rr=auditNumericMCQ(sub);
    perStratum[p]={count:sub.length,ranks:rr.ranks,positions:rr.positions,
      maxRule:rr.rules[0].rule,maxAccuracy:+rr.rules[0].accuracy.toFixed(4)};
  }
  return {
    dataset:label,seeds:64,items:all.length,oracle:`${oracleOk}/${all.length}`,
    positions:report.positions,ranks:report.ranks,distanceRanks:distRanks,
    misconceptionRate:+(misconceptionDistractors/totalDistractors).toFixed(4),
    itemsWithAtLeast2Misconceptions:`${itemsWithAtLeast2}/${all.length}`,
    codeCounts:codes,ruleCount:report.rules.length,
    maxRule:report.rules[0].rule,maxAccuracy:+report.rules[0].accuracy.toFixed(4),
    gate:report.rules[0].accuracy>0.30?'FAIL (>0.30)':report.rules[0].accuracy>0.28?'WARNING (>0.28)':'TARGET (<=0.28)',
    topRules:report.rules.slice(0,10).map(r=>({rule:r.rule,accuracy:+r.accuracy.toFixed(4),
      soleMatches:r.soleMatches,soleCorrect:r.soleCorrect})),
    perStratum,
  };
}

const algebra=buildSgAlgebra();
const time=buildThTime();
const evidence={
  generatedBy:'content-factory/pl-core-001/evidence.mjs',
  successorMCQ:{status:'quarantined-research-only-no-go',adapterExposure:'none; explicit research import only',dev:assess('dev'),holdout:assess('holdout')},
  preserved:{
    sgPercentageChange:{count:200,pin:buildPercentageChangeLedger().sha256},
    thMoney:{count:200,pin:buildThMoney().sha256},
  },
  newFamilies:{
    sgAlgebra:{count:algebra.length,distinctStems:new Set(algebra.map(r=>r.stem)).size,oracle:`${algebra.filter(r=>sgAlgebraOracle(r.stem)===Number(r.answer)).length}/${algebra.length}`},
    thTime:{count:time.length,distinctStems:new Set(time.map(r=>r.stem)).size,oracle:`${time.filter(r=>thTimeOracle(r.stem)===Number(r.answer)).length}/${time.length}`},
  },
  trustBoundary:exerciseTrustBoundary(),
};
console.log(JSON.stringify(evidence,null,2));
