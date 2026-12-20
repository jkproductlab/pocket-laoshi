// Experimental offline MCQ selection only; never exposes a runtime package.
import {build} from './fraction-division.mjs';
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const compare=(a,b)=>a<b?-1:a>b?1:0;
// The v1 family guarantees positive decimal strings with at most 3 places.
function units(s){
 if(typeof s!=='string'||!/^\d+(\.\d{1,3})?$/.test(s))throw Error('invalid decimal');
 const [whole,part='']=s.split('.');
 return Number(whole)*1000+Number(part.padEnd(3,'0'));
}
function rankOptions(item){
 const key=units(item.answer), result=new Map(), a=item.alternatives;
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(let k=j+1;k<a.length;k++){
  const options=[a[i],a[j],a[k]],values=options.map(o=>units(o.value));
  if(new Set([key,...values]).size!==4)throw Error('invalid alternatives');
  const rank=values.filter(n=>n<key).length;
  // Keep first available combination in original misconception priority order.
  if(!result.has(rank))result.set(rank,options);
 }
 return result;
}
export function select(seed='cf002'){
 const source=build(seed),items=source.payload.items.filter(i=>i.mcq);
 const candidates=items.map(item=>({item,ranks:rankOptions(item)}));
 // Complete bipartite matching: q identical slots for each rank, and at most
 // one assignment per item. Retry decreasing q until all slots match.
 const caps=[0,1,2,3].map(r=>candidates.filter(c=>c.ranks.has(r)).length);
 const upper=Math.min(...caps,Math.floor(candidates.length/4));
 function find(q){
  const slots=Array.from({length:4*q},(_,s)=>s%4), owners=new Map(),assigned=new Map();
  function augment(s,seen){
   for(const c of candidates){
    if(!c.ranks.has(slots[s])||seen.has(c.item.id))continue;
    seen.add(c.item.id);
    const prior=owners.get(c.item.id);
    if(prior===undefined||augment(prior,seen)){
     owners.set(c.item.id,s);assigned.set(s,c);return true;
    }
   }
   return false;
  }
  for(let s=0;s<slots.length;s++)if(!augment(s,new Set()))return null;
  return slots.map((rank,s)=>({rank,...assigned.get(s)}));
 }
 let quota=upper,match;
 while(!(match=find(quota)))quota--;
 const selection=match.map(({rank,item,ranks},slot)=>{
  const letter=(Math.floor(slot/4)+rank)%4;
  const wrong=ranks.get(rank).slice().sort((a,b)=>compare(hash(JSON.stringify([seed,item.id,a.reason])),hash(JSON.stringify([seed,item.id,b.reason]))));
  wrong.splice(letter,0,{reason:'correct',value:item.answer});
  return {id:item.id,rank,options:wrong,correctIndex:letter};
 });
 const selected=new Set(selection.map(i=>i.id));
 const counts={eligible:items.length,selected:selection.length,notSelected:items.length-selection.length,rank:[0,1,2,3].map(r=>selection.filter(i=>i.rank===r).length),letters:[0,1,2,3].map(r=>selection.filter(i=>i.correctIndex===r).length)};
 const payload={schemaVersion:1,status:'experimental-not-for-release',sourceHash:source.sha256,seed,quota,rankCapacity:caps,counts,selection,notSelected:candidates.filter(c=>!selected.has(c.item.id)).map(c=>({id:c.item.id,possibleRanks:[...c.ranks.keys()].sort(),reason:'not-selected-in-balanced-subset'}))};
 return {payload,sha256:hash(JSON.stringify(payload))};
}
