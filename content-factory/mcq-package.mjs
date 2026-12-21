import {verifyMCQPublic,MAX_AGE,keyId} from './mcq-public-verifier.mjs';
export {verifyMCQPublic} from './mcq-public-verifier.mjs';
// CF011 isolated experimental envelope. Numeric registry and schemas unchanged.
import {sign,createPublicKey,createHmac,KeyObject} from 'node:crypto';
import {canonical,hashText} from './canonical.mjs';
import {boundedBytes,exactEnvelope,limits} from './bounded-input.mjs';
import {reserveMCQSeed} from './mcq-seed-ledger.mjs';
import {buildPercentageMCQ,evaluateOption} from './percentage-mcq.mjs';
const family='sg-p6-na2-percentage-mcq',status='experimental-not-for-release';
function seedCommitment(seed){return createHmac('sha256',seed).update('cf011-seeded-v2-commitment').digest('hex');}
function artifacts(seed){
 const rows=buildPercentageMCQ(seed);
 return {publicText:canonical({schemaVersion:2,family,items:rows.map(({answer,solution,...q})=>q)}),privateText:canonical({schemaVersion:2,family,items:rows.map(({id,answer,solution})=>({id,answer,solution}))})};
}
function validTimes(version,issuedAt,expiresAt){
 if(!Number.isSafeInteger(version)||version<1||!Number.isSafeInteger(issuedAt)||issuedAt<0||!Number.isSafeInteger(expiresAt)||expiresAt<=issuedAt||expiresAt-issuedAt>MAX_AGE)throw Error('issuance policy');
}
export function createMCQPackage(key,{version,issuedAt,expiresAt},seed,ledgerDirectory){
 if(!(key instanceof KeyObject)||key.type!=='private'||key.asymmetricKeyType!=='ed25519')throw Error('trusted private Ed25519 KeyObject required');
 validTimes(version,issuedAt,expiresAt);
 if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('private generation seed required');
 reserveMCQSeed(ledgerDirectory,seed);
 const {publicText,privateText}=artifacts(seed);
 const manifestText=canonical({schemaVersion:2,kind:'cf011-mcq',family,status,count:40,seedCommitment:seedCommitment(seed),version,issuedAt,expiresAt,keyId:keyId(createPublicKey(key)),publicHash:hashText(publicText),privateHash:hashText(privateText)});
 return {publicEnvelope:{manifestText,signature:sign(null,Buffer.from(manifestText),key).toString('base64url'),publicText},privateText};
}
export function verifyMCQComplete(p,policy,seed){
 if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('private generation seed required');
 exactEnvelope(p,['publicEnvelope','privateText']);
 const result=verifyMCQPublic(p.publicEnvelope,policy);
 if(result.manifest.seedCommitment!==seedCommitment(seed))throw Error('seed commitment mismatch');
 boundedBytes(p.privateText,limits.artifactBytes);
 if(hashText(p.privateText)!==result.manifest.privateHash)throw Error('private digest');
 const expected=artifacts(seed);
 if(expected.publicText!==p.publicEnvelope.publicText||expected.privateText!==p.privateText)throw Error('trusted reconstruction mismatch');
 return result;
}
export function gradeMCQBatch(p,policy,requests,seed){
 const result=verifyMCQComplete(p,policy,seed);
 const rows=new Map(buildPercentageMCQ(seed).map(r=>[r.id,r]));
 if(!Array.isArray(requests)||Object.getPrototypeOf(requests)!==Array.prototype||requests.length<1||requests.length>1000||Reflect.ownKeys(requests).length!==requests.length+1)throw Error('batch shape');
 const seen=new Set(),out=[];
 for(let n=0;n<requests.length;n++){
  const d=Object.getOwnPropertyDescriptor(requests,String(n));
  if(!d||!Object.hasOwn(d,'value'))throw Error('batch entry');
  const r=d.value;exactEnvelope(r,['itemId','input']);
  if(typeof r.itemId!=='string'||!rows.has(r.itemId)||seen.has(r.itemId))throw Error('batch item');
  seen.add(r.itemId);const row=rows.get(r.itemId);
  out.push({itemId:r.itemId,outcome:evaluateOption(row.options,row.answer,r.input)});
 }
 return out;
}

// Single-item grading uses exactly the same verified path as batch grading.
export function gradeMCQSingle(p,policy,request,seed){
 return gradeMCQBatch(p,policy,[request],seed)[0];
}
