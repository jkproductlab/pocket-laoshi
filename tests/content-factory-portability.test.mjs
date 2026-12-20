import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {evaluateExactAnswer} from '../content-factory/exact-answer.mjs';
import {gradeVerifiedAnswer} from '../content-factory/verified-grading.mjs';
import {buildPortability,portabilityIds} from '../content-factory/portability.mjs';
import {registry} from '../content-factory/package-registry.mjs';
import {immutableRegisteredLedger} from '../content-factory/immutable-ledger.mjs';
import {createV2,verifyV2Complete} from '../content-factory/package-v2-builder.mjs';
import {verifyV2Public} from '../content-factory/package-v2-policy.mjs';
import {canonical,hashText} from '../content-factory/canonical.mjs';
import {readFileSync} from 'node:fs';
const {publicKey,privateKey}=generateKeyPairSync('ed25519'),policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]},window={version:1,issuedAt:900,expiresAt:2000};
const sig=s=>sign(null,Buffer.from(s),privateKey).toString('base64url');
function resign(e,mutate){
 const d=JSON.parse(e.publicText);mutate(d);const publicText=canonical(d),m=JSON.parse(e.manifestText);m.publicHash=hashText(publicText);const manifestText=canonical(m),signature=sig(manifestText),pm=JSON.parse(e.policyText);
 pm.innerManifestHash=hashText(manifestText);pm.innerSignatureHash=hashText(signature);const policyText=canonical(pm);return {...e,publicText,manifestText,signature,policyText,policySignature:sig(policyText)};
}
test('integer-only format disallows equivalent decimal and fraction while true numeric differences are incorrect',()=>{
 for(const x of ['2.0','2/1','02','2 cm','.2','2\n','+2'])assert.equal(evaluateExactAnswer('2',x,'integer-only'),'invalid');
 assert.equal(evaluateExactAnswer('2',' 2 ','integer-only'),'correct');assert.equal(evaluateExactAnswer('2','3','integer-only'),'incorrect');assert.equal(evaluateExactAnswer('0','-0','integer-only'),'correct');
 assert.throws(()=>evaluateExactAnswer('2.5','2','integer-only'));
});
test('signed item policy modes resist re-signed tampering and trusted wrapper has no caller override',()=>{
 for(const id of portabilityIds){
  const s=buildPortability(id),p=createV2(id,s,privateKey,window),e=p.publicEnvelope,mode=registry[id].answerMode;
  assert.equal(immutableRegisteredLedger(id).sha256,s.sha256);assert.equal(verifyV2Complete(p,policy,s),s.payload.items.length);
  const pub=verifyV2Public(e,policy).questions;assert.equal(pub.schemaVersion,3);assert.equal(JSON.parse(e.manifestText).schemaVersion,3);
  for(const i of pub.items){assert.deepEqual(Object.keys(i).sort(),['format','id','stem','unit']);assert.equal(JSON.parse(e.manifestText).defaultAnswerMode,mode);}
  const first=s.payload.items[0];
  assert.equal(gradeVerifiedAnswer(p,policy,s,first.id,first.answer),'correct');
  assert.equal(gradeVerifiedAnswer(p,policy,s,first.id,'999999'),'incorrect');
  const alt=mode==='integer-only'?first.answer+'.0':first.answer+'0';
  assert.equal(gradeVerifiedAnswer(p,policy,s,first.id,alt),mode==='integer-only'?'invalid':'correct');
  if(mode==='decimal-or-fraction'){const [w,r,m]=first.parameters;assert.equal(gradeVerifiedAnswer(p,policy,s,first.id,(1000*w+r+m)+'/1000'),'correct');}
  else assert.equal(gradeVerifiedAnswer(p,policy,s,first.id,first.answer+'/1'),'invalid');
  for(const mutate of [d=>d.items[0].answerMode=mode==='integer-only'?'decimal-or-fraction':'integer-only',d=>d.items[0].answerMode=mode,d=>d.items[0].answerMode='unknown',d=>d.items[0].answerMode=null,d=>d.items[0].answer='999',d=>d.schemaVersion=1]){
   const changed=resign(e,mutate);assert.throws(()=>verifyV2Public(changed,policy));assert.throws(()=>gradeVerifiedAnswer({...p,publicEnvelope:changed},policy,s,first.id,first.answer));
  }
  assert.throws(()=>gradeVerifiedAnswer(p,policy,s,'missing',first.answer));
  assert.throws(()=>gradeVerifiedAnswer({...p,privateText:p.privateText+' '},policy,s,first.id,first.answer));
  assert.throws(()=>gradeVerifiedAnswer(p,{...policy,now:2000},s,first.id,first.answer));
 }
});
test('TH P3 numeric draft anchor portability with explicit original IDs, no bank edits',()=>{
 const s=buildPortability('th-p3-multiply-subtract'),bank=JSON.parse(readFileSync(new URL('../th/drafts/numbers-operations.json',import.meta.url)));
 const items=new Map(s.payload.items.map(i=>[i.parameters.join(':'),i]));
 for(let n=61;n<=70;n++){const q=bank.find(i=>i.id==='th-p3-num-'+String(n).padStart(3,'0'));assert.equal(q.grade,3);assert.equal(q.edition,'th');assert.equal(q.calculation.op,'multiplySubtract');assert.equal(items.get(q.calculation.operands.join(':')).answer,q.answer);}
 assert.equal(s.payload.items.length,200);
});
