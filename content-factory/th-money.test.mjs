import test from 'node:test';
import assert from 'node:assert/strict';
import {buildThMoney} from './th-money.mjs';
test('canonical deterministic Thai money domain',()=>{
 const s=buildThMoney(),rows=s.payload.items;
 assert.deepEqual(s,buildThMoney());
 assert.deepEqual(s.payload.counts,{domain:200,accepted:200,excluded:0});
 assert.equal(new Set(rows.map(r=>r.id)).size,200);
 assert.equal(new Set(rows.map(r=>r.stem)).size,200);
 for(let t=0;t<4;t++)assert.equal(rows.filter(r=>r.parameters[0]===t).length,50);
});
test('independent arithmetic parsed from Thai stems',()=>{
 for(const r of buildThMoney().payload.items){
 const n=r.stem.match(/\d+/g).map(BigInt);
 let answer;
 if(r.stem.includes('เงินทอน')){assert.equal(n.length,3);answer=n[2]-n[0]-n[1];}
 else if(r.stem.includes('ทั้งหมด')){assert.equal(n.length,2);answer=n[0]+n[1];}
 else if(r.stem.includes('เหลือเงิน')||r.stem.includes('แพงกว่า')){assert.equal(n.length,2);answer=n[0]-n[1];}
 else assert.fail('unknown Thai template');
 assert.ok(answer>0n);
 assert.equal(r.answer,String(answer));
 assert.equal(r.unit,'THB');
 for(const text of [r.stem,r.hint,r.solution])assert.match(text,/[\u0E00-\u0E7F]/);
 }
});
