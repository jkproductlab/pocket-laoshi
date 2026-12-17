import test from 'node:test';import assert from 'node:assert/strict';
import {createSession} from '../shared/thai-nt-session.mjs';
import {createResult,restoreResult,withReview,unansweredCount} from '../shared/thai-nt-result.mjs';
const paper=[{id:'a',format:'mcq',marks:3,answer:'1',options:[{id:'1'},{id:'2'}]},{id:'b',format:'numeric',marks:4,answer:10},{id:'c',format:'structured',marks:10,answer:5,calculation:{op:'subtractProduct'}}],now=2000;
const make=()=>createResult(createSession(paper,1000),paper,{a:'1',b:'9',c:'working'},now);
test('completed result restores response, mode and reviews including zero',()=>{let r=withReview(make(),paper,'b',[]);r=withReview(r,paper,'c',['multiply']);assert.deepEqual(restoreResult(JSON.stringify(r),paper,3000),r)});
test('reset review is pending again and rejects invalid or automatically graded item',()=>{const r=withReview(make(),paper,'b',['partial']);assert.deepEqual(withReview(r,paper,'b',null).reviews,{});assert.throws(()=>withReview(r,paper,'a',[]));assert.throws(()=>withReview(r,paper,'b',['bad']))});
test('invalid or changed paper rejected and bad reviews discarded',()=>{const r=make();assert.equal(restoreResult(JSON.stringify(r),paper,1999),null);assert.equal(restoreResult(JSON.stringify(r),[{...paper[0],answer:'2'},...paper.slice(1)],3000),null);assert.deepEqual(restoreResult(JSON.stringify({...r,reviews:{a:[],b:['bad'],c:[]}}),paper,3000).reviews,{c:[]})});
test('unanswered counter treats whitespace and missing responses as blank',()=>{assert.equal(unansweredCount(paper,{a:'1',b:'  '}),2);assert.equal(unansweredCount(paper,{a:'1',b:'0',c:'working'}),0)});
