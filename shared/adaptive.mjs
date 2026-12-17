// Shared offline adaptive practice foundation. Estimates are not exam grades or verified mastery.
export const groupOf=q=>q.topic??q.category;
const valid=r=>r&&typeof r.correct==='boolean'&&Number.isSafeInteger(r.attempts)&&r.attempts>0;
export function topicSummary(bank,history={}){
 const groups=new Map();
 for(const q of bank){const key=groupOf(q);if(typeof key!=='string'||!key)throw Error('Missing topic');if(!groups.has(key))groups.set(key,{topic:key,total:0,attempted:0,correct:0,mistakes:0});const g=groups.get(key);g.total++;const r=history[q.id];if(valid(r)){g.attempted++;if(r.correct)g.correct++;else g.mistakes++}}
 return [...groups.values()].map(g=>({...g,coverage:g.attempted/g.total,accuracy:g.attempted?g.correct/g.attempted:null,level:g.attempted===0?'not-started':g.attempted<Math.min(5,g.total)?'building-evidence':g.correct/g.attempted<.6?'needs-practice':g.correct/g.attempted<.85||g.attempted/g.total<.5?'developing':'strong-so-far'}));
}
function shuffle(a,rng){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function adaptiveSession(bank,history={},topic='all',limit=10,rng=Math.random){
 if(!Number.isSafeInteger(limit)||limit<1||limit>50)throw Error('Invalid session size');
 const pool=bank.filter(q=>topic==='all'||groupOf(q)===topic);const seen=new Set();const unique=pool.filter(q=>{if(seen.has(q.id))return false;seen.add(q.id);return true});
 const groups=new Map(topicSummary(unique,history).map(g=>[g.topic,g]));
 const sort=(items)=>shuffle(items,rng).sort((a,b)=>{const ga=groups.get(groupOf(a)),gb=groups.get(groupOf(b));return (ga.accuracy??.5)-(gb.accuracy??.5)||ga.coverage-gb.coverage});
 const wrong=sort(unique.filter(q=>valid(history[q.id])&&!history[q.id].correct)),fresh=sort(unique.filter(q=>!valid(history[q.id]))),correct=sort(unique.filter(q=>valid(history[q.id])&&history[q.id].correct));
 const selected=[];const take=(list,n)=>selected.push(...list.splice(0,Math.min(n,limit-selected.length)));
 take(wrong,Math.ceil(limit*.4));take(fresh,Math.ceil(limit*.4));take(correct,limit-selected.length);take(wrong,limit-selected.length);take(fresh,limit-selected.length);
 return shuffle(selected,rng);
}
