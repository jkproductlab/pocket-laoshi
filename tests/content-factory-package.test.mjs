import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {canonical,parseCanonical,hashObject,hashText} from '../content-factory/canonical.mjs';
import {buildCanonicalLedger} from '../content-factory/canonical-ledger.mjs';
import {createPackage,verifyComplete,validateSource,canonicalFamily} from '../content-factory/package-builder.mjs';
import {verifyPublic} from '../content-factory/package-verifier.mjs';
import {build as f} from '../content-factory/fraction-division.mjs';
import {build as g} from '../content-factory/geometry-cutout.mjs';
const keys=generateKeyPairSync('ed25519'),other=generateKeyPairSync('ed25519');
const copy=x=>JSON.parse(JSON.stringify(x));
const resign=(pkg,m)=>{const manifestText=canonical(m);return {...pkg,manifestText,signature:sign(null,Buffer.from(manifestText),keys.privateKey).toString('base64url')};};
test('canonical identities preserve types, reject ambiguous JSON and object-key duplicate domain points',()=>{
 assert.equal(canonical({b:2,a:1}),canonical({a:1,b:2}));
 assert.notEqual(canonical(['1']),canonical([1]));
 for(const x of [undefined,NaN,Infinity,1.2,-0,Number.MAX_SAFE_INTEGER+1,new Date(),[,1],Object.assign([1],{extra:2}),{x:undefined},Object.defineProperty({},'x',{get(){return 1},enumerable:true})])assert.throws(()=>canonical(x));
 for(const s of ['{"x":1,"x":1}','{"b":2,"a":1}',' {"a":1}','[1.0]'])assert.throws(()=>parseCanonical(s));
 const family={id:'test',revision:1,objective:'test',status:'experimental-not-for-release'},evaluate=p=>({item:{id:'x',parameters:p}});
 assert.throws(()=>buildCanonicalLedger({family,domain:[{a:1,b:2},{b:2,a:1}],evaluate,seed:'test'}),/duplicate domain point/);
 assert.throws(()=>buildCanonicalLedger({family,domain:[{a:1}],evaluate,seed:123}));
 assert.throws(()=>buildCanonicalLedger({family:{...family,provenance:'certified'},domain:[{a:1}],evaluate,seed:'test'}));
});
test('both registered families preserve candidates and sign segregated numeric artifacts',()=>{
 for(const build of [f,g]){
  const src=build(),id=src.payload.family.id,r=canonicalFamily(id);
  assert.deepEqual(r.payload.items,src.payload.items);
  const p=createPackage(id,src,keys.privateKey);
  assert.deepEqual(createPackage(id,src,keys.privateKey),p);
  assert.equal(verifyComplete(p,keys.publicKey,src),src.payload.items.length);
  const {questions}=verifyPublic({manifestText:p.manifestText,signature:p.signature,publicText:p.publicText},keys.publicKey);
  const priv=parseCanonical(p.privateText);
  assert.deepEqual(questions.items.map(i=>i.id),priv.items.map(i=>i.id));
  for(const i of questions.items){for(const k of ['answer','solution','hint','reason','correctIndex','alternatives','parameters','numeric','mcq'])assert.ok(!Object.hasOwn(i,k));}
  assert.throws(()=>verifyPublic(p,other.publicKey));
  const m=parseCanonical(p.manifestText);
  assert.throws(()=>verifyPublic({...p,signature:(p.signature[0]==='A'?'B':'A')+p.signature.slice(1)},keys.publicKey));
  assert.throws(()=>verifyPublic({...p,publicText:p.publicText+' '},keys.publicKey));
  assert.throws(()=>verifyComplete({...p,privateText:p.privateText+' '},keys.publicKey,src));
  assert.throws(()=>verifyPublic(resign(p,{...m,status:'approved'}),keys.publicKey));
  assert.throws(()=>verifyPublic(resign(p,{...m,objective:'certified'}),keys.publicKey));
  assert.throws(()=>verifyPublic(resign(p,{...m,extra:true}),keys.publicKey));
  const changed=copy(questions);changed.items[0].answer='leaked';
  const publicText=canonical(changed);
  assert.throws(()=>verifyPublic(resign({...p,publicText},{...m,publicHash:hashText(publicText)}),keys.publicKey));
  const duplicate=copy(questions);duplicate.items[1].id=duplicate.items[0].id;
  const dupText=canonical(duplicate);
  assert.throws(()=>verifyPublic(resign({...p,publicText:dupText},{...m,publicHash:hashText(dupText)}),keys.publicKey));
  const wrong=copy(priv);wrong.items[0].answer='999999';const privateText=canonical(wrong);
  assert.throws(()=>verifyComplete(resign({...p,privateText},{...m,privateHash:hashText(privateText)}),keys.publicKey,src));
 }
});
test('strict source rejects tampering even with recomputed legacy digest',()=>{
 for(const build of [f,g]){
  const src=build(),id=src.payload.family.id;
  const mutations=[p=>p.family.provenance='certified',p=>p.family.cognitiveDemand='certified',p=>p.family.extra=true,p=>p.extra=true,p=>p.seed='other',p=>p.items[0].extra=true,p=>p.items[0].answer='999999',p=>p.exclusions.pop(),p=>p.items.pop()];
  for(const mutate of mutations){const x=copy(src);mutate(x.payload);x.sha256=hashText(JSON.stringify(x.payload));assert.throws(()=>validateSource(id,x));}
  assert.equal(hashObject(src),hashObject(validateSource(id,src)));
 }
});
