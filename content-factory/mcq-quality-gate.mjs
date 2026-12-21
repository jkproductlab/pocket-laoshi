import {auditNumericMCQ} from './mcq-answer-bias.mjs';
import {createHash} from 'node:crypto';
// Trusted offline inputs only. External QA must establish provenance and regression evidence.
export function assessMCQQuality({development,holdout,build,oracle}){
 const seen=new Set();
 function assess(seeds){
  if(!Array.isArray(seeds)||seeds.length<64||seeds.length>256)throw Error('64–256 seeds required per dataset');
  const all=[];
  for(const seed of seeds){
   if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('invalid seed');
   const key=createHash('sha256').update(seed).digest('hex');
   if(seen.has(key))throw Error('duplicate or overlapping seed');seen.add(key);
   const rows=build(seed);
   if(!Array.isArray(rows)||rows.length!==40||JSON.stringify(rows)!==JSON.stringify(build(seed)))throw Error('generation or reconstruction failure');
   const ids=new Set(),positions=[0,0,0,0],ranks=[0,0,0,0];
   for(const r of rows){
    if(typeof r.id!=='string'||ids.has(r.id)||!Array.isArray(r.options)||r.options.length!==4||new Set(r.options.map(o=>o.id)).size!==4)throw Error('invalid item');
    ids.add(r.id);
    const vs=r.options.map(o=>Number(o.text)),a=r.options.findIndex(o=>o.id===r.answer);
    if(a<0||vs.some(v=>!Number.isSafeInteger(v)||v<=0)||new Set(vs).size!==4||oracle(r)!==vs[a])throw Error('oracle or option failure');
    positions[a]++;ranks[vs.filter(v=>v<vs[a]).length]++;
   }
   if([...positions,...ranks].some(n=>n!==10))throw Error('balance failure');
   all.push(...rows);
  }
  const report=auditNumericMCQ(all),maximum=report.rules[0].accuracy;
  return {count:all.length,ruleCount:report.rules.length,maximum,status:maximum>0.30?'fail':maximum>0.28?'warning':'target',topRules:report.rules.slice(0,20)};
 }
 try{
  const dev=assess(development),held=assess(holdout);
  return {status:[dev,held].some(x=>x.status==='fail')?'fail':[dev,held].some(x=>x.status==='warning')?'warning':'target',development:dev,holdout:held,scope:'numeric option-only gate; external QA required'};
 }catch(e){return {status:'fail',reason:e.message};}
}
