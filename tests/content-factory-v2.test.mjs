import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {canonical,hashText,parseCanonical} from '../content-factory/canonical.mjs';
import {boundedParse,limits} from '../content-factory/bounded-input.mjs';
import {immutableRegisteredLedger} from '../content-factory/immutable-ledger.mjs';
import {canonicalFamily} from '../content-factory/package-builder.mjs';
import {createV2,verifyV2Complete} from '../content-factory/package-v2-builder.mjs';
import {verifyV2Public} from '../content-factory/package-v2-policy.mjs';
import {keyId} from '../content-factory/package-verifier.mjs';
import {build as f} from '../content-factory/fraction-division.mjs';
import {build as g} from '../content-factory/geometry-cutout.mjs';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
const window={version:1,issuedAt:900,expiresAt:2000};
const sig=s=>sign(null,Buffer.from(s),privateKey).toString('base64url');
function resignInner(e,change){
 const data=parseCanonical(e.publicText);change(data);
 const publicText=canonical(data),m={...parseCanonical(e.manifestText),publicHash:hashText(publicText)};
 const manifestText=canonical(m),signature=sig(manifestText);
 const policyText=canonical({...parseCanonical(e.policyText),innerManifestHash:hashText(manifestText),innerSignatureHash:hashText(signature)});
 return {...e,publicText,manifestText,signature,policyText,policySignature:sig(policyText)};
}
test('bounded public parsing and canonical JS test vectors',()=>{
 assert.equal(canonical({'2':2,'10':10,'a':1}),'{"10":10,"2":2,"a":1}');
 assert.equal(canonical({'\ue000':2,'😀':1}),'{"😀":1,"":2}');
 assert.notEqual(canonical('é'),canonical('e\u0301'));
 assert.equal(canonical('\ud800'),'"\\ud800"');
 assert.deepEqual(boundedParse('{"a":[1,2]}',8192),{a:[1,2]});
 for(const x of ['['.repeat(25)+'0'+']'.repeat(25),'{"a":1,"a":1}',JSON.stringify('x'.repeat(4097)),' '.repeat(8193)])assert.throws(()=>boundedParse(x,8192));
 assert.throws(()=>boundedParse('['+'0,'.repeat(100001)+'0]',limits.artifactBytes));
});
test('immutable registered ledger rejects tampering and detaches input',()=>{
 for(const build of [f,g]){
  const id=build().payload.family.id,original=canonicalFamily(id),mutable=JSON.parse(JSON.stringify(original)),ledger=immutableRegisteredLedger(id,mutable);
  mutable.payload.items[0].answer='99999';
  assert.equal(ledger.payload.items[0].answer,original.payload.items[0].answer);
  assert.throws(()=>{ledger.payload.items[0].answer='999';},TypeError);
  assert.throws(()=>immutableRegisteredLedger(id,mutable));
 }
});
test('bounded signed v2 verifies both packages with externally supplied policy, rejects invalid trust, expiry, version and envelopes',()=>{
 for(const build of [f,g]){
  const source=build(),p=createV2(source.payload.family.id,source,privateKey,window),e=p.publicEnvelope;
  assert.equal(verifyV2Complete(p,policy,source),source.payload.items.length);
  for(const q of [{...policy,now:899},{...policy,now:2000},{...policy,activeVersion:2},{...policy,revokedKeyIds:[keyId(publicKey)]},{...policy,trustedPublicKey:privateKey},{...policy,trustedPublicKey:publicKey.export({type:'spki',format:'pem'})},{...policy,unknown:1}])assert.throws(()=>verifyV2Public(e,q));
  assert.throws(()=>verifyV2Public({...e,privateText:p.privateText},policy));
  assert.throws(()=>verifyV2Public({...e,policyText:'x'.repeat(8193)},policy));
  const deep='['.repeat(25)+'0'+']'.repeat(25);
  assert.throws(()=>verifyV2Public({...e,policyText:deep},policy),/bad signature/);
  assert.throws(()=>verifyV2Public({...e,policyText:deep,policySignature:sig(deep)},policy),/depth limit/);
  assert.throws(()=>verifyV2Public({...e,manifestText:'x'.repeat(8193)},policy));
  assert.throws(()=>verifyV2Public({...e,publicText:'x'.repeat(limits.artifactBytes+1)},policy));
  assert.throws(()=>verifyV2Complete({...p,privateText:'x'.repeat(limits.artifactBytes+1)},policy,source));
  for(const change of [d=>d.items[0].stem='<script>x</script>',d=>d.items[0].stem='x'.repeat(1025),d=>d.items[0].stem=' ',d=>d.items[0].answer='99']){
   assert.throws(()=>verifyV2Public(resignInner(e,change),policy));
  }
  const semantic=resignInner(e,d=>d.items[0].stem='Incorrect but signed plain text.');
  assert.ok(verifyV2Public(semantic,policy)); // structural verification is NOT semantic assurance
  assert.throws(()=>verifyV2Complete({...p,publicEnvelope:semantic},policy,source));
  const changed=canonical({...parseCanonical(e.policyText),ledgerHash:'0'.repeat(64)});
  assert.throws(()=>verifyV2Public({...e,policyText:changed,policySignature:sig(changed)},policy));
 }
});
