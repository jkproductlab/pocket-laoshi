// Practice-only difficulty recommendation, not a mastery assessment.
import {adaptiveSession} from './adaptive.mjs';
import {loadRevision,serializeRevision} from './revision.mjs';
export const LEVELS=Object.freeze(['basic','intermediate','advanced']);
export function difficultyPlan(items,records,now=Date.now()){
 const valid=loadRevision(serializeRevision(records),items,now),groups=new Map();
 for(const q of items){if(!groups.has(q.topic))groups.set(q.topic,[]);groups.get(q.topic).push(q)}
 return [...groups].map(([topic,qs])=>{
  const tiers=LEVELS.map(level=>{const bank=qs.filter(q=>q.difficulty===level),seen=bank.filter(q=>Object.hasOwn(valid,q.id));return {level,total:bank.length,attempted:seen.length,correct:seen.filter(q=>valid[q.id].correct).length}}).filter(t=>t.total);
  if(!tiers.length)return {topic,target:'unknown',tiers,reason:'unclassified'};
  let i=0,reason='reinforce';
  while(i<tiers.length-1){const t=tiers[i];if(t.attempted<5||t.correct/t.attempted<.8)break;i++;reason='advance'}
  const t=tiers[i];
  if(i>0&&t.attempted>=5&&t.correct/t.attempted<.6){i--;reason='adjust'}
  else if(t.attempted>=5&&t.correct/t.attempted<.6)reason='adjust';
  return {topic,target:tiers[i].level,tiers,reason};
 });
}
// Retain prior mistakes at any level; new questions do not exceed the target.
// Unknown labels stay usable without being treated as evidence for a tier.
export function progressiveSession(items,history,records,topic='all',limit=10,rng=Math.random,now=Date.now()){
 const plan=new Map(difficultyPlan(items,records,now).map(p=>[p.topic,p.target]));
 const eligible=items.filter(q=>{
  if(topic!=='all'&&q.topic!==topic)return false;
  const rank=LEVELS.indexOf(q.difficulty),target=LEVELS.indexOf(plan.get(q.topic));
  return rank<0||rank<=target||history[q.id]?.correct===false;
 });
 // Prefer current difficulty for new material, keeping lower levels available for reinforcement.
 const preferred=eligible.filter(q=>q.difficulty===plan.get(q.topic)||history[q.id]?.correct===false||!LEVELS.includes(q.difficulty));
 const pool=preferred.length>=limit?preferred:eligible;
 return adaptiveSession(pool,history,topic,limit,rng);
}
