// Local daily practice plan. No monetary rewards; completion measures effort.
import {dueReviews} from './revision.mjs';
import {progressiveSession} from './difficulty.mjs';
export function dayKey(now=Date.now()){
 const d=new Date(now);if(!Number.isFinite(d.getTime()))throw Error('Invalid date');
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const identity=q=>({id:q.id,version:q.version});
export function createMission(items,history,records,now=Date.now(),rng=Math.random){
 const review=dueReviews(items,records,'all',now).slice(0,5);
 const used=new Set(review.map(q=>q.id));
 const practice=progressiveSession(items.filter(q=>!used.has(q.id)),history,records,'all',5,rng,now);
 // Do not promise a harder question if the bank or recommendation cannot support it.
 const selected=[...review,...practice];const seen=new Set(selected.map(q=>q.id));
 const optional=progressiveSession(items.filter(q=>!seen.has(q.id)),history,records,'all',1,rng,now);
 return {schema:1,day:dayKey(now),review:review.map(identity),practice:practice.map(identity),optional:optional.map(identity),done:[]};
}
export function restoreMission(raw,items,now=Date.now()){
 try{const m=JSON.parse(raw);if(m?.schema!==1||m.day!==dayKey(now)||!Array.isArray(m.done))return null;
 const known=new Map(items.map(q=>[q.id,q.version])),seen=new Set();
 for(const [k,max] of [['review',5],['practice',5],['optional',1]]){
  if(!Array.isArray(m[k])||m[k].length>max)return null;
  for(const q of m[k]){if(!q||typeof q.id!=='string'||!known.has(q.id)||known.get(q.id)!==q.version||seen.has(q.id))return null;seen.add(q.id)}
 }
 if(!m.review.length&&!m.practice.length)return null;
 return {schema:1,day:m.day,review:m.review.map(identity),practice:m.practice.map(identity),optional:m.optional.map(identity),done:[...new Set(m.done.filter(id=>seen.has(id)))]};
 }catch{return null}
}
export function missionProgress(m){
 const done=new Set(m.done),count=xs=>xs.filter(q=>done.has(q.id)).length;
 const review=count(m.review),practice=count(m.practice),optional=count(m.optional),total=m.review.length+m.practice.length;
 return {review,practice,optional,total,completed:review+practice,complete:total>0&&review+practice===total};
}
export function missionQueue(m,items,optional=false){
 const p=missionProgress(m),byId=new Map(items.map(q=>[q.id,q])),done=new Set(m.done);
 if(optional&&!p.complete)return [];
 return (optional?m.optional:[...m.review,...m.practice]).filter(q=>!done.has(q.id)&&byId.get(q.id)?.version===q.version).map(q=>byId.get(q.id));
}
export function markMission(m,item,now=Date.now()){
 if(m.day!==dayKey(now)||m.done.includes(item.id))return m;
 const core=[...m.review,...m.practice];
 if(!core.some(q=>q.id===item.id&&q.version===item.version)&&!(missionProgress(m).complete&&m.optional.some(q=>q.id===item.id&&q.version===item.version)))return m;
 return {...m,done:[...m.done,item.id]};
}
