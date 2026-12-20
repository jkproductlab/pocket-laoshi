import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {build,evaluate,family} from '../content-factory/geometry-cutout.mjs';
import {buildBounded} from '../content-factory/bounded-family.mjs';
import {build as oldBuild,evaluate as oldEvaluate,family as oldFamily} from '../content-factory/fraction-division.mjs';
test('geometry reproducible, exact anchors and explicit exclusions',()=>{
 const p=build();assert.deepEqual(build(),p);assert.deepEqual(p.payload.counts,{domain:1089,accepted:p.payload.items.length,excluded:p.payload.exclusions.length});
 const old=JSON.parse(readFileSync(new URL('../sg/drafts/measurement-geometry.json',import.meta.url)));
 for(const id of family.sourceIds){const q=old.find(q=>q.id===id);const {w,h,x,y}=q.calculation;const i=evaluate([w,h,x,y]).item;assert.equal(i.answer,String(q.answer));assert.notEqual(i.id,q.id);}
 for(const params of [[24,18,24,4],[24,18,6,18],[56,34,56,34]])assert.equal(evaluate(params).reason,'cutout-not-strictly-contained');
 for(const p of [null,[],[24,18,0,4],[24,18,6.5,4],[20,18,6,4]])assert.throws(()=>evaluate(p));
});
test('generic coverage builder can reproduce frozen fraction family without altering it',()=>{
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const fs=[];for(let d=2;d<=10;d++)for(let n=1;n<d;n++)if(gcd(n,d)===1)fs.push([n,d]);
 const params=fs.flatMap(a=>fs.map(b=>[...a,...b]));
 const old=oldBuild(),next=buildBounded({family:oldFamily,domain:params,evaluate:oldEvaluate,seed:'cf001'}).payload;
 assert.deepEqual(next.counts,{domain:961,accepted:297,excluded:664});
 assert.deepEqual(next.items,old.payload.items);
 assert.deepEqual(next.exclusions.map(e=>({key:e.parameters.join('-'),reason:e.reason})),old.payload.exclusions);
});
test('generic ledger fails closed on duplicate, ambiguous, and empty domain',()=>{
 const f=family,domain=[[1]];
 assert.throws(()=>buildBounded({family:f,domain:[],evaluate:()=>({reason:'test'})}));
 assert.throws(()=>buildBounded({family:f,domain:[...domain,...domain],evaluate:()=>({reason:'test'})}));
 assert.throws(()=>buildBounded({family:f,domain,evaluate:()=>({item:{},reason:'test'})}));
 assert.throws(()=>buildBounded({family:f,domain,evaluate:()=>({item:{id:'bad',parameters:[2]}})}));
});
