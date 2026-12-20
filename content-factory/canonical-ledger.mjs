import {canonical,hashObject,exactKeys} from './canonical.mjs';
export function buildCanonicalLedger({family,domain,evaluate,seed}){
 exactKeys(family,['id','revision','objective','status']);
 if(typeof family.id!=='string'||!family.id||!Number.isSafeInteger(family.revision)||family.revision<1||typeof family.objective!=='string'||!family.objective||family.status!=='experimental-not-for-release')throw Error('family identity');
 if(typeof seed!=='string'||!/^[a-z0-9-]{1,64}$/.test(seed))throw Error('invalid seed');
 const seen=new Set(),ids=new Set(),items=[],exclusions=[];
 for(const parameters of domain){
  if(!Array.isArray(parameters)&&(!parameters||typeof parameters!=='object'))throw Error('invalid parameters');
  const key=canonical(parameters);if(seen.has(key))throw Error('duplicate domain point');seen.add(key);
  const r=evaluate(parameters,seed);
  if(!r||!!r.item===!!r.reason)throw Error('ambiguous disposition');
  if(r.reason){if(typeof r.reason!=='string'||!r.reason.trim())throw Error('invalid reason');exclusions.push({parameters,reason:r.reason});continue;}
  const item=r.item;
  if(typeof item.id!=='string'||!item.id||ids.has(item.id)||canonical(item.parameters)!==key)throw Error('bad identity');
  ids.add(item.id);items.push(item);
 }
 if(!seen.size)throw Error('empty domain');
 const payload={schemaVersion:1,status:family.status,family,seed,counts:{domain:seen.size,accepted:items.length,excluded:exclusions.length},items,exclusions};
 return {payload,sha256:hashObject(payload)};
}
