import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {makeMCQ,makeStructured,misconceptionOptions} from '../shared/sg-formats.mjs';
const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
const byId=new Map(bank.map(q=>[q.id,q]));
// 033 explicit density/count
assert.match(byId.get('sg-p6-fpr-033').stem,/exactly 42 seedlings/);assert.match(byId.get('sg-p6-fpr-033').stem,/same density/);assert.equal(byId.get('sg-p6-fpr-033').answer,98);
// 083/085/086 integer distractors, 086 grams
for(const id of ['sg-p6-fpr-083','sg-p6-fpr-085','sg-p6-fpr-086']){const m=makeMCQ(byId.get(id),1);assert.ok(m,id);assert.ok(m.options.every(o=>Number.isInteger(Number(o.label))),id+' '+m.options.map(o=>o.label))}
assert.match(byId.get('sg-p6-fpr-086').stem,/16 g of flour/);assert.match(byId.get('sg-p6-fpr-086').stem,/grams of sugar/);
// 105 generated rubric singular grammar
const st=makeStructured(byId.get('sg-p6-fpr-105'));assert.ok(st);assert.match(st.rubric[0].criterion,/unchanged difference/);assert.match(st.rubric[1].criterion,/1 original unit represents 11/);assert.doesNotMatch(st.rubric.map(r=>r.criterion).join(' '),/1 (?:original )?units/);
// MCQ batch: no silently excluded eligible, fractional count distractors gone, bias bounded
let total=0,second=0;const pos={A:0,B:0,C:0,D:0};const ranks=[0,0,0,0];const bankRanks={};
for(const f of readdirSync(new URL('../sg/drafts/',import.meta.url))){bankRanks[f]=[0,0,0,0];for(const q of JSON.parse(readFileSync(new URL('../sg/drafts/'+f,import.meta.url)))){if(q.ao==='AO3'){assert.equal(makeMCQ(q,1),null);continue}const m=makeMCQ(q,1);assert.ok(m,'excluded '+q.id);total++;pos[m.answer]++;const v=m.options.map(o=>Number(o.label)).sort((a,b)=>a-b);if(q.answer===v[2])second++;ranks[v.indexOf(q.answer)]++;bankRanks[f][v.indexOf(q.answer)]++;assert.equal(new Set(v).size,4,q.id)}}
assert.ok(second/total<0.32,'second-largest '+(second/total));assert.ok(ranks.every(n=>n/total>0.12&&n/total<0.38),'ranks '+ranks);for(const [f,r] of Object.entries(bankRanks)){const n=r.reduce((a,b)=>a+b,0);assert.ok(r.every(x=>x/n>0.08&&x/n<0.45),f+' ranks '+r)}assert.ok(Object.values(pos).every(n=>n/total>0.15&&n/total<0.35),JSON.stringify(pos));
console.log('PL-027 A3 PASS mcq',total,'ranks',ranks,'bankRanks',bankRanks,'pos',pos);
