// Trusted build-side module. Never distribute to learners.
import {sign,createPublicKey} from 'node:crypto';
import {build as fractionBuild,evaluate as fractionEvaluate} from './fraction-division.mjs';
import {build as geometryBuild,domain as geometryDomain,evaluate as geometryEvaluate} from './geometry-cutout.mjs';
import {buildBatch} from './p6-batch.mjs';
import {buildCanonicalLedger} from './canonical-ledger.mjs';
import {canonical,hashText,parseCanonical} from './canonical.mjs';
import {STATUS,entry} from './package-registry.mjs';
import {registryHash,keyId,verifyPublic} from './package-verifier.mjs';
function source(id){
 const r=entry(id);const s=r.seed==='cf005'?buildBatch(id):r.unit==='decimal'?fractionBuild(r.seed):geometryBuild(r.seed);
 if(s.sha256!==r.sourceHash||s.payload.items.length!==r.count)throw Error('registered source mismatch');
 return s;
}
// Strict source validation by exact canonical equality to pinned trusted reconstruction,
// rejecting unknown fields, changed provenance, seed, counts, etc. Not a new math oracle.
export function validateSource(id,input){
 const expected=source(id);if(canonical(input)!==canonical(expected))throw Error('source differs from trusted registered build');return expected;
}
export function canonicalFamily(id){
 const r=entry(id);if(r.seed==='cf005')return source(id);
 const family={id,revision:r.revision,objective:r.objective,status:STATUS};
 let domain,evaluate;
 if(r.unit==='decimal'){
  const gcd=(a,b)=>b?gcd(b,a%b):a,fs=[];
  for(let d=2;d<=10;d++)for(let n=1;n<d;n++)if(gcd(n,d)===1)fs.push([n,d]);
  domain=fs.flatMap(a=>fs.map(b=>[...a,...b]));evaluate=fractionEvaluate;
 }else{domain=geometryDomain();evaluate=geometryEvaluate;}
 const result=buildCanonicalLedger({family,domain,evaluate,seed:r.seed});
 if(canonical(result.payload.items)!==canonical(source(id).payload.items))throw Error('adapter changed items');
 return result;
}
function artifacts(id,input){
 const r=entry(id),s=validateSource(id,input).payload;
 const pub={schemaVersion:1,status:STATUS,familyId:id,items:s.items.map(i=>({id:i.id,stem:i.stem,format:'numeric',unit:r.unit,...(r.unit==='cm²'?{diagram:i.diagram}:{})}))};
 const priv={schemaVersion:1,status:STATUS,familyId:id,items:s.items.map(i=>({id:i.id,answer:i.answer,hint:i.hint,solution:i.solution}))};
 return {publicText:canonical(pub),privateText:canonical(priv)};
}
export function createPackage(id,input,privateKey){
 if(privateKey.type!=='private'||privateKey.asymmetricKeyType!=='ed25519')throw Error('expected Ed25519 signing key');
 const r=entry(id),parts=artifacts(id,input);
 const manifest={schemaVersion:1,status:STATUS,encoding:'cf-canonical-json-v1',algorithm:'Ed25519',keyId:keyId(createPublicKey(privateKey)),registryHash,familyId:id,revision:r.revision,objective:r.objective,seed:r.seed,sourceHash:r.sourceHash,count:r.count,publicHash:hashText(parts.publicText),privateHash:hashText(parts.privateText)};
 const manifestText=canonical(manifest);
 return {...parts,manifestText,signature:sign(null,Buffer.from(manifestText),privateKey).toString('base64url')};
}
export function verifyComplete(pkg,trustedPublicKey,input){
 const {manifest:m}=verifyPublic(pkg,trustedPublicKey);
 if(hashText(pkg.privateText)!==m.privateHash)throw Error('private digest mismatch');
 parseCanonical(pkg.privateText);const expected=artifacts(m.familyId,input);
 if(pkg.publicText!==expected.publicText||pkg.privateText!==expected.privateText)throw Error('package differs from trusted source');
 return m.count;
}
