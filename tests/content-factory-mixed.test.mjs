import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {buildMixed,mixedId} from '../content-factory/mixed-division.mjs';
import {registry} from '../content-factory/package-registry.mjs';
import {resolvedMode} from '../content-factory/answer-mode.mjs';
import {createV2,verifyV2Complete} from '../content-factory/package-v2-builder.mjs';
import {verifyV2Public} from '../content-factory/package-v2-policy.mjs';
import {gradeVerifiedAnswer,gradeVerifiedBatch} from '../content-factory/verified-grading.mjs';
import {canonical,hashText} from '../content-factory/canonical.mjs';
const {publicKey,privateKey}=generateKeyPairSync('ed25519'),policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]},window={version:1,issuedAt:900,expiresAt:2000};
const src=buildMixed(),p=createV2(mixedId,src,privateKey,window),e=p.publicEnvelope;
const sig=s=>sign(null,Buffer.from(s),privateKey).toString('base64url');
function resign(mutate){
 const data=JSON.parse(e.publicText),m=JSON.parse(e.manifestText);mutate(data,m);
 const publicText=canonical(data);m.publicHash=hashText(publicText);const manifestText=canonical(m),signature=sig(manifestText),pm=JSON.parse(e.policyText);
 pm.innerManifestHash=hashText(manifestText);pm.innerSignatureHash=hashText(signature);const policyText=canonical(pm);return {...e,publicText,manifestText,signature,policyText,policySignature:sig(policyText)};
}
test('mixed signed default and exact overrides, no redundant fields',()=>{
 assert.equal(verifyV2Complete(p,policy,src),80);const {questions,manifest}=verifyV2Public(e,policy);
 assert.equal(manifest.schemaVersion,3);assert.equal(questions.schemaVersion,3);assert.equal(manifest.defaultAnswerMode,'decimal-or-fraction');
 let overrides=0,defaults=0;for(const [index,i] of questions.items.entries()){
  const integer=src.payload.items[index].parameters[0]===0;
  assert.equal(resolvedMode(manifest,i),integer?'integer-only':'decimal-or-fraction');
  if(integer){assert.equal(i.answerMode,'integer-only');overrides++;}
  else{assert.ok(!Object.hasOwn(i,'answerMode'));defaults++;}
 }
 assert.equal(overrides,40);assert.equal(defaults,40);assert.equal(Object.keys(registry[mixedId].modeOverrides).length,40);
 for(const mutate of [(d,m)=>m.defaultAnswerMode='integer-only',(d,m)=>delete m.defaultAnswerMode,(d,m)=>m.defaultAnswerMode='bad',(d,m)=>m.schemaVersion=2,d=>d.items[0].answerMode='decimal-only',d=>delete d.items[0].answerMode,d=>d.items[40].answerMode='decimal-or-fraction',d=>d.items[40].answerMode='integer-only',d=>{delete d.items[0].answerMode;d.items[0].id=registry[mixedId].idPrefix+'unknown';},d=>d.schemaVersion=2]){
  const changed=resign(mutate);assert.throws(()=>verifyV2Public(changed,policy));assert.throws(()=>gradeVerifiedBatch({...p,publicEnvelope:changed},policy,src,[{itemId:src.payload.items[0].id,input:'3'}]));
 }
});
test('batch grade equals single results, follows signed overrides and emits only categorical results',()=>{
 const requests=src.payload.items.map((i,index)=>({itemId:i.id,input:index%4===0?i.answer:index%4===1?'999999':index%4===2?(i.parameters[0]===0?i.answer+'/1':i.parameters[1]+'/'+i.parameters[2]):'1e2'}));
 const results=gradeVerifiedBatch(p,policy,src,requests);
 assert.deepEqual(results,requests.map(i=>({itemId:i.itemId,result:gradeVerifiedAnswer(p,policy,src,i.itemId,i.input)})));
 for(const [k,r] of results.entries())assert.equal(r.result,k%4===0?'correct':k%4===1?'incorrect':k%4===2?(k<40?'invalid':'correct'):'invalid');
});
test('batch fails closed for malformed request shapes, duplicate IDs, invalid packages and trust',()=>{
 const id=src.payload.items[0].id,valid={itemId:id,input:'3'};
 let touched=false;const getter={itemId:id,get input(){touched=true;return '3';}};
 for(const r of [[],null,{},new Array(2),Array(1001).fill(valid),[valid,valid],[valid,{itemId:'unknown',input:'1'}],[{...valid,mode:'decimal-or-fraction'}],[getter],Object.assign([valid],{extra:true})])assert.throws(()=>gradeVerifiedBatch(p,policy,src,r));
 assert.equal(touched,false);
 for(const pkg of [e,{...p,privateText:p.privateText+' '},{...p,publicEnvelope:{...e,signature:'x'}}])assert.throws(()=>gradeVerifiedBatch(pkg,policy,src,[valid]));
 assert.throws(()=>gradeVerifiedBatch(p,{...policy,now:2000},src,[valid]));
 assert.throws(()=>gradeVerifiedBatch(p,policy,{...src,sha256:'bad'},[valid]));
 assert.deepEqual(gradeVerifiedBatch(p,policy,src,[{itemId:id,input:'9'.repeat(65)}]),[{itemId:id,result:'invalid'}]);
});
