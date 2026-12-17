// Local, subject-independent revision scheduler. Intervals are an initial heuristic, not verified mastery.
export const DAY=86400000;
export const INTERVALS=Object.freeze([1,3,7,14,30,60]);
const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER-60*DAY;
const eligible=q=>typeof q.id==='string'&&q.id.length>0&&typeof q.version==='string'&&q.version.length>0;
const same=(r,q)=>r&&r.version===q.version&&time(r.last)&&Number.isSafeInteger(r.due)&&r.due>=r.last&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<INTERVALS.length&&typeof r.correct==='boolean'&&r.due===r.last+(r.correct?INTERVALS[r.stage]:1)*DAY&&(!r.correct?r.stage===0:true);
export function revisionKey(packId){if(typeof packId!=='string'||!/^[a-z0-9][a-z0-9.-]*$/.test(packId))throw Error('Invalid pack ID');return 'pocket-laoshi-adaptive-v1-'+packId+'-revision'}
export function loadRevision(raw,items,now=Date.now()){
 if(!time(now))throw Error('Invalid clock');
 const out=Object.create(null);try{const parsed=JSON.parse(raw);if(parsed?.schema!==1||!parsed.records||typeof parsed.records!=='object'||Array.isArray(parsed.records))return out;for(const q of items){if(!eligible(q)||!Object.hasOwn(parsed.records,q.id))continue;const r=parsed.records[q.id];if(same(r,q)&&r.last<=now)out[q.id]={version:r.version,last:r.last,due:r.due,stage:r.stage,correct:r.correct}}}catch{}return out;
}
export function serializeRevision(records){return JSON.stringify({schema:1,records})}
export function recordRevision(records,q,correct,now=Date.now()){
 if(!eligible(q)||typeof correct!=='boolean'||!time(now))throw Error('Invalid review');
 const old=Object.hasOwn(records,q.id)?records[q.id]:null,prior=same(old,q)?old:null;
 if(prior&&now<prior.last)return records; // Clock regression: do not overwrite newer evidence.
 // Repeated correct answers before due do not advance or postpone a scheduled review.
 if(correct&&prior?.correct&&now<prior.due)return records;
 const stage=correct&&prior?.correct?Math.min(prior.stage+1,INTERVALS.length-1):0;
 return {...records,[q.id]:{version:q.version,last:now,due:now+(correct?INTERVALS[stage]:1)*DAY,stage,correct}};
}
export function dueReviews(items,records,topic='all',now=Date.now()){
 if(!time(now))throw Error('Invalid clock');
 return items.filter(q=>{const r=Object.hasOwn(records,q.id)?records[q.id]:null;return eligible(q)&&(topic==='all'||q.topic===topic)&&same(r,q)&&r.last<=now&&r.due<=now}).sort((a,b)=>records[a.id].due-records[b.id].due||Number(records[a.id].correct)-Number(records[b.id].correct)||a.id.localeCompare(b.id));
}
export function revisionSession(items,records,topic='all',limit=10,now=Date.now()){
 if(!Number.isSafeInteger(limit)||limit<1||limit>50)throw Error('Invalid limit');
 const seen=new Set();return dueReviews(items,records,topic,now).filter(q=>{if(seen.has(q.id))return false;seen.add(q.id);return true}).slice(0,limit);
}
