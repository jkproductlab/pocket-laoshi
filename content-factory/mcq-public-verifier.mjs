import {hashText} from './canonical.mjs';
import {boundedParse,boundedBytes,exactEnvelope,limits,plainText} from './bounded-input.mjs';
import {KeyObject,verify} from 'node:crypto';
export const MAX_AGE=7*24*60*60;
export function keyId(key){
 if(!(key instanceof KeyObject)||key.type!=='public'||key.asymmetricKeyType!=='ed25519')throw Error('trusted public KeyObject required');
 return hashText(key.export({type:'spki',format:'der'}).toString('hex'));
}
function verifyRaw(text,sig,key){
 keyId(key);
 boundedBytes(text,limits.manifestBytes);
 if(typeof sig!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(sig))throw Error('signature encoding');
 const bytes=Buffer.from(sig,'base64url');
 if(bytes.toString('base64url')!==sig||!verify(null,Buffer.from(text),key,bytes))throw Error('bad signature');
}
function validRevocations(list){
 if(!Array.isArray(list)||Object.getPrototypeOf(list)!==Array.prototype||list.length>1024||Reflect.ownKeys(list).length!==list.length+1)return false;
 for(let i=0;i<list.length;i++){
  const d=Object.getOwnPropertyDescriptor(list,String(i));
  if(!d||!Object.hasOwn(d,'value')||typeof d.value!=='string'||!/^[a-f0-9]{64}$/.test(d.value))return false;
 }
 return true;
}
const family='sg-p6-na2-percentage-mcq',status='experimental-not-for-release';
function validTimes(version,issuedAt,expiresAt){
 if(!Number.isSafeInteger(version)||version<1||!Number.isSafeInteger(issuedAt)||issuedAt<0||!Number.isSafeInteger(expiresAt)||expiresAt<=issuedAt||expiresAt-issuedAt>MAX_AGE)throw Error('issuance policy');
}
export function verifyMCQPublic(e,policy){
 exactEnvelope(e,['manifestText','signature','publicText']);
 exactEnvelope(policy,['trustedPublicKey','now','activeVersion','revokedKeyIds','expectedManifestHash']);
 const {trustedPublicKey:key,now,activeVersion,revokedKeyIds,expectedManifestHash}=policy;
 verifyRaw(e.manifestText,e.signature,key);
 // Pin must originate from independently approved trusted configuration, never the received envelope.
 if(typeof expectedManifestHash!=='string'||!/^[a-f0-9]{64}$/.test(expectedManifestHash)||hashText(e.manifestText)!==expectedManifestHash)throw Error('independent manifest approval mismatch');
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(activeVersion)||activeVersion<1||!validRevocations(revokedKeyIds)||revokedKeyIds.includes(keyId(key)))throw Error('trust policy');
 const m=boundedParse(e.manifestText,limits.manifestBytes);
 exactEnvelope(m,['schemaVersion','kind','family','status','count','version','issuedAt','expiresAt','keyId','publicHash','privateHash','seedCommitment']);
 validTimes(m.version,m.issuedAt,m.expiresAt);
 if(m.schemaVersion!==2||m.kind!=='cf011-mcq'||m.family!==family||m.status!==status||m.count!==40||m.version!==activeVersion||m.issuedAt>now||now>=m.expiresAt||m.keyId!==keyId(key)||typeof m.seedCommitment!=='string'||!/^[a-f0-9]{64}$/.test(m.seedCommitment)||!/^[a-f0-9]{64}$/.test(m.privateHash))throw Error('manifest policy');
 boundedBytes(e.publicText,limits.artifactBytes);
 if(hashText(e.publicText)!==m.publicHash)throw Error('public digest');
 const q=boundedParse(e.publicText,limits.artifactBytes);
 exactEnvelope(q,['schemaVersion','family','items']);
 if(q.schemaVersion!==2||q.family!==family||!Array.isArray(q.items)||q.items.length!==40)throw Error('public shape');
 const ids=new Set();
 for(const i of q.items){
  exactEnvelope(i,['id','stem','format','options']);
  if(typeof i.id!=='string'||!/^sg-p6-na2-mcq-[0-9]{3}$/.test(i.id)||ids.has(i.id)||i.format!=='single-select'||!Array.isArray(i.options)||i.options.length!==4)throw Error('item shape');
  ids.add(i.id);plainText(i.stem);
  const texts=new Set(),opts=new Set();
  for(const o of i.options){exactEnvelope(o,['id','text']);if(typeof o.id!=='string'||!/^o-[a-f0-9]{24}$/.test(o.id)||opts.has(o.id)||texts.has(o.text))throw Error('option shape');plainText(o.text);opts.add(o.id);texts.add(o.text);}
 }
 return {manifest:m,questions:q};
}
