// Offline test-only builder. No live ingress, storage or keys.
import {createPublicKey,sign} from 'node:crypto';
import {canonical,hashText} from './canonical.mjs';
import {boundedBytes,boundedParse,exactEnvelope,limits} from './bounded-input.mjs';
import {createPackage,verifyComplete} from './package-builder.mjs';
import {keyId} from './package-verifier.mjs';
import {STATUS} from './package-registry.mjs';
import {immutableRegisteredLedger} from './immutable-ledger.mjs';
import {verifyV2Public,MAX_AGE} from './package-v2-policy.mjs';
export function createV2(id,source,privateKey,{version,issuedAt,expiresAt}){
 if(!Number.isSafeInteger(version)||version<1||!Number.isSafeInteger(issuedAt)||issuedAt<0||!Number.isSafeInteger(expiresAt)||expiresAt<=issuedAt||expiresAt-issuedAt>MAX_AGE)throw Error('issuance policy');
 const p=createPackage(id,source,privateKey),ledger=immutableRegisteredLedger(id);
 const m={schemaVersion:2,status:STATUS,familyId:id,version,issuedAt,expiresAt,keyId:keyId(createPublicKey(privateKey)),ledgerHash:ledger.sha256,innerManifestHash:hashText(p.manifestText),innerSignatureHash:hashText(p.signature)};
 const policyText=canonical(m),policySignature=sign(null,Buffer.from(policyText),privateKey).toString('base64url');
 const {privateText,...publicPart}=p;
 return {publicEnvelope:{...publicPart,policyText,policySignature},privateText};
}
export function verifyV2Complete(p,policy,source){
 exactEnvelope(p,['publicEnvelope','privateText']);
 const result=verifyV2Public(p.publicEnvelope,policy);
 boundedBytes(p.privateText,limits.artifactBytes);
 if(hashText(p.privateText)!==result.manifest.privateHash)throw Error('private digest');
 boundedParse(p.privateText,limits.artifactBytes);
 const {manifestText,signature,publicText}=p.publicEnvelope;
 const count=verifyComplete({manifestText,signature,publicText,privateText:p.privateText},policy.trustedPublicKey,source);
 const ledger=immutableRegisteredLedger(result.policy.familyId);
 if(result.policy.ledgerHash!==ledger.sha256)throw Error('ledger binding');
 return count;
}
