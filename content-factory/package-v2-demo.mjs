// Ephemeral signing and synthetic clock; no artifacts or keys written.
import {generateKeyPairSync} from 'node:crypto';
import {build as f} from './fraction-division.mjs';
import {build as g} from './geometry-cutout.mjs';
import {createV2,verifyV2Complete} from './package-v2-builder.mjs';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
for(const build of [f,g]){
 const source=build(),family=source.payload.family.id;
 const p=createV2(family,source,privateKey,{version:1,issuedAt:900,expiresAt:2000});
 console.log(JSON.stringify({family,verified:verifyV2Complete(p,policy,source),status:'experimental-not-for-release'}));
}
