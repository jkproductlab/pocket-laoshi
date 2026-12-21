import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {hashText} from './canonical.mjs';
import {authorize,signApproved,verifyApproved} from './approval-proof.mjs';
test('independent approval binds exact manifest and scope',()=>{
 const a=generateKeyPairSync('ed25519'),s=generateKeyPairSync('ed25519'),other=generateKeyPairSync('ed25519');
 const manifest='synthetic manifest',expected={schema:1,status:'experimental-not-for-release',issuanceId:'fixture-1',sourceCommit:'a'.repeat(40),manifestHash:hashText(manifest),registryHash:'b'.repeat(64),generatorRevision:1,audience:'offline-synthetic',issuedAt:100,expiresAt:200};
 const e=authorize(expected,a.privateKey);
 const sig=signApproved(manifest,e,expected,a.publicKey,s.privateKey,150);
 const check=(m=manifest,g=sig,v=e,p=expected,k=a.publicKey,q=s.publicKey,n=150)=>verifyApproved(m,g,v,p,k,q,n);
 assert.equal(check(),true);
 assert.throws(()=>check(manifest+'x'),/manifest binding/);
 assert.throws(()=>check(manifest,sig,{...e,text:e.text+' '}),/approval signature/);
 assert.throws(()=>check(manifest,sig,e,expected,other.publicKey),/approval signature/);
 assert.throws(()=>check(manifest,sig,e,expected,a.publicKey,other.publicKey),/manifest signature/);
 assert.throws(()=>check(manifest,sig,e,expected,a.publicKey,a.publicKey),/independent keys/);
 assert.throws(()=>check(manifest,sig,e,expected,a.publicKey,s.publicKey,200),/expired/);
 assert.throws(()=>check(manifest,sig,e,expected,a.publicKey,s.publicKey,99),/premature/);
 for(const patch of [{issuanceId:'fixture-2'},{registryHash:'c'.repeat(64)},{generatorRevision:2},{sourceCommit:'d'.repeat(40)}])assert.throws(()=>check(manifest,sig,e,{...expected,...patch}),/approval binding/);
 const changed='changed manifest',forged=sign(null,Buffer.from(changed),s.privateKey).toString('base64url');
 assert.throws(()=>check(changed,forged),/manifest binding/);
 assert.throws(()=>signApproved(manifest,e,expected,a.publicKey,a.privateKey,150),/independent keys/);
 // Stateless proof deliberately permits identical replay; reservation layer must prevent reissuance.
 assert.equal(check(),true);
});
