// Offline trusted experiment only; no persistent cache, no caller-selected mode.
import {verifyV2Complete} from './package-v2-builder.mjs';
import {exactEnvelope,boundedParse,limits} from './bounded-input.mjs';
import {evaluateExactAnswer} from './exact-answer.mjs';
import {resolvedMode} from './answer-mode.mjs';
const MAX_BATCH=1000;
function verifiedRows(pkg,policy,source){
 exactEnvelope(pkg,['publicEnvelope','privateText']);
 exactEnvelope(pkg.publicEnvelope,['policyText','policySignature','manifestText','signature','publicText']);
 const p={publicEnvelope:{...pkg.publicEnvelope},privateText:pkg.privateText};
 verifyV2Complete(p,policy,source);
 const manifest=boundedParse(p.publicEnvelope.manifestText,limits.manifestBytes);
 const pub=boundedParse(p.publicEnvelope.publicText,limits.artifactBytes),priv=boundedParse(p.privateText,limits.artifactBytes);
 const rows=new Map();
 for(const [index,i] of pub.items.entries()){
  const j=priv.items[index];if(j?.id!==i.id)throw Error('unaligned item');
  rows.set(i.id,{answer:j.answer,mode:resolvedMode(manifest,i)});
 }return rows;
}
function checkedId(id){if(typeof id!=='string'||id.length>256||!id)throw Error('item identity');return id;}
export function gradeVerifiedAnswer(pkg,policy,source,itemId,input){
 checkedId(itemId);const row=verifiedRows(pkg,policy,source).get(itemId);
 if(!row)throw Error('unregistered item');
 return evaluateExactAnswer(row.answer,input,row.mode);
}
// One complete verification per batch, synchronous snapshot of input records,
// one response per known item, no partial results or long-lived verified state.
export function gradeVerifiedBatch(pkg,policy,source,requests){
 if(!Array.isArray(requests)||Object.getPrototypeOf(requests)!==Array.prototype||requests.length<1||requests.length>MAX_BATCH||Reflect.ownKeys(requests).length!==requests.length+1)throw Error('batch shape');
 const seen=new Set(),items=[];
 for(let index=0;index<requests.length;index++){
  const d=Object.getOwnPropertyDescriptor(requests,String(index));
  if(!d||!d.enumerable||!Object.hasOwn(d,'value'))throw Error('batch record');
  exactEnvelope(d.value,['itemId','input']);
  const itemId=checkedId(d.value.itemId);
  if(seen.has(itemId))throw Error('duplicate requested item');seen.add(itemId);
  const input=typeof d.value.input==='string'&&d.value.input.length<=64?d.value.input:null;
  items.push({itemId,input});
 }
 const rows=verifiedRows(pkg,policy,source);
 if(items.some(i=>!rows.has(i.itemId)))throw Error('unregistered item');
 return items.map(i=>{const row=rows.get(i.itemId);return {itemId:i.itemId,result:evaluateExactAnswer(row.answer,i.input,row.mode)};});
}
