import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeMCQ,misconceptionOptions} from '../shared/sg-formats.mjs';
const bank=JSON.parse(readFileSync(new URL('../sg/drafts/fractions-percentage-ratio.json',import.meta.url)));
const qFor=id=>bank.find(q=>q.id==='sg-p6-fpr-'+id);
function verify(q,key,formulas,valid){
 assert.equal(q.answer,key);
 const check=(x,r)=>{assert.ok(valid(x)&&x!==key,r);assert.ok(Object.hasOwn(formulas,r),r);assert.ok(Math.abs(x-formulas[r])<1e-9,r)};
 for(const d of misconceptionOptions(q))check(d.value,d.reason);
 const m=makeMCQ(q),two=makeMCQ(q,2);assert.ok(m&&two);assert.deepEqual(m.options,two.options);assert.equal(m.answer,two.answer);
 assert.equal(new Set(m.options.map(o=>o.label)).size,4);
 assert.equal(Number(m.options.find(o=>o.id===m.answer).label),key);
 for(const o of m.options.filter(o=>o.id!==m.answer))check(Number(o.label),o.reason);
}
for(const id of ['001','003','004','005','007','008','009'])test('A7b unit division '+id,()=>{
 const q=qFor(id),[,a,b]=q.stem.match(/Calculate (\d+) ÷ \(1\/(\d+)\)/).map(Number);
 verify(q,a*b,{'Add dividend and denominator instead of multiplying':a+b,'Omit one whole when counting fractional groups':(a-1)*b,'Count fractional groups in only one whole':b,'Count whole units again after counting fractional groups':a*b+a,'Count the fractional groups in one extra whole':(a+1)*b},x=>Number.isInteger(x)&&x>a);
});
for(const id of ['020','024'])test('A7b remainder '+id,()=>{
 const q=qFor(id),n=Number(q.stem.match(/had (\d+)/)[1]),[,k,d]=q.stem.match(/(\d+)\/(\d+)/).map(Number);
 verify(q,n-n*k/d,{'Find used amount instead of remaining amount':n*k/d,'Find one equal part only':n/d,'Subtract the numerator as an amount':n-k,'Subtract only one equal part':n-n/d,'Subtract the used amount twice':n-2*n*k/d},x=>x>0&&x<n);
});
for(const id of ['030','034','036'])test('A7b fractional whole '+id,()=>{
 const q=qFor(id),n=Number(q.stem.match(/(\d+) stickers/)[1]),[,k,d]=q.stem.match(/(\d+)\/(\d+)/).map(Number),key=n*d/k;
 const m=makeMCQ(q),two=makeMCQ(q,2);assert.equal(q.answer,key);assert.deepEqual(m.options,two.options);assert.equal(Number(m.options.find(o=>o.id===m.answer).label),key);assert.equal(new Set(m.options.map(o=>o.label)).size,4);
 for(const x of [...misconceptionOptions(q).map(o=>o.value),...m.options.map(o=>Number(o.label))])assert.ok(Number.isInteger(x)&&x>n&&x<=2*key);
});
for(const id of ['064','065','066','067','068','069','070','071','072'])test('A7b percentage change '+id,()=>{
 const q=qFor(id),reduced=q.stem.includes('reduced'),n=Number(q.stem.match(reduced?/costs \$(\d+)/:/sold (\d+) notebooks/)[1]),p=(reduced?-1:1)*Number(q.stem.match(/(\d+)%/)[1]),key=n*(100+p)/100;
 verify(q,key,{'Use signed percentage points as the change amount':n+p,'Apply the same change amount twice':n*(100+2*p)/100,'Apply the percentage change twice in succession':n*(100+p)**2/10000,'Use the final amount as the percentage base':n*100/(100-p),'Find the percentage of the percentage number instead of the original amount':n+Math.sign(p)*p**2/100},x=>x>0&&(reduced?x<n:x>n&&Number.isInteger(x))&&x>=key/4&&x<=2*key);
});
test('A7b retains two minor warnings, no forced changes',()=>{
 assert.deepEqual(makeMCQ(qFor('046')).options.map(o=>+o.label),[90,10,20,1]);
 assert.deepEqual(makeMCQ(qFor('051')).options.map(o=>+o.label),[52,50,150,100]);
});
test('A7b records full percentage rank limitation without excluding items',()=>{
 const items=bank.filter(q=>q.topic==='Percentage'&&q.ao!=='AO3');assert.equal(items.length,27);
 const ranks=[0,0,0,0];for(const q of items){const m=makeMCQ(q);assert.ok(m);ranks[m.options.map(o=>+o.label).sort((a,b)=>a-b).indexOf(q.answer)]++}
 assert.deepEqual(ranks,[0,14,11,2]); // Known residual concentration: not an academic PASS.
});
