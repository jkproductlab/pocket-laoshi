// Offline-only common ledger for bounded question families.
import {createHash} from 'node:crypto';
export function buildBounded({family,domain,evaluate,seed='cf002b'}){
 const seen=new Set(),ids=new Set(),items=[],exclusions=[];
 for(const parameters of domain){
  const key=JSON.stringify(parameters);
  if(seen.has(key))throw Error('duplicate domain point');
  seen.add(key);
  const r=evaluate(parameters,seed);
  if(!r||!!r.item===!!r.reason)throw Error('missing or ambiguous disposition');
  if(r.reason){if(typeof r.reason!=='string')throw Error('invalid reason');exclusions.push({parameters,reason:r.reason});continue;}
  if(!r.item.id||ids.has(r.item.id)||JSON.stringify(r.item.parameters)!==key)throw Error('invalid identity');
  ids.add(r.item.id);items.push(r.item);
 }
 if(!seen.size)throw Error('empty domain');
 const payload={schemaVersion:1,status:'experimental-not-for-release',family,seed,counts:{domain:seen.size,accepted:items.length,excluded:exclusions.length},items,exclusions};
 return {payload,sha256:createHash('sha256').update(JSON.stringify(payload)).digest('hex')};
}
