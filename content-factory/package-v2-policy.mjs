import {KeyObject,verify} from 'node:crypto';
import {canonical,hashText} from './canonical.mjs';
import {boundedBytes,boundedParse,exactEnvelope,limits,plainText} from './bounded-input.mjs';
import {verifyPublic,keyId} from './package-verifier.mjs';
import {entry,STATUS} from './package-registry.mjs';
import {mixedRegistry} from './mixed-registry.mjs';
import {portabilityRegistry} from './portability-registry.mjs';
import {conversionRegistry} from './p6-conversion-registry.mjs';
import {decimalRegistry} from './p6-decimal-registry.mjs';
import {batchRegistry} from './p6-batch-registry.mjs';
export const ledgerHashes=Object.freeze({'p6-percentage-change':'1c73fb300fa75ff46cdf0e5a919e8e0393461f36b33272a7a49e842537ba6182',...Object.fromEntries(Object.entries({...batchRegistry,...decimalRegistry,...conversionRegistry,...portabilityRegistry,...mixedRegistry}).map(([id,r])=>[id,r.sourceHash])),'proper-fraction-division-decimal':'e75fd1153d5fa9adbaf777d904979faf9be6072684b14ea1afcf41ef2239c1bb','rectangular-corner-cutout-area':'38c654b09e5fcf59e11d7aa48f9cc4b70ff437052b048402393d78a35e742ff2'});
export const MAX_AGE=7*24*60*60;
export function verifyRaw(text,sig,key){
 if(!(key instanceof KeyObject)||key.type!=='public'||key.asymmetricKeyType!=='ed25519')throw Error('trusted public KeyObject required');
 boundedBytes(text,limits.manifestBytes);
 if(typeof sig!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(sig))throw Error('signature encoding');
 const bytes=Buffer.from(sig,'base64url');
 if(bytes.toString('base64url')!==sig||!verify(null,Buffer.from(text),key,bytes))throw Error('bad signature');
}
export function verifyV2Public(envelope,policy){
 exactEnvelope(envelope,['policyText','policySignature','manifestText','signature','publicText']);
 exactEnvelope(policy,['trustedPublicKey','now','activeVersion','revokedKeyIds']);
 const {trustedPublicKey:key,now,activeVersion,revokedKeyIds}=policy;
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(activeVersion)||activeVersion<1||!Array.isArray(revokedKeyIds)||revokedKeyIds.length>1024||revokedKeyIds.some(x=>typeof x!=='string'||!/^[a-f0-9]{64}$/.test(x)))throw Error('trust policy');
 verifyRaw(envelope.policyText,envelope.policySignature,key);
 if(revokedKeyIds.includes(keyId(key)))throw Error('revoked key');
 const m=boundedParse(envelope.policyText,limits.manifestBytes);
 exactEnvelope(m,['schemaVersion','status','familyId','version','issuedAt','expiresAt','keyId','ledgerHash','innerManifestHash','innerSignatureHash']);
 const r=entry(m.familyId);
 if(m.schemaVersion!==2||m.status!==STATUS||m.version!==activeVersion||!Number.isSafeInteger(m.issuedAt)||!Number.isSafeInteger(m.expiresAt)||m.issuedAt<0||m.issuedAt>now||now>=m.expiresAt||m.expiresAt-m.issuedAt>MAX_AGE||m.keyId!==keyId(key)||m.ledgerHash!==ledgerHashes[m.familyId])throw Error('policy mismatch or expired/version');
 verifyRaw(envelope.manifestText,envelope.signature,key);
 if(hashText(envelope.manifestText)!==m.innerManifestHash||hashText(envelope.signature)!==m.innerSignatureHash)throw Error('inner binding');
 boundedParse(envelope.manifestText,limits.manifestBytes);
 boundedBytes(envelope.publicText,limits.artifactBytes);
 // V1 manifest authenticated; hash-check before parsing public data.
 const inner=boundedParse(envelope.manifestText,limits.manifestBytes);
 if(hashText(envelope.publicText)!==inner.publicHash)throw Error('public digest');
 boundedParse(envelope.publicText,limits.artifactBytes);
 const result=verifyPublic({manifestText:envelope.manifestText,signature:envelope.signature,publicText:envelope.publicText},key);
 if(result.manifest.familyId!==m.familyId||result.manifest.count!==r.count)throw Error('family binding');
 for(const i of result.questions.items){plainText(i.stem);if(i.diagram)plainText(i.diagram.alt);}
 return {policy:m,...result};
}
