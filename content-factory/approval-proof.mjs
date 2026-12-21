// Synthetic offline proof only; not wired into package issuance.
import {sign,verify,createPublicKey} from 'node:crypto';
import {canonical,hashText,exactKeys,parseCanonical} from './canonical.mjs';
const fields=['schema','status','issuanceId','sourceCommit','manifestHash','registryHash','generatorRevision','audience','issuedAt','expiresAt'];
function validate(a){
 exactKeys(a,fields);
 if(a.schema!==1||a.status!=='experimental-not-for-release'||a.audience!=='offline-synthetic')throw Error('approval scope');
 if(!/^[a-z0-9-]{1,80}$/.test(a.issuanceId)||!/^[a-f0-9]{40}$/.test(a.sourceCommit)||![a.manifestHash,a.registryHash].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))||!Number.isSafeInteger(a.generatorRevision)||a.generatorRevision<1)throw Error('approval identity');
 if(!Number.isSafeInteger(a.issuedAt)||!Number.isSafeInteger(a.expiresAt)||a.issuedAt>=a.expiresAt)throw Error('approval time');
}
function key(k,type){if(k?.type!==type||k.asymmetricKeyType!=='ed25519')throw Error('approval key type');}
function distinct(a,b){if(a.export({type:'spki',format:'der'}).equals(b.export({type:'spki',format:'der'})))throw Error('independent keys required');}
export function authorize(a,privateKey){
 validate(a);key(privateKey,'private');const text=canonical(a);
 return {text,signature:sign(null,Buffer.from(text),privateKey).toString('base64url')};
}
export function verifyApproval(envelope,expected,approvalKey,now){
 exactKeys(envelope,['text','signature']);key(approvalKey,'public');
 if(typeof envelope.text!=='string'||envelope.text.length>4096||typeof envelope.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(envelope.signature))throw Error('approval encoding');
 if(!verify(null,Buffer.from(envelope.text),approvalKey,Buffer.from(envelope.signature,'base64url')))throw Error('approval signature');
 const a=parseCanonical(envelope.text);validate(a);validate(expected);
 if(canonical(a)!==canonical(expected))throw Error('approval binding');
 if(!Number.isSafeInteger(now)||now<a.issuedAt||now>=a.expiresAt)throw Error('approval expired or premature');
 return a;
}
export function signApproved(manifestText,envelope,expected,approvalKey,signingKey,now){
 key(signingKey,'private');key(approvalKey,'public');distinct(approvalKey,createPublicKey(signingKey));
 const a=verifyApproval(envelope,expected,approvalKey,now);
 if(typeof manifestText!=='string'||hashText(manifestText)!==a.manifestHash)throw Error('manifest binding');
 return sign(null,Buffer.from(manifestText),signingKey).toString('base64url');
}
export function verifyApproved(manifestText,signature,envelope,expected,approvalKey,signingKey,now){
 key(signingKey,'public');key(approvalKey,'public');distinct(approvalKey,signingKey);
 const a=verifyApproval(envelope,expected,approvalKey,now);
 if(typeof manifestText!=='string'||hashText(manifestText)!==a.manifestHash)throw Error('manifest binding');
 if(typeof signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(signature)||!verify(null,Buffer.from(manifestText),signingKey,Buffer.from(signature,'base64url')))throw Error('manifest signature');
 return true;
}
