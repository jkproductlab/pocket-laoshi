import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {buildPercentageChangeLedger,percentageChangeId as id} from './percentage-change-ledger.mjs';
import {ledgerHashes} from './package-v2-policy.mjs';
import {keyId} from './package-verifier.mjs';
import {gradeVerifiedAnswer,gradeVerifiedBatch} from './verified-grading.mjs';
import {entry,registry} from './package-registry.mjs';
import {createV2,verifyV2Complete} from './package-v2-builder.mjs';
test('canonical source pin and signed package round trip',()=>{
 const source=buildPercentageChangeLedger();
 assert.equal(source.sha256,entry(id).sourceHash);
 assert.equal(source.payload.items.length,200);
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
 const pkg=createV2(id,source,privateKey,{version:1,issuedAt:900,expiresAt:2000});
 assert.equal(verifyV2Complete(pkg,policy,source),200);
 const pub=JSON.parse(pkg.publicEnvelope.publicText);
 assert.equal(pub.items.length,200);
 for(const item of pub.items){
 assert.deepEqual(Object.keys(item).sort(),['format','id','stem','unit']);
 }
 assert.throws(()=>verifyV2Complete({...pkg,privateText:pkg.privateText+' '},policy,source),/private digest/);
 assert.throws(()=>verifyV2Complete(pkg,{...policy,now:2001},source),/expired/);
 assert.throws(()=>verifyV2Complete(pkg,{...policy,revokedKeyIds:[keyId(publicKey)]},source),/revoked key/);
});

test('registry pin coverage and verified grading parity',()=>{
 assert.deepEqual(Object.keys(ledgerHashes).sort(),Object.keys(registry).sort());
 const source=buildPercentageChangeLedger();
 assert.equal(ledgerHashes[id],source.sha256);
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
 const pkg=createV2(id,source,privateKey,{version:1,issuedAt:900,expiresAt:2000});
 for(const [result,make] of [['correct',r=>r.answer],['incorrect',r=>String(Number(r.answer)+1)],['invalid',r=>r.answer+'.0']]){
 const requests=source.payload.items.map(r=>({itemId:r.id,input:make(r)}));
 assert.deepEqual(gradeVerifiedBatch(pkg,policy,source,requests),requests.map(r=>({itemId:r.itemId,result})));
 for(const r of requests)assert.equal(gradeVerifiedAnswer(pkg,policy,source,r.itemId,r.input),result);
 }
});
