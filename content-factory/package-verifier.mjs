// Offline public-side verification logic, with no answer generators imported.
import {verify,createPublicKey} from 'node:crypto';
import {canonical,hashText,hashObject,parseCanonical,exactKeys} from './canonical.mjs';
import {STATUS,entry,registry} from './package-registry.mjs';
export const registryHash=hashObject(registry);
export function keyId(key){
 const pub=key.type==='public'?key:createPublicKey(key);
 if(pub.asymmetricKeyType!=='ed25519')throw Error('wrong key type');
 return hashText(pub.export({type:'spki',format:'der'}).toString('hex'));
}
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export function verifyPublic({manifestText,signature,publicText},trustedPublicKey){
 const m=parseCanonical(manifestText);exactKeys(m,['schemaVersion','status','encoding','algorithm','keyId','registryHash','familyId','revision','objective','seed','sourceHash','count','publicHash','privateHash']);
 const r=entry(m.familyId);
 if(m.schemaVersion!==2||m.status!==STATUS||m.encoding!=='cf-canonical-json-v1'||m.algorithm!=='Ed25519'||m.keyId!==keyId(trustedPublicKey)||m.registryHash!==registryHash||m.revision!==r.revision||m.objective!==r.objective||m.seed!==r.seed||m.sourceHash!==r.sourceHash||m.count!==r.count||!hex(m.publicHash)||!hex(m.privateHash))throw Error('manifest contract');
 if(typeof signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(signature))throw Error('signature encoding');
 const sig=Buffer.from(signature,'base64url');
 if(sig.toString('base64url')!==signature||!verify(null,Buffer.from(manifestText),trustedPublicKey,sig))throw Error('bad signature');
 if(hashText(publicText)!==m.publicHash)throw Error('public digest mismatch');
 const p=parseCanonical(publicText);exactKeys(p,['schemaVersion','status','familyId','items']);
 if(p.schemaVersion!==2||p.status!==STATUS||p.familyId!==m.familyId||!Array.isArray(p.items)||p.items.length!==m.count)throw Error('public contract');
 const ids=new Set();
 for(const i of p.items){
  exactKeys(i,r.kind==='geometry'?['id','stem','format','unit','answerMode','diagram']:['id','stem','format','unit','answerMode']);
  if(typeof i.id!=='string'||!i.id.startsWith(r.idPrefix)||ids.has(i.id)||typeof i.stem!=='string'||!i.stem||i.format!=='numeric'||i.unit!==r.unit||i.answerMode!==r.answerMode||!['integer-only','decimal-only','decimal-or-fraction'].includes(i.answerMode))throw Error('public item');ids.add(i.id);
  if(r.kind==='geometry'){
   const d=i.diagram;exactKeys(d,['kind','width','height','cutWidth','cutHeight','unit','origin','vertices','alt']);
   const {width:w,height:h,cutWidth:x,cutHeight:y}=d;
   if(![w,h,x,y].every(n=>Number.isSafeInteger(n)&&n>0)||x>=w||y>=h||d.kind!=='lShape'||d.origin!=='top-left'||d.unit!=='cm'||typeof d.alt!=='string'||canonical(d.vertices)!==canonical([[0,0],[w-x,0],[w-x,y],[w,y],[w,h],[0,h]]))throw Error('diagram contract');
  }
 }
 return {manifest:m,questions:p};
}
