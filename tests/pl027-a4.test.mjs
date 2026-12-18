import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formatVariants,makeMCQ,misconceptionOptions,reviewStructured,structuredReviewEligibility} from '../shared/sg-formats.mjs';
import {scoreSGPaper,buildSGPapers} from '../shared/sg-papers.mjs';
import {createExamSet,startSecond,submitPaper,restoreExamSet,snapshotExamInk,commitExamReview} from '../shared/sg-session.mjs';

const bank=['whole-algebra-rate','fractions-percentage-ratio','measurement-geometry','statistics'].flatMap(n=>JSON.parse(readFileSync(new URL('../sg/drafts/'+n+'.json',import.meta.url))));
const {structured}=formatVariants(bank);
const ids=['r1','r2','r3','r4'];
const allSelections=Array.from({length:16},(_,i)=>ids.filter((_,j)=>i&(1<<j)));
test('all 58 structured variants enforce exact eligible criteria for every checkbox combination',()=>{
 assert.equal(structured.length,58);
 for(const q of structured){
  const correct=String(q.answer),wrong=String(q.answer+1);
  for(const [r,allowed] of [
   [{},[]],[{answer:' ',working:' \n '},[]],
   [{answer:correct},['r4']],[{answer:wrong},[]],
   [{answer:wrong,working:'method'},ids.slice(0,3)],
   [{working:'method'},ids.slice(0,3)],
   [{answer:correct,working:'method'},ids],
   [{answer:correct,ink:true},ids],
   [{ink:true},ids.slice(0,3)],
   [{answer:'0x10',working:'method'},ids.slice(0,3)]
  ]){
   assert.deepEqual(structuredReviewEligibility(q,r),allowed,q.id);
   const initial=scoreSGPaper([q],{[q.id]:r});
   assert.equal(initial.confirmed,0);
   assert.equal(initial.pending,allowed.length);
   for(const selection of allSelections){
    const valid=selection.every(id=>allowed.includes(id))&&(!allowed.includes('r4')||selection.includes('r4'));
    if(valid){assert.equal(reviewStructured(q,selection,r),selection.length);assert.equal(scoreSGPaper([q],{[q.id]:r},{[q.id]:selection}).confirmed,selection.length)}
    else{
     assert.throws(()=>reviewStructured(q,selection,r));
     if(allowed.length)assert.throws(()=>scoreSGPaper([q],{[q.id]:r},{[q.id]:selection}));
     else assert.equal(scoreSGPaper([q],{[q.id]:r},{[q.id]:selection}).confirmed,0)
    }
   }
  }
  assert.throws(()=>reviewStructured(q,['r1','r1'],{working:'method'}));
  assert.throws(()=>reviewStructured(q,['fake'],{working:'method'}));
  assert.throws(()=>reviewStructured(q,{},{}));
 }
});
test('answers only, method only and wrong answers cannot exceed allowed marks; decimal and fraction equivalent accepted',()=>{
 const q={...structured[0],answer:.5};
 assert.equal(scoreSGPaper([q],{[q.id]:{answer:'1/2'}}).pending,1);
 assert.equal(scoreSGPaper([q],{[q.id]:{answer:'1/2'}},{[q.id]:['r4']}).confirmed,1);
 assert.throws(()=>scoreSGPaper([q],{[q.id]:{answer:'1/2'}},{[q.id]:[]}));
 const r={[q.id]:{answer:'0.6',working:'valid method with arithmetic error'}};
 assert.equal(scoreSGPaper([q],r,{[q.id]:['r1','r2','r3']}).confirmed,3);
 assert.throws(()=>scoreSGPaper([q],r,{[q.id]:ids}));
 const malformed={...q,rubric:q.rubric.map((r,i)=>i===1?{...r,id:'r1'}:r)};
 assert.throws(()=>structuredReviewEligibility(malformed,{answer:'1/2'}));
});
test('handwriting snapshot accepts only validated strokes for the relevant question; grid alone and damaged payload do not count',()=>{
 const [a,b,c,d]=structured,mcq=formatVariants(bank).mcq[0];
 const raw=JSON.stringify({schema:1,grid:true,strokes:[[[.1,.2],[.2,.3]]]});
 const data={[a.id]:raw,[b.id]:JSON.stringify({schema:1,grid:true,strokes:[]}),[c.id]:'invalid',[d.id]:JSON.stringify({schema:1,grid:false,strokes:[[[2,3]]]})};
 let read=[];
 const next=snapshotExamInk([a,b,c,d,mcq],{[b.id]:{answer:String(b.answer),working:'',ink:true},[mcq.id]:{answer:'A',working:''}},q=>{read.push(q.id);return data[q.id]??null});
 assert.deepEqual(read,[a.id,b.id,c.id,d.id]);
 assert.equal(next[a.id].ink,true);assert.equal(next[b.id].ink,undefined);assert.equal(next[c.id],undefined);assert.equal(next[d.id],undefined);
 assert.equal(scoreSGPaper([a],next).pending,3);
 assert.equal(scoreSGPaper([b],next).pending,1);
});
test('review is only allowed after submission for the exact paper item; invalid saved reviews return to pending across reload',()=>{
 const papers=buildSGPapers(bank,()=>.5),start=100000,s=createExamSet(papers,start),q=papers.p2.find(q=>q.format==='structured');
 assert.throws(()=>commitExamReview(s,'p2',q,ids));
 submitPaper(s,'p1',start+9000);startSecond(s,start+10000);
 s.papers.p2.responses[q.id]={answer:String(q.answer),working:''};
 assert.throws(()=>commitExamReview(s,'p2',q,['r4']));
 submitPaper(s,'p2',start+11000);
 assert.throws(()=>commitExamReview(s,'p2',q,ids));
 assert.throws(()=>commitExamReview(s,'p2',{...q,stem:'changed'},['r4']));
 assert.equal(commitExamReview(s,'p2',q,['r4']).earned,1);
 assert.deepEqual(restoreExamSet(JSON.stringify(s),bank,start+12000).session.papers.p2.reviews[q.id],['r4']);
 s.papers.p2.reviews[q.id]=ids;
 const restored=restoreExamSet(JSON.stringify(s),bank,start+12000).session;
 assert.equal(restored.papers.p2.reviews[q.id],undefined);
 assert.equal(scoreSGPaper([q],restored.papers.p2.responses,restored.papers.p2.reviews).pending,1);
 s.papers.p2.responses[q.id]={answer:'',working:'',ink:true};
 s.papers.p2.reviews[q.id]=['r1','r3'];
 const inkRestored=restoreExamSet(JSON.stringify(s),bank,start+12000).session.papers.p2;
 assert.deepEqual(inkRestored.reviews[q.id],['r1','r3']);
 assert.equal(scoreSGPaper([q],inkRestored.responses,inkRestored.reviews).confirmed,2);
});
test('A1 selected fraction options retain exact arithmetic and remaining mango count choices are whole',()=>{
 for(const q of bank.filter(q=>q.calculation.fractionOperands)){
  const c=q.calculation;
  const raw={'Multiply instead of divide':c.a*c.b,'Add instead of divide':c.a+c.b,'Use dividend alone':c.a,'Reverse the division':c.b/c.a,'Increase dividend before multiplying':(c.a+1)*c.b,'Increase divisor before multiplying':c.a*(c.b+1)};
  for(const marks of [1,2]){
   const m=makeMCQ(q,marks);assert.ok(m);
   for(const o of m.options.filter(o=>o.id!==m.answer)){
    assert.ok(Math.abs(Number(o.label)-raw[o.reason])<1e-9,q.id+' '+o.reason);
    assert.ok(Number(o.label)/q.answer>=.1&&Number(o.label)/q.answer<=10);
   }
  }
 }
 const q=bank.find(q=>q.id==='sg-p6-stat-008');assert.equal(q.answer,184);
 assert.ok(makeMCQ(q).options.every(o=>Number.isInteger(Number(o.label))));
 assert.ok(misconceptionOptions(q).every(o=>Number.isInteger(o.value)));
});

test('review screen handler disables unearned criteria, refuses pre-submission and rolls back on save failure',async()=>{
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../sg/preview/preview.mjs',import.meta.url),'utf8');
 const implementation=source.slice(source.indexOf('function reviewQuestion('),source.indexOf('function results()'));
 const papers=buildSGPapers(bank,()=>.5),s=createExamSet(papers,100000),q=papers.p2.find(q=>q.format==='structured');
 submitPaper(s,'p1',101000);startSecond(s,102000);const p=s.papers.p2;
 p.responses[q.id]={answer:String(q.answer),working:''};
 const el=tag=>({tag,children:[],append(...items){this.children.push(...items)}});
 const addText=(host,tag,text)=>{const node={...el(tag),text};host.append(node);return node};
 let written=false,historyWrites=0,rerenders=0;
 const context={document:{createElement:el,createTextNode:text=>({text})},structuredReviewEligibility,scoreSGPaper,commitExamReview,addText,session:s,state:()=>p,stale:false,screen:'results',history:{},recordSG:(h,id,correct)=>({...h,[id]:{correct,attempts:1}}),save:()=>written,saveHistory:()=>historyWrites++,results:()=>rerenders++,notify:()=>{}};
 runInNewContext(implementation,context);
 let article=el('article');context.reviewQuestion(q,p,article,false);assert.equal(article.children.length,0);
 submitPaper(s,'p2',103000);context.reviewQuestion(q,p,article,false);
 const field=article.children[0],checks=field.children.filter(c=>c.tag==='label').map(c=>c.children[0]),button=field.children.find(c=>c.tag==='button');
 assert.deepEqual(checks.map(c=>!!c.disabled),[true,true,true,true]);assert.equal(checks[3].checked,true);
 for(const c of checks)c.checked=true;button.onclick();
 assert.equal(p.reviews[q.id],undefined);assert.equal(historyWrites,0);assert.equal(rerenders,0);
 written=true;button.onclick();assert.deepEqual(Array.from(p.reviews[q.id]),['r4']);assert.equal(historyWrites,1);assert.equal(rerenders,1);
});
