// PL-APP-003 audit of the existing 96 numeric fixtures (PL-APP-002 pool,
// pinned engine 7005d818). Answers are recomputed independently by parsing
// each stem; the stored private answer/solution are never trusted.
// Usage: node qa/pl-app-003/audit.mjs [--write]  (writes audit.csv + AUDIT.md)
import {FIXTURES} from '../../sg/preview/pl-app-002-fixtures.mjs';
import {writeFileSync} from 'node:fs';

const OBJECTIVE_MAP={ // existing provisional objective + inferred skill
  'percentage-increase':'provisional.sg-p6-na2.percentage-change / apply % increase to find new amount',
  'percentage-decrease':'provisional.sg-p6-na2.percentage-change / apply % decrease to find new amount',
  'percentage-increase-sgd':'provisional.sg-p6-na2.percentage-change / apply % increase in SGD context',
  'percentage-decrease-sgd':'provisional.sg-p6-na2.percentage-change / apply % decrease in SGD context',
  'algebra-evaluate':'provisional.sg-p6.algebra-core / substitution into ax+b',
  'algebra-solve':'provisional.sg-p6.algebra-core / solve ax+b=c or ax-b=c',
  'algebra-word':'provisional.sg-p6.algebra-core / reverse multiply-then-add word problem',
};
function recompute(subtopic,stem){
  let m;
  if(subtopic.startsWith('percentage-')){
    m=stem.match(/(?:Increase|Decrease) (\d+) by (\d+)%/)||
      stem.match(/costs \$(\d+)\. Its price (?:increases by|is reduced by) (\d+)%/);
    if(!m)return null;
    const base=+m[1],pct=+m[2],up=subtopic.includes('increase');
    return {operands:[base,pct],answer:base*(up?100+pct:100-pct)/100,steps:2,
      detail:`${base} x ${up?100+pct:100-pct}/100`};
  }
  if(subtopic==='algebra-evaluate'){
    m=stem.match(/If x = (\d+), find the value of (\d+)x \+ (\d+)\./);
    if(!m)return null;const[,x,a,b]=m.map(Number);
    return {operands:[x,a,b],answer:a*x+b,steps:2,detail:`${a} x ${x} + ${b}`};
  }
  if(subtopic==='algebra-solve'){
    m=stem.match(/(\d+)x ([+-−]) (\d+) = (\d+)\. Find x\./);
    if(!m)return null;const a=+m[1],b=+m[3],rhs=+m[4],minus=m[2]!==' + '&&m[2]!=='+';
    return {operands:[a,b,rhs],answer:(minus?rhs+b:rhs-b)/a,steps:2,
      detail:`(${rhs} ${minus?'+':'-'} ${b})/${a}`};
  }
  if(subtopic==='algebra-word'){
    m=stem.match(/multiplied by (\d+) and then (\d+) is added\. The result is (\d+)/);
    if(!m)return null;const[,a,b,rhs]=m.map(Number);
    return {operands:[a,b,rhs],answer:(rhs-b)/a,steps:2,detail:`(${rhs} - ${b})/${a}`};
  }
  return null;
}
const csvCell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
export function auditFixtures(fixtures=FIXTURES){
  const rows=[],seenStem=new Map(),seenId=new Map();
  for(const fam of fixtures.families)for(const item of fam.items){
    const p=item.publicItem,q=item.privateItem;
    const rec=recompute(item.subtopic,p.stem);
    const dupStem=seenStem.has(p.stem),dupId=seenId.has(p.itemId);
    seenStem.set(p.stem,(seenStem.get(p.stem)??0)+1);
    seenId.set(p.itemId,(seenId.get(p.itemId)??0)+1);
    rows.push({familyId:fam.familyId,subtopic:item.subtopic,
      topic:p.topic,objective:OBJECTIVE_MAP[item.subtopic]??p.objectiveId,
      tier:p.calibration?.tier??'unlabelled',itemId:p.itemId,
      sourceItemId:q.sourceItemId,stem:p.stem,unit:p.unit,
      operands:rec?rec.operands.join(';'):'UNPARSED',
      operandMin:rec?Math.min(...rec.operands):'',
      operandMax:rec?Math.max(...rec.operands):'',
      stepsConceptual:rec?rec.steps:'',
      storedAnswer:q.answer,recomputedAnswer:rec?rec.answer:'UNPARSED',
      correct:rec!==null&&Number.isInteger(rec.answer)&&String(rec.answer)===q.answer,
      duplicateStem:dupStem,duplicateId:dupId,recomputeDetail:rec?rec.detail:''});
  }
  const countBy=key=>rows.reduce((acc,r)=>(acc[r[key]]=(acc[r[key]]??0)+1,acc),{});
  const ranges={};
  for(const sub of [...new Set(rows.map(r=>r.subtopic))]){
    const rs=rows.filter(r=>r.subtopic===sub);
    ranges[sub]={n:rs.length,
      operandMin:Math.min(...rs.map(r=>r.operandMin)),
      operandMax:Math.max(...rs.map(r=>r.operandMax)),
      answerMin:Math.min(...rs.map(r=>+r.storedAnswer)),
      answerMax:Math.max(...rs.map(r=>+r.storedAnswer)),
      distinctAnswers:new Set(rs.map(r=>r.storedAnswer)).size,
      steps:[...new Set(rs.map(r=>r.stepsConceptual))]};}
  return {rows,summary:{total:rows.length,byFamily:countBy('familyId'),
    bySubtopic:countBy('subtopic'),byTier:countBy('tier'),
    byTopic:countBy('topic'),correct:rows.filter(r=>r.correct).length,
    incorrect:rows.filter(r=>!r.correct).length,
    duplicateStems:rows.filter(r=>r.duplicateStem).length,
    duplicateIds:rows.filter(r=>r.duplicateId).length,
    distinctStems:seenStem.size,distinctIds:seenId.size,ranges}};
}
export function toCsv(rows){
  const cols=['familyId','subtopic','topic','objective','tier','itemId',
    'sourceItemId','stem','unit','operands','operandMin','operandMax',
    'stepsConceptual','storedAnswer','recomputedAnswer','correct',
    'duplicateStem','duplicateId','recomputeDetail'];
  return [cols.join(','),...rows.map(r=>cols.map(c=>csvCell(r[c])).join(','))].join('\n')+'\n';
}
export function toMarkdown({rows,summary}){
  const table=(obj)=>Object.entries(obj).map(([k,v])=>`| ${k} | ${v} |`).join('\n');
  const rangeRows=Object.entries(summary.ranges).map(([k,r])=>
    `| ${k} | ${r.n} | ${r.operandMin}-${r.operandMax} | ${r.answerMin}-${r.answerMax} | ${r.distinctAnswers} | ${r.steps.join(',')} |`).join('\n');
  return `# PL-APP-003 audit — existing 96 numeric fixtures

Base candidate 91f27e629dbff7822bfedea012d13e9c0212d8ed; pinned engine
7005d818b735564596b974e22587c7209961565f (immutable, not mutated).
Method: every stem parsed and answer recomputed independently
(\`qa/pl-app-003/audit.mjs\`); stored answers/solutions not trusted.
Steps = conceptual operations (percentage: find change/multiplier then
apply; evaluate: multiply then add; solve/word: undo add/subtract then divide).

## Counts
Total: ${summary.total}; correct on independent recomputation:
${summary.correct}/${summary.total}; incorrect/unparsed: ${summary.incorrect}.
Distinct stems: ${summary.distinctStems}; distinct item IDs:
${summary.distinctIds}; duplicate stems: ${summary.duplicateStems};
duplicate IDs: ${summary.duplicateIds}.

| Family | n |
|---|---|
${table(summary.byFamily)}

| Subtopic | n |
|---|---|
${table(summary.bySubtopic)}

| Tier label | n |
|---|---|
${table(summary.byTier)}

No fixture carries a difficulty/tier label — calibration cannot be read
off the existing pool; PL-APP-003 adds internal Basic/Standard/PSLE
Challenge labels in its separate synthetic pool only.

## Ranges, answers, steps
| Subtopic | n | operand range | answer range | distinct answers | steps |
|---|---|---|---|---|---|
${rangeRows}

## Objective mapping
${Object.entries(OBJECTIVE_MAP).map(([k,v])=>`- ${k}: ${v}`).join('\n')}

## Gaps found (addressed by the calibrated pool, legacy pool unchanged)
- No find-the-whole given part + percentage.
- Percentage items always ask for the new amount: never the percentage
  increase/decrease itself, and never the increase/decrease amount alone.
- No simplification of linear expressions; substitution is single-variable
  ax+b with x in 3-8 only; equations are ax±b=c with small operands only.
- No unknown-interpretation in context (what the letter counts).
- Operand scales are narrow (percentage bases 100-460; algebra answers
  4-69): no thousands-scale contextual items, no tier spread.
- Contexts repeat verbatim (bicycle/bag) across all SGD items.
`;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const result=auditFixtures();
  console.log(JSON.stringify(result.summary,null,1));
  if(process.argv.includes('--write')){
    writeFileSync(new URL('./audit.csv',import.meta.url),toCsv(result.rows));
    writeFileSync(new URL('./AUDIT.md',import.meta.url),toMarkdown(result));
    console.log('wrote audit.csv + AUDIT.md');}
}
