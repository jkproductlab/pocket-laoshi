import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {buildPercentageChangeLedger,percentageChangeId as id} from './percentage-change-ledger.mjs';
import {entry} from './package-registry.mjs';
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
 assert.throws(()=>verifyV2Complete({...pkg,privateText:pkg.privateText+' '},policy,source));
 assert.throws(()=>verifyV2Complete(pkg,{...policy,now:2001},source));
});
