import test from 'node:test';import assert from 'node:assert/strict';
import {exactDecimal,isCanonicalDecimal} from '../content-factory/exact-decimal.mjs';
import {decimalIds,buildDecimal} from '../content-factory/p6-decimal.mjs';
import {registry} from '../content-factory/package-registry.mjs';
import {immutableRegisteredLedger} from '../content-factory/immutable-ledger.mjs';
import {validateSource} from '../content-factory/package-builder.mjs';
import {createV2,verifyV2Complete} from '../content-factory/package-v2-builder.mjs';
import {verifyV2Public} from '../content-factory/package-v2-policy.mjs';
import {generateKeyPairSync,sign} from 'node:crypto';
import {canonical,hashObject,hashText} from '../content-factory/canonical.mjs';
test('exact decimal arithmetic and canonical strings, never floating point rounding',()=>{
 for(const [a,b,s] of [[1,8,'0.125'],[10,4,'2.5'],[-1,8,'-0.125'],[0,3,'0'],[100,100,'1'],[1,3,null],[2,6,null],[1,10**13,null]]){
  assert.equal(exactDecimal(a,b),s);if(s!==null)assert.ok(isCanonicalDecimal(s));
 }
 for(const s of ['01','1.00','1.20','-0','1e-2','+1','1.',' .5','.5','1\n',1.25])assert.equal(isCanonicalDecimal(s),false,s);
 assert.throws(()=>exactDecimal(1,0));assert.throws(()=>exactDecimal(0.1,2));
});
test('two new decimal families pass trusted reconstruction and real v2 signing; semantic tamper rejected',()=>{
 const {publicKey,privateKey}=generateKeyPairSync('ed25519'),policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
 let count=0,noninteger=0;
 const signed=s=>sign(null,Buffer.from(s),privateKey).toString('base64url');
 for(const id of decimalIds){
  const s=buildDecimal(id);assert.deepEqual(s,buildDecimal(id));assert.equal(s.sha256,registry[id].sourceHash);assert.equal(immutableRegisteredLedger(id).sha256,s.sha256);
  const p=createV2(id,s,privateKey,{version:1,issuedAt:900,expiresAt:2000}),e=p.publicEnvelope;
  assert.equal(verifyV2Complete(p,policy,s),s.payload.items.length);
  const pub=verifyV2Public(e,policy).questions,priv=JSON.parse(p.privateText);
  for(const [index,i] of pub.items.entries()){assert.deepEqual(Object.keys(i).sort(),['answerMode','format','id','stem','unit']);assert.equal(priv.items[index].id,i.id);assert.ok(isCanonicalDecimal(priv.items[index].answer));noninteger+=Number(priv.items[index].answer.includes('.'));}
  const bad=structuredClone(s);bad.payload.items[0].answer+='0';bad.sha256=hashObject(bad.payload);assert.throws(()=>validateSource(id,bad));
  priv.items[0].answer='1.00';const privateText=canonical(priv),m=JSON.parse(e.manifestText);m.privateHash=hashText(privateText);const manifestText=canonical(m),signature=signed(manifestText),pm=JSON.parse(e.policyText);
  pm.innerManifestHash=hashText(manifestText);pm.innerSignatureHash=hashText(signature);const policyText=canonical(pm);
  assert.throws(()=>verifyV2Complete({privateText,publicEnvelope:{...e,manifestText,signature,policyText,policySignature:signed(policyText)}},policy,s));
  count+=pub.items.length;
 }
 assert.equal(count,165);assert.equal(noninteger,101);
});
