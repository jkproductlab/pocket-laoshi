import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {evaluateExactAnswer} from '../content-factory/exact-answer.mjs';
import {exactDecimal} from '../content-factory/exact-decimal.mjs';
import {conversionIds,buildConversion} from '../content-factory/p6-conversion.mjs';
import {registry} from '../content-factory/package-registry.mjs';
import {immutableRegisteredLedger} from '../content-factory/immutable-ledger.mjs';
import {createV2,verifyV2Complete} from '../content-factory/package-v2-builder.mjs';
import {verifyV2Public} from '../content-factory/package-v2-policy.mjs';
import {canonical,hashText,hashObject} from '../content-factory/canonical.mjs';
import {canonicalFamily,validateSource} from '../content-factory/package-builder.mjs';
test('exact answer policies distinguish correct, incorrect, malformed and unsupported formats',()=>{
 const cases=[
 ['2.5','2.50','correct'],['2.5',' 2.500 ','correct'],['2.5','2.6','incorrect'],
 ['0.125','0.1250','correct'],['0.5','1/2','invalid'],['0.5','1/2','correct','decimal-or-fraction'],
 ['0.5','2/4','correct','decimal-or-fraction'],['0.5','2/3','incorrect','decimal-or-fraction'],
 ['0','-0.000','correct'],['-0.5','-1/2','correct','decimal-or-fraction'],
 ['0.000244140625','1/4096','correct','decimal-or-fraction'],
 ['999999999999999999','999999999999999998','incorrect'],
 ['0.000000000001','0.000000000002','incorrect']
 ];
 for(const [key,answer,result,mode] of cases)assert.equal(evaluateExactAnswer(key,answer,mode),result,answer);
 for(const x of ['1/0','1/-2','1/02','01/2','1 /2','+1','1e0','1.',' .5','0.5 cm','2,5','０.５','1\n','1\t','1\u200b','1+0','1/2/3','1'.repeat(65),'1234567890123456789','0.0000000000001',null,0.5,{},['0.5']])assert.equal(evaluateExactAnswer('0.5',x,'decimal-or-fraction'),'invalid');
 for(const bad of ['1.00','-0','1e2','9999999999999999999','0.0000000000001',1])assert.throws(()=>evaluateExactAnswer(bad,'1'));
 assert.throws(()=>evaluateExactAnswer('1','1','unknown'));
});
test('bounded rational equivalence property across signs, denominators and equivalent fractions',()=>{
 let checked=0;for(let n=-100;n<=100;n++)for(let d=1;d<=64;d++){
  const key=exactDecimal(n,d);if(key===null)continue;
  assert.equal(evaluateExactAnswer(key,n+'/'+d,'decimal-or-fraction'),'correct');
  assert.equal(evaluateExactAnswer(key,(n*3)+'/'+(d*3),'decimal-or-fraction'),'correct');
  assert.equal(evaluateExactAnswer(key,(n+1)+'/'+d,'decimal-or-fraction'),'incorrect');checked+=3;
 }assert.ok(checked>10000);
});
test('two conversion families use exact 3dp answers and signed private grading fixtures',()=>{
 const {publicKey,privateKey}=generateKeyPairSync('ed25519'),policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
 let count=0,dp3=0;
 for(const id of conversionIds){
  const s=buildConversion(id);assert.deepEqual(s,buildConversion(id));assert.equal(s.sha256,registry[id].sourceHash);assert.equal(immutableRegisteredLedger(id).sha256,s.sha256);
  const p=createV2(id,s,privateKey,{version:1,issuedAt:900,expiresAt:2000}),e=p.publicEnvelope;assert.equal(verifyV2Complete(p,policy,s),50);
  const pub=verifyV2Public(e,policy).questions,priv=JSON.parse(p.privateText);
  assert.equal(new Set(priv.items.map(i=>i.answer)).size,50);
  for(const [index,i] of pub.items.entries()){
   assert.deepEqual(Object.keys(i).sort(),['answerMode','format','id','stem','unit']);const j=priv.items[index];assert.equal(j.id,i.id);
   const [w,r]=s.payload.items[index].parameters;assert.equal(evaluateExactAnswer(j.answer,(w*1000+r)+'/1000','decimal-or-fraction'),'correct');
   assert.equal(evaluateExactAnswer(j.answer,j.answer+'0'),'correct');assert.equal(evaluateExactAnswer(j.answer,j.answer+' '+i.unit),'invalid');
   dp3+=Number(j.answer.split('.')[1].length===3);count++;
  }
  const bad=structuredClone(s);bad.payload.items[0].answer='999';bad.sha256=hashObject(bad.payload);assert.throws(()=>validateSource(id,bad));
  // Re-sign a semantically wrong but structurally valid private answer; complete verifier rejects.
  priv.items[0].answer='999';const privateText=canonical(priv),m=JSON.parse(e.manifestText);m.privateHash=hashText(privateText);const manifestText=canonical(m),signature=sign(null,Buffer.from(manifestText),privateKey).toString('base64url'),pm=JSON.parse(e.policyText);
  pm.innerManifestHash=hashText(manifestText);pm.innerSignatureHash=hashText(signature);const policyText=canonical(pm);
  assert.throws(()=>verifyV2Complete({privateText,publicEnvelope:{...e,manifestText,signature,policyText,policySignature:sign(null,Buffer.from(policyText),privateKey).toString('base64url')}},policy,s));
 }assert.equal(count,100);assert.equal(dp3,75);
});

test('all fourteen registered family canonical answer keys fit the evaluator bounds',()=>{
 let used=0;for(const id of Object.keys(registry)){
  const l=canonicalFamily(id);
  for(const i of l.payload.items){assert.equal(evaluateExactAnswer(i.answer,i.answer),'correct',i.id);used++;}
 }assert.equal(used,3095);
});
