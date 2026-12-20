// CF011 isolated experimental envelope. Numeric registry and schemas unchanged.
import {sign,createPublicKey} from 'node:crypto';
import {canonical,hashText} from './canonical.mjs';
import {boundedParse,boundedBytes,exactEnvelope,limits,plainText} from './bounded-input.mjs';
import {verifyRaw,MAX_AGE} from './package-v2-policy.mjs';
import {keyId} from './package-verifier.mjs';
import {buildPercentageMCQ,evaluateOption} from './percentage-mcq.mjs';
const family='sg-p6-na2-percentage-mcq',status='experimental-not-for-release';
function artifacts(){
 const rows=buildPercentageMCQ();
 return {publicText:canonical({schemaVersion:1,family,items:rows.map(({answer,solution,...q})=>q)}),privateText:canonical({schemaVersion:1,family,items:rows.map(({id,answer,solution})=>({id,answer,solution}))})};
}
function validTimes(version,issuedAt,expiresAt){
 if(!Number.isSafeInteger(version)||version<1||!Number.isSafeInteger(issuedAt)||issuedAt<0||!Number.isSafeInteger(expiresAt)||expiresAt<=issuedAt||expiresAt-issuedAt>MAX_AGE)throw Error('issuance policy');
}
export function createMCQPackage(key,{version,issuedAt,expiresAt}){
 validTimes(version,issuedAt,expiresAt);
 const {publicText,privateText}=artifacts();
 const manifestText=canonical({schemaVersion:1,kind:'cf011-mcq',family,status,count:40,version,issuedAt,expiresAt,keyId:keyId(createPublicKey(key)),publicHash:hashText(publicText),privateHash:hashText(privateText)});
 return {publicEnvelope:{manifestText,signature:sign(null,Buffer.from(manifestText),key).toString('base64url'),publicText},privateText};
}
export function verifyMCQPublic(e,policy){
 exactEnvelope(e,['manifestText','signature','publicText']);
 exactEnvelope(policy,['trustedPublicKey','now','activeVersion','revokedKeyIds']);
 const {trustedPublicKey:key,now,activeVersion,revokedKeyIds}=policy;
 verifyRaw(e.manifestText,e.signature,key);
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(activeVersion)||activeVersion<1||!Array.isArray(revokedKeyIds)||revokedKeyIds.length>1024||revokedKeyIds.some(x=>typeof x!=='string'||!/^[a-f0-9]{64}$/.test(x))||revokedKeyIds.includes(keyId(key)))throw Error('trust policy');
 const m=boundedParse(e.manifestText,limits.manifestBytes);
 exactEnvelope(m,['schemaVersion','kind','family','status','count','version','issuedAt','expiresAt','keyId','publicHash','privateHash']);
 validTimes(m.version,m.issuedAt,m.expiresAt);
 if(m.schemaVersion!==1||m.kind!=='cf011-mcq'||m.family!==family||m.status!==status||m.count!==40||m.version!==activeVersion||m.issuedAt>now||now>=m.expiresAt||m.keyId!==keyId(key)||!/^[a-f0-9]{64}$/.test(m.privateHash))throw Error('manifest policy');
 boundedBytes(e.publicText,limits.artifactBytes);
 if(hashText(e.publicText)!==m.publicHash)throw Error('public digest');
 const q=boundedParse(e.publicText,limits.artifactBytes);
 exactEnvelope(q,['schemaVersion','family','items']);
 if(q.schemaVersion!==1||q.family!==family||!Array.isArray(q.items)||q.items.length!==40)throw Error('public shape');
 const ids=new Set();
 for(const i of q.items){
  exactEnvelope(i,['id','stem','format','options']);
  if(typeof i.id!=='string'||!/^sg-p6-na2-mcq-[0-9]{3}$/.test(i.id)||ids.has(i.id)||i.format!=='single-select'||!Array.isArray(i.options)||i.options.length!==4)throw Error('item shape');
  ids.add(i.id);plainText(i.stem);
  const texts=new Set(),opts=new Set();
  for(const o of i.options){exactEnvelope(o,['id','text']);if(!['o1','o2','o3','o4'].includes(o.id)||opts.has(o.id)||texts.has(o.text))throw Error('option shape');plainText(o.text);opts.add(o.id);texts.add(o.text);}
 }
 return {manifest:m,questions:q};
}
export function verifyMCQComplete(p,policy){
 exactEnvelope(p,['publicEnvelope','privateText']);
 const result=verifyMCQPublic(p.publicEnvelope,policy);
 boundedBytes(p.privateText,limits.artifactBytes);
 if(hashText(p.privateText)!==result.manifest.privateHash)throw Error('private digest');
 const expected=artifacts();
 if(expected.publicText!==p.publicEnvelope.publicText||expected.privateText!==p.privateText)throw Error('trusted reconstruction mismatch');
 return result;
}
export function gradeMCQBatch(p,policy,requests){
 const result=verifyMCQComplete(p,policy);
 const rows=new Map(buildPercentageMCQ().map(r=>[r.id,r]));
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
