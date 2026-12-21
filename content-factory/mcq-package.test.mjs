import test from 'node:test';
import {auditNumericMCQ} from './mcq-answer-bias.mjs';
import {mkdtempSync,rmSync,chmodSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generateMCQSeed} from './percentage-mcq.mjs';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {buildPercentageMCQ} from './percentage-mcq.mjs';
import {createMCQPackage,verifyMCQComplete as verifyComplete,gradeMCQBatch as gradeBatch,gradeMCQSingle} from './mcq-package.mjs';
import {verifyMCQPublic} from './mcq-public-verifier.mjs';
import {canonical,hashText} from './canonical.mjs';
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
let policy={trustedPublicKey:publicKey,now:100,activeVersion:1,revokedKeyIds:[]};
const seed=Buffer.alloc(32,17); // synthetic test fixture only
const verifyMCQComplete=(p,policy)=>verifyComplete(p,policy,seed);
const gradeMCQBatch=(p,policy,requests)=>gradeBatch(p,policy,requests,seed);
const issuance={version:1,issuedAt:90,expiresAt:200};
const make=()=>{const dir=mkdtempSync(join(tmpdir(),'cf011-test-'));try{const p=createMCQPackage(privateKey,issuance,seed,dir);policy={...policy,expectedManifestHash:hashText(p.publicEnvelope.manifestText)};return p;}finally{rmSync(dir,{recursive:true,force:true});}};
const rows=buildPercentageMCQ(seed);
test('independent arithmetic and balanced positions',()=>{
 const counts=[0,0,0,0],ranks=[0,0,0,0];assert.equal(rows.length,40);
 for(const r of rows){const [,p,part]=r.stem.match(/^(\d+)% of a number is (\d+)/);const idx=r.options.findIndex(o=>o.id===r.answer);assert.equal(Number(r.options[idx].text)*Number(p),Number(part)*100);assert.equal(new Set(r.options.map(o=>o.text)).size,4);counts[idx]++;ranks[r.options.filter(o=>Number(o.text)<Number(r.options[idx].text)).length]++;}
 assert.deepEqual(counts,[10,10,10,10]);assert.deepEqual(ranks,[10,10,10,10]);assert.ok(rows.some((r,i)=>r.options[i%4].id!==r.answer));
});
test('public and complete verification, no explicit answer fields',()=>{
 const p=make();const q=verifyMCQPublic(p.publicEnvelope,policy).questions;
 assert.equal(q.items.length,40);for(const i of q.items)assert.deepEqual(Object.keys(i).sort(),['format','id','options','stem']);
 verifyMCQComplete(p,policy);
});
test('all options and invalid inputs',()=>{
 const p=make();
 for(const idx of [0,1,2,3,-1,-2,-3]){
 const inputs=rows.map(r=>idx>=0?r.options[idx].id:idx===-1?'unknown':idx===-2?null:{});
 const results=gradeMCQBatch(p,policy,rows.map((r,i)=>({itemId:r.id,input:inputs[i]})));
 assert.deepEqual(results.map(r=>r.outcome),rows.map((r,i)=>idx<0?'invalid':r.answer===inputs[i]?'correct':'incorrect'));
 }
});
test('version, expiry, wrong key, revocation',()=>{
 const p=make();for(const change of [{activeVersion:2},{now:200},{now:89},{trustedPublicKey:generateKeyPairSync('ed25519').publicKey},{revokedKeyIds:[JSON.parse(p.publicEnvelope.manifestText).keyId]}])assert.throws(()=>verifyMCQComplete(p,{...policy,...change}));
});
test('tamper and re-sign',()=>{
 for(const target of ['publicText','privateText']){
 const p=make(),e=p.publicEnvelope,m=JSON.parse(e.manifestText);
 const q=JSON.parse(target==='publicText'?e.publicText:p.privateText);
 if(target==='publicText'){q.items[0].options.reverse();e.publicText=canonical(q);m.publicHash=hashText(e.publicText);}
 else{q.items[0].answer=rows[0].options.find(o=>o.id!==rows[0].answer).id;p.privateText=canonical(q);m.privateHash=hashText(p.privateText);}
 assert.throws(()=>verifyMCQComplete(p,policy));
 e.manifestText=canonical(m);e.signature=sign(null,Buffer.from(e.manifestText),privateKey).toString('base64url');
 assert.throws(()=>verifyMCQComplete(p,policy));
 }
});
test('malformed batches fail closed',()=>{
 const p=make(),r={itemId:rows[0].id,input:'o1'};
 for(const b of [[],[r,r],[{...r,itemId:'unknown'}],[{...r,extra:true}],Array(1),[{itemId:r.itemId,get input(){throw Error('getter invoked');}}]])assert.throws(()=>gradeMCQBatch(p,policy,b));
});

test('mandatory private seed and deterministic reconstruction',()=>{
 const p=make(),other=Buffer.alloc(32,18);
 assert.deepEqual(make(),p);
 assert.notDeepEqual(buildPercentageMCQ(seed),buildPercentageMCQ(other));
 assert.throws(()=>verifyComplete(p,policy,other));
 assert.throws(()=>verifyComplete(p,policy));
 assert.throws(()=>createMCQPackage(privateKey,{version:1,issuedAt:90,expiresAt:200}));
 assert.throws(()=>createMCQPackage(privateKey,{version:1,issuedAt:90,expiresAt:200},Buffer.alloc(31)));
 assert.ok(!JSON.stringify(p.publicEnvelope).includes(seed.toString('hex')));
});
test('single batch parity across all options and invalid inputs',()=>{
 const p=make();
 for(const row of rows)for(const input of [...row.options.map(o=>o.id),null,'unknown',{}]){
 const r={itemId:row.id,input};
 assert.deepEqual(gradeMCQSingle(p,policy,r,seed),gradeMCQBatch(p,policy,[r])[0]);
 }
});
test('strict public trust policy',()=>{
 const p=make();
 const accessor=[];Object.defineProperty(accessor,'0',{get(){throw Error('accessor invoked');}});
 for(const change of [{trustedPublicKey:privateKey},{trustedPublicKey:generateKeyPairSync('ec',{namedCurve:'prime256v1'}).publicKey},{revokedKeyIds:Array(1)},{revokedKeyIds:accessor},{revokedKeyIds:['bad']}])assert.throws(()=>verifyMCQPublic(p.publicEnvelope,{...policy,...change}));
});
test('seed diversity preserves balance and valid arithmetic',()=>{
 for(let n=0;n<64;n++){
 const rs=buildPercentageMCQ(Buffer.alloc(32,n)),positions=[0,0,0,0],ranks=[0,0,0,0];
 assert.equal(rs.length,40);
 for(const r of rs){const [,p,part]=r.stem.match(/^(\d+)% of a number is (\d+)/);const i=r.options.findIndex(o=>o.id===r.answer),v=Number(r.options[i].text);assert.equal(v*Number(p),Number(part)*100);assert.equal(new Set(r.options.map(o=>o.text)).size,4);positions[i]++;ranks[r.options.filter(o=>Number(o.text)<v).length]++;}
 assert.deepEqual(positions,[10,10,10,10]);assert.deepEqual(ranks,[10,10,10,10]);
 }
});

test('persistent reservation rejects reuse and schema v1 fails closed',()=>{
 const dir=mkdtempSync(join(tmpdir(),'cf011-ledger-'));
 try{const fresh=generateMCQSeed();assert.equal(fresh.length,32);const p=createMCQPackage(privateKey,issuance,fresh,dir);assert.throws(()=>createMCQPackage(privateKey,issuance,fresh,dir));assert.throws(()=>buildPercentageMCQ());const m=JSON.parse(p.publicEnvelope.manifestText);assert.equal(m.schemaVersion,2);assert.match(m.seedCommitment,/^[a-f0-9]{64}$/);const approved={...policy,expectedManifestHash:hashText(p.publicEnvelope.manifestText)};verifyComplete(p,approved,fresh);m.schemaVersion=1;const manifestText=canonical(m);assert.throws(()=>verifyMCQPublic({...p.publicEnvelope,manifestText,signature:sign(null,Buffer.from(manifestText),privateKey).toString('base64url')},{...approved,expectedManifestHash:hashText(manifestText)}));}finally{rmSync(dir,{recursive:true,force:true});}
});

test('independent manifest pin rejects authorized re-signing',()=>{
 const p=make(),approved={...policy},e=p.publicEnvelope,m=JSON.parse(e.manifestText);m.privateHash='a'.repeat(64);const manifestText=canonical(m);const changed={...e,manifestText,signature:sign(null,Buffer.from(manifestText),privateKey).toString('base64url')};assert.throws(()=>verifyMCQPublic(changed,approved),/approval mismatch/);assert.throws(()=>verifyMCQPublic(e,{...approved,expectedManifestHash:'b'.repeat(64)}));
});
test('ledger rejects insecure mode and symlink',()=>{
 const dir=mkdtempSync(join(tmpdir(),'cf011-mode-')),link=dir+'-link';try{chmodSync(dir,0o777);assert.throws(()=>createMCQPackage(privateKey,issuance,seed,dir),/untrusted ledger/);chmodSync(dir,0o700);symlinkSync(dir,link);assert.throws(()=>createMCQPackage(privateKey,issuance,seed,link),/untrusted ledger/);}finally{rmSync(link,{force:true});rmSync(dir,{recursive:true,force:true});}
});
test('bias detector catches synthetic shortcut and reports seeded sample',()=>{
 const synthetic=Array.from({length:40},(_,i)=>({answer:'a',options:[{id:'a',text:'400'},{id:'b',text:'101'},{id:'c',text:'202'},{id:'d',text:'303'}]}));assert.equal(auditNumericMCQ(synthetic).rules.find(r=>r.rule==='divisible:400').accuracy,1);const report=auditNumericMCQ(Array.from({length:64},(_,n)=>buildPercentageMCQ(Buffer.alloc(32,n))).flat());assert.equal(report.count,2560);assert.deepEqual(report.positions,[640,640,640,640]);assert.deepEqual(report.ranks,[640,640,640,640]);console.log('R6 bias top rules',JSON.stringify(report.rules.slice(0,10)));
});

import {assessMCQQuality} from './mcq-quality-gate.mjs';
const devSeeds=Array.from({length:64},(_,n)=>Buffer.alloc(32,n));
const testHoldout=Array.from({length:64},(_,n)=>Buffer.alloc(32,n+64)); // synthetic smoke test, not independent QA holdout
const arithmeticOracle=r=>{const m=r.stem.match(/^(\d+)% of a number is (\d+)\. What is the number\?$/);return m?Number(m[2])*100/Number(m[1]):NaN;};
test('quality gate rejects missing, overlapping and invalid evidence',()=>{
 const base={development:devSeeds,holdout:testHoldout,build:buildPercentageMCQ,oracle:arithmeticOracle};
 for(const change of [{development:[]},{holdout:devSeeds},{oracle:()=>-1},{build:()=>[]}])assert.equal(assessMCQQuality({...base,...change}).status,'fail');
});
test('expanded bias rules detect mean and complement shortcuts',()=>{
 const rows=[{answer:'b',options:[{id:'a',text:'1'},{id:'b',text:'4'},{id:'c',text:'6'},{id:'d',text:'7'}]}];
 const report=auditNumericMCQ(rows);
 assert.equal(report.rules.find(r=>r.rule==='closest-to-mean').accuracy,1);
 assert.ok(report.rules.some(r=>r.rule==='not:digits:1'));
});
test('quality gate reports synthetic smoke sample without asserting acceptance',()=>{
 const report=assessMCQQuality({development:devSeeds,holdout:testHoldout,build:buildPercentageMCQ,oracle:arithmeticOracle});
 assert.equal(report.development?.count,2560);assert.equal(report.holdout?.count,2560);
 assert.ok(['target','warning','fail'].includes(report.status));
 console.log('R7 smoke gate',JSON.stringify(report));
});
