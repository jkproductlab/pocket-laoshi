import test from 'node:test';
import assert from 'node:assert/strict';
import {syntheticAuthority} from './issuance-proof.mjs';
const r=(id,seed,approval)=>({issuanceId:id,seedCommitment:seed.repeat(64),approvalHash:approval.repeat(64)});
test('shared authority rejects reuse and rollback',async()=>{
 const a=syntheticAuthority(),empty=a.snapshot(),first=r('one','a','b');
 const results=await Promise.allSettled(Array.from({length:8},()=>Promise.resolve().then(()=>a.reserve(first))));
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(a.checkpoint().sequence,1);
 for(const x of [r('one','c','d'),r('two','a','d'),r('two','c','b')])assert.throws(()=>a.reserve(x),/reuse/);
 const saved=a.snapshot();a.reserve(r('two','c','d'));const current=a.snapshot();
 a.simulateRestore(saved);assert.throws(()=>a.reserve(r('three','e','f')),/rollback/);
 a.simulateRestore(empty);assert.throws(()=>a.checkpoint(),/rollback/);
 a.simulateRestore(current);assert.equal(a.checkpoint().sequence,2);
 a.simulateAvailability(false);assert.throws(()=>a.reserve(r('three','e','f')),/unavailable/);
 a.simulateAvailability(true);assert.equal(a.reserve(r('three','e','f')).sequence,3);
 const tampered=a.snapshot();tampered[0].approvalHash='0'.repeat(64);a.simulateRestore(tampered);assert.throws(()=>a.checkpoint(),/rollback/);
});
test('separate authorities are NOT globally unique; deployment must enforce one authoritative store',()=>{
 const a=syntheticAuthority(),b=syntheticAuthority(),x=r('one','a','b');
 assert.equal(a.reserve(x).sequence,1);assert.equal(b.reserve(x).sequence,1);
});
