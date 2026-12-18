import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {makeMCQ,misconceptionOptions} from '../shared/sg-formats.mjs';

const bank=readdirSync(new URL('../sg/drafts/',import.meta.url))
  .flatMap(f=>JSON.parse(readFileSync(new URL('../sg/drafts/'+f,import.meta.url))));
const groups={convert:8,percentWhole:9};
const expectedIds=[
  ...Array.from({length:8},(_,i)=>'sg-p6-num-'+String((i+1)*3).padStart(3,'0')),
  ...Array.from({length:9},(_,i)=>'sg-p6-fpr-'+String(55+i).padStart(3,'0'))
].sort();
const chosen=bank.filter(q=>Object.hasOwn(groups,q.calculation.op));
assert.deepEqual(chosen.map(q=>q.id).sort(),expectedIds);

for(const q of chosen)test('A6 exact and explainable options: '+q.id,()=>{
  // Derive from the text, independently of the stored calculation metadata.
  let whole, formulas;
  if(q.calculation.op==='convert'){
    const m=Number(q.stem.match(/ribbon is ([\d.]+) metres/)[1]);
    const integer=Math.trunc(m), fraction=m-integer;
    const decimal=q.stem.match(/ribbon is \d+\.(\d{2}) metres/);
    const t=decimal?Number(decimal[1][0]):0, u=decimal?Number(decimal[1][1]):0;
    whole=m*100;
    formulas={
      'Confuse centimetres with decimetres':m*10,
      'Confuse centimetres with millimetres':m*1000,
      'Leave metres unconverted':m,
      'Reverse conversion':m/100,
      'Ignore fractional metres':integer*100,
      'Round metres before converting':Math.round(m)*100,
      'Ignore whole metres':fraction*100,
      'Convert whole metres but leave fractional metres unconverted':integer*100+fraction,
      'Ignore the hundredths digit before converting':integer*100+t*10,
      'Ignore the tenths digit before converting':integer*100+u,
      'Swap tenths and hundredths digits before converting':integer*100+u*10+t
    };
  }else{
    const part=Number(q.stem.match(/has (\d+) pupils/)[1]);
    const percent=Number(q.stem.match(/This is (\d+)%/)[1])/100;
    whole=part/percent;
    formulas={
      'Find non-bus pupils instead of the whole':whole-part,
      'Add remaining percentage points as pupil count':part+100*(1-percent),
      'Add stated percentage points as pupil count':part+100*percent,
      'Increase the given part by the stated percentage':part+part*percent,
      'Increase the given part by the complementary percentage':part+part*(1-percent),
      'Treat the given part as the complementary percentage':part/(1-percent),
      'Count the given part again after finding the whole':whole+part,
      'Count the remaining pupils again after finding the whole':whole+(whole-part)
    };
  }
  assert.ok(Math.abs(q.answer-whole)<1e-9);
  const verify=(value,reason)=>{
    assert.ok(Object.hasOwn(formulas,reason),reason);
    assert.ok(Math.abs(value-formulas[reason])<1e-9,reason+' '+value);
    assert.ok(value>0&&value!==q.answer);
    if(q.calculation.op==='percentWhole')assert.ok(Number.isInteger(value));
  };
  const pool=misconceptionOptions(q);
  assert.ok(pool.length>=3);
  for(const d of pool)verify(d.value,d.reason);
  for(const marks of [1,2]){
    const mcq=makeMCQ(q,marks);
    assert.ok(mcq);assert.equal(mcq.marks,marks);assert.equal(mcq.sourceId,q.id);
    assert.equal(mcq.numericAnswer,q.answer);
    assert.equal(mcq.options.length,4);
    assert.equal(new Set(mcq.options.map(o=>o.label)).size,4);
    const key=mcq.options.find(o=>o.id===mcq.answer);
    assert.equal(Number(key.label),q.answer);assert.equal(key.reason,'Correct answer');
    for(const o of mcq.options.filter(o=>o.id!==mcq.answer))verify(Number(o.label),o.reason);
  }
});
