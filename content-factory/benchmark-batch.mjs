// Local synthetic benchmark (not production latency), identical input and outcomes.
import {performance} from 'node:perf_hooks';
import {generateKeyPairSync} from 'node:crypto';
import {buildMixed,mixedId} from './mixed-division.mjs';
import {build as geometry} from './geometry-cutout.mjs';
import {createV2} from './package-v2-builder.mjs';
import {gradeVerifiedAnswer,gradeVerifiedBatch} from './verified-grading.mjs';
import assert from 'node:assert/strict';
const {privateKey,publicKey}=generateKeyPairSync('ed25519'),policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]},window={version:1,issuedAt:900,expiresAt:2000};
const median=values=>values.slice().sort((a,b)=>a-b)[1];
for(const source of [buildMixed(),geometry()]){
 const id=source.payload.family.id,pkg=createV2(id,source,privateKey,window),all=source.payload.items;
 const selection=id===mixedId?[...all.slice(0,5),...all.slice(40,45)]:all.slice(0,10);
 const requests=selection.map(i=>({itemId:i.id,input:i.answer}));
 const single=()=>requests.map(r=>({itemId:r.itemId,result:gradeVerifiedAnswer(pkg,policy,source,r.itemId,r.input)}));
 const batch=()=>gradeVerifiedBatch(pkg,policy,source,requests);
 assert.deepEqual(single(),batch());const s=[],b=[];
 for(let i=0;i<3;i++){let t=performance.now();const a=single();s.push(performance.now()-t);t=performance.now();const c=batch();b.push(performance.now()-t);assert.deepEqual(a,c);}
 console.log(JSON.stringify({id,items:requests.length,rounds:3,node:process.version,singleMs:s.map(x=>+x.toFixed(2)),batchMs:b.map(x=>+x.toFixed(2)),medianSingleMs:+median(s).toFixed(2),medianBatchMs:+median(b).toFixed(2),ratio:+(median(s)/median(b)).toFixed(2)}));
}
