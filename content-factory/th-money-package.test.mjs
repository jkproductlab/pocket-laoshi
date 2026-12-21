import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {buildThMoney,thMoneyId as id} from './th-money.mjs';
import {registry} from './package-registry.mjs';
import {ledgerHashes,verifyV2Public} from './package-v2-policy.mjs';
import {createV2,verifyV2Complete} from './package-v2-builder.mjs';
import {gradeVerifiedAnswer,gradeVerifiedBatch} from './verified-grading.mjs';
import {keyId} from './package-verifier.mjs';
test('Thai money signed package and grading',()=>{
 const source=buildThMoney();
 assert.deepEqual(Object.keys(registry).sort(),Object.keys(ledgerHashes).sort());
 assert.equal(source.sha256,registry[id].sourceHash);
 assert.equal(source.sha256,ledgerHashes[id]);
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
 const pkg=createV2(id,source,privateKey,{version:1,issuedAt:900,expiresAt:2000});
 assert.equal(verifyV2Complete(pkg,policy,source),200);
 for(const i of verifyV2Public(pkg.publicEnvelope,policy).questions.items){
 assert.deepEqual(Object.keys(i).sort(),['format','id','stem','unit']);assert.equal(i.unit,'THB');
 }
 for(const [result,make] of [['correct',r=>r.answer],['incorrect',r=>String(Number(r.answer)+1)],['invalid',r=>r.answer+'.0']]){
 const requests=source.payload.items.map(r=>({itemId:r.id,input:make(r)}));
 assert.deepEqual(gradeVerifiedBatch(pkg,policy,source,requests),requests.map(r=>({itemId:r.itemId,result})));
 for(const r of requests)assert.equal(gradeVerifiedAnswer(pkg,policy,source,r.itemId,r.input),result);
 }
 assert.throws(()=>verifyV2Complete(pkg,{...policy,now:2001},source),/expired/);
 assert.throws(()=>verifyV2Complete(pkg,{...policy,revokedKeyIds:[keyId(publicKey)]},source),/revoked key/);
 assert.throws(()=>verifyV2Complete({...pkg,privateText:pkg.privateText+' '},policy,source),/private digest/);
});
