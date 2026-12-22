// CF014.3 synthetic proof, NOT a runtime trust service or production issuer.
// Caller MUST obtain anchor, policy root, approved expected claims and time independently.
// The proof cannot detect a simultaneously rolled-back anchor/clock or a compromised root.
import {createHash,createPublicKey,sign,verify} from 'node:crypto';
import {canonical,parseCanonical,hashText,exactKeys} from './canonical.mjs';
import {verifyApproval,verifyApproved} from './approval-proof.mjs';
import {issueSynthetic} from './approved-issuance-proof.mjs';
const scope='offline-synthetic', status='experimental-not-for-release';
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^[a-z0-9-]{1,80}$/.test(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const positive=x=>integer(x)&&x>0;
const tupleFields=['schema','sourceCommit','registryHash','generatorRevision','audience','status','approvalKeyId','signingKeyId'];
export const MAX_POLICY_AGE=300, MAX_ANCHOR_AGE=60; // synthetic seconds only
function key(k,type){if(k?.type!==type||k.asymmetricKeyType!=='ed25519')throw Error('policy key type');}
export function keyId(k){key(k,'public');return createHash('sha256').update(k.export({type:'spki',format:'der'})).digest('hex');}
function tuple(t){
 exactKeys(t,tupleFields);
 if(t.schema!==1||typeof t.sourceCommit!=='string'||!/^[a-f0-9]{40}$/.test(t.sourceCommit)||!digest(t.registryHash)||!positive(t.generatorRevision)||t.audience!==scope||t.status!==status||!digest(t.approvalKeyId)||!digest(t.signingKeyId)||t.approvalKeyId===t.signingKeyId)throw Error('invalid compatibility tuple');
}
function list(v,check,max=64){
 if(!Array.isArray(v)||v.length>max)throw Error('invalid policy list');
 const seen=new Set();for(const x of v){check(x);const c=canonical(x);if(seen.has(c))throw Error('duplicate policy entry');seen.add(c);}
}
function validate(p){
 exactKeys(p,['schema','status','audience','sequence','issuedAt','expiresAt','allowed','revokedKeyIds','revokedIssuanceIds']);
 if(p.schema!==1||p.status!==status||p.audience!==scope||!positive(p.sequence)||!integer(p.issuedAt)||!integer(p.expiresAt)||p.expiresAt<=p.issuedAt||p.expiresAt-p.issuedAt>MAX_POLICY_AGE)throw Error('policy scope or lifetime');
 list(p.allowed,tuple);list(p.revokedKeyIds,x=>{if(!digest(x))throw Error('invalid revoked key');});list(p.revokedIssuanceIds,x=>{if(!id(x))throw Error('invalid revoked issuance');});
}
export function signPolicy(p,rootPrivate){
 key(rootPrivate,'private');validate(p);const rootId=keyId(createPublicKey(rootPrivate));
 if(p.allowed.some(t=>t.approvalKeyId===rootId||t.signingKeyId===rootId))throw Error('independent policy root required');
 const text=canonical(p);if(Buffer.byteLength(text)>32768)throw Error('policy size');
 return Object.freeze({text,signature:sign(null,Buffer.from(text),rootPrivate).toString('base64url')});
}
// anchor is an independently authenticated latest checkpoint fixture, never derived
// from the supplied package/policy by the verifier. Missing or stale means deny.
export function verifyPolicy(envelope,anchor,rootPublic,now){
 key(rootPublic,'public');if(!anchor)throw Error('policy anchor unavailable');
 exactKeys(anchor,['sequence','policyHash','observedAt']);
 if(!positive(anchor.sequence)||!digest(anchor.policyHash)||!integer(anchor.observedAt)||!integer(now)||now<anchor.observedAt||now-anchor.observedAt>MAX_ANCHOR_AGE)throw Error('policy anchor stale or invalid');
 exactKeys(envelope,['text','signature']);
 if(typeof envelope.text!=='string'||Buffer.byteLength(envelope.text)>32768||typeof envelope.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(envelope.signature))throw Error('policy encoding');
 const sig=Buffer.from(envelope.signature,'base64url');
 if(sig.toString('base64url')!==envelope.signature||!verify(null,Buffer.from(envelope.text),rootPublic,sig))throw Error('policy signature');
 const p=parseCanonical(envelope.text);validate(p);
 if(p.sequence!==anchor.sequence||hashText(envelope.text)!==anchor.policyHash)throw Error('policy checkpoint mismatch');
 if(now<p.issuedAt||now>=p.expiresAt||anchor.observedAt<p.issuedAt)throw Error('policy expired or premature');
 const rootId=keyId(rootPublic);
 if(p.revokedKeyIds.includes(rootId)||p.allowed.some(t=>t.approvalKeyId===rootId||t.signingKeyId===rootId))throw Error('policy root revoked or not independent');
 return p;
}
function gate(policyEnvelope,anchor,rootPublic,approvalEnvelope,expected,approvalKey,signingPublic,now){
 const p=verifyPolicy(policyEnvelope,anchor,rootPublic,now);
 const a=verifyApproval(approvalEnvelope,expected,approvalKey,now);
 const approvalKeyId=keyId(approvalKey),signingKeyId=keyId(signingPublic);
 if(p.revokedKeyIds.includes(approvalKeyId)||p.revokedKeyIds.includes(signingKeyId)||p.revokedIssuanceIds.includes(a.issuanceId))throw Error('policy revoked identity');
 const t={schema:a.schema,sourceCommit:a.sourceCommit,registryHash:a.registryHash,generatorRevision:a.generatorRevision,audience:a.audience,status:a.status,approvalKeyId,signingKeyId};
 tuple(t);if(!p.allowed.some(x=>canonical(x)===canonical(t)))throw Error('policy incompatible identity');
 return a;
}
export function issueWithPolicy(candidate,approvalEnvelope,expected,approvalKey,signingPrivate,authority,policyEnvelope,anchor,rootPublic,now){
 key(signingPrivate,'private');
 gate(policyEnvelope,anchor,rootPublic,approvalEnvelope,expected,approvalKey,createPublicKey(signingPrivate),now);
 return issueSynthetic(candidate,approvalEnvelope,expected,approvalKey,signingPrivate,authority,now);
}
export function verifyWithPolicy(artifact,approvalEnvelope,expected,approvalKey,signingPublic,policyEnvelope,anchor,rootPublic,now){
 const a=gate(policyEnvelope,anchor,rootPublic,approvalEnvelope,expected,approvalKey,signingPublic,now);
 const m=parseCanonical(artifact.manifestText);
 exactKeys(m,['schema','status','issuanceId','sourceCommit','registryHash','generatorRevision','audience','objectiveId','publicHash','privateHash','seedCommitment']);
 for(const field of ['schema','status','issuanceId','sourceCommit','registryHash','generatorRevision','audience'])if(m[field]!==a[field])throw Error('manifest approval metadata mismatch');
 if(typeof m.objectiveId!=='string'||!/^[A-Za-z0-9._-]{1,100}$/.test(m.objectiveId)||![m.publicHash,m.privateHash,m.seedCommitment].every(digest))throw Error('manifest identity');
 return verifyApproved(artifact.manifestText,artifact.signature,approvalEnvelope,expected,approvalKey,signingPublic,now);
}
