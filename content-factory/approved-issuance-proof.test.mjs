import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,randomBytes} from 'node:crypto';
import {hashText} from './canonical.mjs';
import {authorize,verifyApproved} from './approval-proof.mjs';
import {syntheticAuthority} from './issuance-proof.mjs';
import {syntheticManifest,issueSynthetic} from './approved-issuance-proof.mjs';
function fixture(){
 const a=generateKeyPairSync('ed25519'),s=generateKeyPairSync('ed25519');
 const authority=syntheticAuthority();
 const candidate={issuanceId:'synthetic-1',sourceCommit:'a'.repeat(40),registryHash:'b'.repeat(64),generatorRevision:1,objectiveId:'SG.TEST',publicText:'synthetic exercise',privateText:'synthetic answer',seed:randomBytes(32)};
 const expectedFor=c=>({schema:1,status:'experimental-not-for-release',issuanceId:c.issuanceId,sourceCommit:c.sourceCommit,registryHash:c.registryHash,generatorRevision:c.generatorRevision,audience:'offline-synthetic',manifestHash:hashText(syntheticManifest(c)),issuedAt:100,expiresAt:200});
 const expected=expectedFor(candidate),envelope=authorize(expected,a.privateKey);
 const issue=(c=candidate,e=envelope,p=expected,k=s.privateKey,n=150)=>issueSynthetic(c,e,p,a.publicKey,k,authority,n);
 return {a,s,authority,candidate,expected,envelope,expectedFor,issue};
}
test('exact approved candidate signs once; verifier remains read-only',()=>{
 const f=fixture(),r=f.issue();
 assert.equal(r.checkpoint.sequence,1);assert.equal(verifyApproved(r.manifestText,r.signature,f.envelope,f.expected,f.a.publicKey,f.s.publicKey,150),true);
 assert.equal(verifyApproved(r.manifestText,r.signature,f.envelope,f.expected,f.a.publicKey,f.s.publicKey,150),true);
 assert.throws(()=>f.issue(),/reuse/);
 assert.equal(f.authority.checkpoint().sequence,1);
 assert.ok(!r.manifestText.includes(f.candidate.privateText));assert.ok(!r.manifestText.includes(f.candidate.seed.toString('hex')));
});
test('changed candidate artifacts, objective, identity and seed fail before reservation',()=>{
 const f=fixture();for(const p of [{publicText:'other public'},{privateText:'other private'},{objectiveId:'TH.TEST'},{sourceCommit:'c'.repeat(40)},{registryHash:'d'.repeat(64)},{generatorRevision:2},{issuanceId:'synthetic-2'},{seed:randomBytes(32)}])assert.throws(()=>f.issue({...f.candidate,...p}),/binding/);
 assert.equal(f.authority.checkpoint().sequence,0);
 assert.throws(()=>f.issue(f.candidate,f.envelope,f.expected,f.s.privateKey,200),/expired/);
 assert.equal(f.authority.checkpoint().sequence,0);
});
test('independently approved new issuance cannot reuse seed across registry revisions',()=>{
 const f=fixture();f.issue();const c={...f.candidate,issuanceId:'synthetic-2',registryHash:'c'.repeat(64),generatorRevision:2},p=f.expectedFor(c),e=authorize(p,f.a.privateKey);
 assert.throws(()=>f.issue(c,e,p),/reuse/);assert.equal(f.authority.checkpoint().sequence,1);
});
test('unavailable or rolled back anchor denies signing',()=>{
 const f=fixture(),empty=f.authority.snapshot();f.authority.simulateAvailability(false);assert.throws(()=>f.issue(),/unavailable/);
 f.authority.simulateAvailability(true);f.issue();f.authority.simulateRestore(empty);
 assert.throws(()=>f.issue(),/rollback/);
});
test('failure after reservation burns approval; no silent retry',()=>{
 const f=fixture();assert.throws(()=>f.issue(f.candidate,f.envelope,f.expected,f.a.privateKey),/independent keys/);
 assert.equal(f.authority.checkpoint().sequence,1);assert.throws(()=>f.issue(),/reuse/);
});
test('exact manifest and approval metadata must agree even under valid approval signature',()=>{
 const f=fixture(),p={...f.expected,sourceCommit:'d'.repeat(40)},e=authorize(p,f.a.privateKey);
 assert.throws(()=>f.issue(f.candidate,e,p),/candidate approval binding/);assert.equal(f.authority.checkpoint().sequence,0);
});
test('fresh independently approved issuance with unique seed succeeds',()=>{
 const f=fixture();f.issue();const c={...f.candidate,issuanceId:'synthetic-2',seed:randomBytes(32)},p=f.expectedFor(c),e=authorize(p,f.a.privateKey);
 const r=f.issue(c,e,p);assert.equal(r.checkpoint.sequence,2);assert.equal(verifyApproved(r.manifestText,r.signature,e,p,f.a.publicKey,f.s.publicKey,150),true);
});
