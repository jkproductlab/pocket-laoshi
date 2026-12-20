import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {batchIds,buildBatch,batchSpec} from '../content-factory/p6-batch.mjs';
import {registry} from '../content-factory/package-registry.mjs';
import {immutableRegisteredLedger} from '../content-factory/immutable-ledger.mjs';
import {validateSource} from '../content-factory/package-builder.mjs';
import {createV2,verifyV2Complete} from '../content-factory/package-v2-builder.mjs';
import {verifyV2Public} from '../content-factory/package-v2-policy.mjs';
import {canonical,hashObject} from '../content-factory/canonical.mjs';
import {limits} from '../content-factory/bounded-input.mjs';
import {readFileSync} from 'node:fs';
test('five batch families deterministic, unique, source-pinned and anchor-mapped',()=>{
 const all=new Set();let total=0;const bank=['whole-algebra-rate','fractions-percentage-ratio','measurement-geometry','statistics'].flatMap(n=>JSON.parse(readFileSync(new URL('../sg/drafts/'+n+'.json',import.meta.url))));
 for(const id of batchIds){
  const s=buildBatch(id),p=s.payload,r=registry[id];assert.deepEqual(s,buildBatch(id));assert.equal(s.sha256,r.sourceHash);
  assert.equal(p.counts.domain,p.counts.accepted+p.counts.excluded);
  const ids=new Set(),stems=new Set();for(const i of p.items){assert.ok(!ids.has(i.id)&&!all.has(i.id)&&!stems.has(i.stem));ids.add(i.id);all.add(i.id);stems.add(i.stem);}
  const by=new Map(p.items.map(i=>[i.parameters.join('-'),i]));
  for(const aid of batchSpec(id).anchors){
   const a=bank.find(x=>x.id===aid),c=a.calculation;const k=({addProduct:()=>[c.x,c.y,c.z],percent:()=>[c.n,c.p],ratioMissing:()=>[c.a,c.b,c.known],water:()=>[c.l,c.w,c.h],mean:()=>c.values}[c.op])().join('-');
   assert.equal(by.get(k).answer,String(a.answer),aid);assert.equal(a.objectiveRef,r.objective);
  }
  assert.equal(immutableRegisteredLedger(id).sha256,s.sha256);
  const altered=JSON.parse(canonical(s));altered.payload.items[0].answer='999999';altered.sha256=hashObject(altered.payload);assert.throws(()=>validateSource(id,altered));
  total+=p.items.length;
 }
 assert.equal(total,1332);assert.equal(all.size,total);
});
test('new numeric families use shared bounded v2 pipeline with ephemeral keys',()=>{
 const {publicKey,privateKey}=generateKeyPairSync('ed25519'),policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
 for(const id of batchIds){
  const s=buildBatch(id),p=createV2(id,s,privateKey,{version:1,issuedAt:900,expiresAt:2000}),e=p.publicEnvelope;
  assert.equal(verifyV2Complete(p,policy,s),s.payload.items.length);
  for(const x of [e.policyText,e.manifestText])assert.ok(Buffer.byteLength(x)<limits.manifestBytes);
  for(const x of [e.publicText,p.privateText])assert.ok(Buffer.byteLength(x)<limits.artifactBytes);
  const pub=verifyV2Public(e,policy).questions;
  for(const i of pub.items)assert.deepEqual(Object.keys(i).sort(),['answerMode','format','id','stem','unit']);
  assert.throws(()=>verifyV2Public({...e,publicText:e.publicText+' '},policy));
  assert.throws(()=>verifyV2Complete({...p,privateText:p.privateText+' '},policy,s));
 }
});
