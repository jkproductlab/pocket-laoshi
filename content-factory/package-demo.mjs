// Ephemeral test keys only, no files/publication, no learner bundle.
import {generateKeyPairSync} from 'node:crypto';
import {build as f} from './fraction-division.mjs';
import {build as g} from './geometry-cutout.mjs';
import {createPackage,verifyComplete,canonicalFamily} from './package-builder.mjs';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
for(const build of [f,g]){
 const source=build(),id=source.payload.family.id;
 const p=createPackage(id,source,privateKey);
 console.log(JSON.stringify({family:id,verified:verifyComplete(p,publicKey,source),ledger:canonicalFamily(id).payload.counts,publicBytes:Buffer.byteLength(p.publicText),privateBytes:Buffer.byteLength(p.privateText)}));
}
