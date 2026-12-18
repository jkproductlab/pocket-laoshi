import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {makeMCQ,misconceptionOptions} from '../shared/sg-formats.mjs';

const bank=readdirSync(new URL('../sg/drafts/',import.meta.url))
  .flatMap(f=>JSON.parse(readFileSync(new URL('../sg/drafts/'+f,import.meta.url))));
const conversions=new Map([['sg-p6-num-012',235],['sg-p6-num-024',364]]);
const ids=[...conversions.keys(),...Array.from({length:9},(_,i)=>'sg-p6-fpr-'+String(i+55).padStart(3,'0'))];
for(const id of ids)test('A6b bounded feasible alternatives: '+id,()=>{
  const q=bank.find(q=>q.id===id);assert.ok(q);assert.equal(q.qaStatus,'draft');
  const isConversion=conversions.has(id);
  let key,lower,upper;
  if(isConversion){
    // Parse displayed length as decimal digits, not stored calculation.
    const [,m,cm]=q.stem.match(/ribbon is (\d+)\.(\d{2}) metres/);
    key=100*Number(m)+Number(cm);
    assert.equal(key,conversions.get(id));
    assert.equal(q.revision,'2');
    assert.equal(q.calculation.placeValueOptions,true);
    assert.equal(q.steps.at(-1),m+'.'+cm+' × 100 = '+key);
    lower=.8*key;upper=1.2*key;
  }else{
    const part=Number(q.stem.match(/has (\d+) pupils/)[1]);
    const p=Number(q.stem.match(/This is (\d+)%/)[1]);
    key=100*part/p;
    assert.equal(q.revision,'1');
    lower=Math.max(part+1,key/4);upper=2*key;
  }
  assert.equal(q.answer,key);
  const pool=misconceptionOptions(q);
  assert.ok(pool.length>=3);
  for(const d of pool){
    assert.ok(Number.isInteger(d.value)&&d.value>=lower&&d.value<=upper&&d.value!==key,JSON.stringify(d));
  }
  const m1=makeMCQ(q,1),m2=makeMCQ(q,2);
  assert.ok(m1&&m2);assert.deepEqual(m1.options,m2.options);assert.equal(m1.answer,m2.answer);
  for(const m of [m1,m2]){
    assert.equal(m.sourceId,id);assert.equal(m.numericAnswer,key);
    const vals=m.options.map(o=>Number(o.label));
    assert.equal(new Set(vals).size,4);
    assert.ok(vals.every(x=>Number.isInteger(x)&&x>=lower&&x<=upper));
    assert.equal(Number(m.options.find(o=>o.id===m.answer).label),key);
  }
});
