// CF014.2 synthetic composition only; NEVER a runtime issuer or durable trust anchor.
import {createHash} from 'node:crypto';
import {canonical,hashText,hashObject,exactKeys} from './canonical.mjs';
import {verifyApproval,signApproved} from './approval-proof.mjs';
const digest = x => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const fields=['schema','status','issuanceId','sourceCommit','registryHash','generatorRevision','audience','objectiveId','publicHash','privateHash','seedCommitment'];
export function syntheticManifest(candidate){
 exactKeys(candidate,['issuanceId','sourceCommit','registryHash','generatorRevision','objectiveId','publicText','privateText','seed']);
 if(typeof candidate.issuanceId!=='string'||!/^[a-z0-9-]{1,80}$/.test(candidate.issuanceId)||typeof candidate.sourceCommit!=='string'||!/^[a-f0-9]{40}$/.test(candidate.sourceCommit)||!digest(candidate.registryHash)||!Number.isSafeInteger(candidate.generatorRevision)||candidate.generatorRevision<1||typeof candidate.objectiveId!=='string'||!/^[A-Za-z0-9._-]{1,100}$/.test(candidate.objectiveId))throw Error('candidate identity');
 if(typeof candidate.publicText!=='string'||typeof candidate.privateText!=='string'||!Buffer.isBuffer(candidate.seed)||candidate.seed.length!==32)throw Error('candidate artifacts or seed');
 const {issuanceId,sourceCommit,registryHash,generatorRevision,objectiveId,publicText,privateText,seed}=candidate;
 const manifest={schema:1,status:'experimental-not-for-release',issuanceId,sourceCommit,registryHash,generatorRevision,audience:'offline-synthetic',objectiveId,publicHash:hashText(publicText),privateHash:hashText(privateText),seedCommitment:createHash('sha256').update(seed).digest('hex')};
 exactKeys(manifest,fields);return canonical(manifest);
}
// Caller must supply expected approval from an independent channel, and ONE shared
// synthetic authority, never a fresh authority per call. Reserve before signing;
// failure after reserve burns the reservation. No automatic fallback/retry.
export function issueSynthetic(candidate,envelope,expected,approvalKey,signingKey,authority,now){
 const manifestText=syntheticManifest(candidate);
 const m=JSON.parse(manifestText);
 const a=verifyApproval(envelope,expected,approvalKey,now);
 for(const field of ['schema','status','issuanceId','sourceCommit','registryHash','generatorRevision','audience'])if(m[field]!==a[field])throw Error('candidate approval binding');
 if(hashText(manifestText)!==a.manifestHash)throw Error('manifest binding');
 const checkpoint=authority.reserve({issuanceId:m.issuanceId,seedCommitment:m.seedCommitment,approvalHash:hashObject(a)});
 const signature=signApproved(manifestText,envelope,expected,approvalKey,signingKey,now);
 return Object.freeze({manifestText,signature,checkpoint});
}
