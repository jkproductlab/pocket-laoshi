import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeMCQ,misconceptionOptions} from '../shared/sg-formats.mjs';
const files=['measurement-geometry','statistics','whole-algebra-rate'];
const banks=files.flatMap(f=>JSON.parse(readFileSync(new URL('../sg/drafts/'+f+'.json',import.meta.url))));
const eligible=banks.filter(q=>q.ao==='AO1'||q.ao==='AO2');
const sum=v=>v.reduce((a,b)=>a+b,0);
const rawSource=readFileSync(new URL('../shared/sg-formats.mjs',import.meta.url),'utf8');
assert.equal(rawSource.split('out.push({value:x,reason})').length,2,'instrumentation anchor must be unique');
const {misconceptionOptions:rawPool}=await import('data:text/javascript;base64,'+Buffer.from(rawSource.replace('out.push({value:x,reason})','out.push({value:x,reason,raw:value})')).toString('base64'));
function expected(q){
 const c=q.calculation,v=c.values??[],n=q.answer;
 switch(c.op){
 case 'cutout':return {
 'Treat the rectangular cut-out as a triangle':c.w*c.h-c.x*c.y/2,
 'Subtract the sum of cut-out side lengths instead of its area':c.w*c.h-c.x-c.y,
 'Give removed area':c.x*c.y,'Subtract cut-out twice':c.w*c.h-2*c.x*c.y,
 'Remove a full vertical strip instead of the corner':(c.w-c.x)*c.h,
 'Remove a full horizontal strip instead of the corner':c.w*(c.h-c.y),
 'Reduce both outer dimensions by the cut-out dimensions':(c.w-c.x)*(c.h-c.y)};
 case 'height':return {'Double the base area before dividing':n/2,'Use half the base area':2*n,'Assume height equals base width':c.w,'Assume height equals base length':c.l,'Divide by one base side':c.vol/c.l,'Divide by other base side':c.vol/c.w};
 case 'supplement':return {'Assume angles equal':c.x,'Use the difference from 90°':90-c.x,'Halve the supplementary angle':n/2,'Halve the given angle before subtracting':180-c.x/2,'Add half the given angle to 90°':90+c.x/2};
 case 'isosceles':return {'Use the vertex angle':c.apex,'Subtract the full apex from 90°':90-c.apex,'Halve the vertex angle':c.apex/2,'Divide remaining angles by three':(180-c.apex)/3,'Assume an equilateral triangle':60,'Halve the remaining angle sum twice':n/2,'Give combined base angles':2*n,'Assume a right isosceles triangle':45};
 case 'mean':return {'Average only extremes':(Math.min(...v)+Math.max(...v))/2,'Omit lowest value when averaging':(sum(v)-Math.min(...v))/(v.length-1),'Omit highest value when averaging':(sum(v)-Math.max(...v))/(v.length-1),'Average only the first two values':(v[0]+v[1])/2,'Average only the last two values':(v.at(-1)+v.at(-2))/2,'Divide by one extra value':sum(v)/(v.length+1),'Divide by one fewer value':sum(v)/(v.length-1),'Use the lowest observation instead of the average':Math.min(...v),'Use the highest observation instead of the average':Math.max(...v)};
 case 'difference':return {'Use the first compared value':v[c.a],'Use the second compared value':v[c.b],'Halve the difference':n/2,'Halve the smaller value':Math.min(v[c.a],v[c.b])/2,'Find the range instead of the requested difference':Math.max(...v)-Math.min(...v),'Find the average instead of the difference':(v[c.a]+v[c.b])/2};
 case 'divide':if(q.stem.includes('cost per pen'))return {'Subtract instead of divide':c.a-c.b,'Find cost of remaining pens':c.a-n,'Count each pen twice before dividing':n/2,'Find cost of two pens instead of one':n*2,'Count one fewer pen':c.a/(c.b-1),'Count one extra pen':c.a/(c.b+1)};break;
 }
}
test('A7cd exact scope: 159 non-FPR MCQ families',()=>assert.equal(eligible.length,159));
for(const q of eligible)test('A7cd exact pools and both marks '+q.id,()=>{
 const p=misconceptionOptions(q),raw=rawPool(q),c=q.calculation,v=c.values??[];
 const m=makeMCQ(q,1),two=makeMCQ(q,2);assert.ok(m&&two);
 assert.equal(m.answer,two.answer);assert.deepEqual(m.options,two.options);
 assert.equal(new Set(m.options.map(o=>o.label)).size,4);
 assert.equal(+m.options.find(o=>o.id===m.answer).label,q.answer);
 assert.ok(p.length>=3);assert.deepEqual(raw.map(({raw,...x})=>x),p);
 const oracle=expected(q);
 for(const x of raw){
  assert.ok(Math.abs(x.raw-x.value)<1e-9,x.reason);
  if(oracle){assert.ok(Object.hasOwn(oracle,x.reason),x.reason);assert.ok(Math.abs(oracle[x.reason]-x.value)<1e-9,x.reason)}
  if(c.op==='cutout')assert.ok(x.value>0&&x.value<c.w*c.h);
  if(c.op==='height')assert.ok(x.value>0&&x.value<=3*q.answer);
  if(c.op==='isosceles')assert.ok(x.value>0&&x.value<90);
  if(c.op==='mean')assert.ok(x.value>=Math.min(...v)&&x.value<=Math.max(...v));
  if(c.op==='difference')assert.ok(x.value>0&&x.value<=Math.max(v[c.a],v[c.b]));
  if(c.op==='divide'&&q.stem.includes('cost per pen'))assert.ok(x.value>0&&x.value<c.a);
 }
 for(const o of m.options.filter(o=>o.id!==m.answer))assert.ok(p.some(x=>x.value===+o.label&&x.reason===o.reason));
});
