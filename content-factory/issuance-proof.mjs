// In-memory synthetic model only. No durable or distributed security guarantee.
import {canonical,hashObject,exactKeys} from './canonical.mjs';
const genesis='0'.repeat(64);
function validate(r){
 exactKeys(r,['issuanceId','seedCommitment','approvalHash']);
 if(typeof r.issuanceId!=='string'||!/^[a-z0-9-]{1,80}$/.test(r.issuanceId)||![r.seedCommitment,r.approvalHash].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)))throw Error('reservation identity');
}
function inspect(rows){
 const ids=new Set(),seeds=new Set(),approvals=new Set();let head=genesis;
 for(const row of rows){
  validate(row);
  if(ids.has(row.issuanceId)||seeds.has(row.seedCommitment)||approvals.has(row.approvalHash))throw Error('reservation reuse');
  ids.add(row.issuanceId);seeds.add(row.seedCommitment);approvals.add(row.approvalHash);
  head=hashObject({previous:head,reservation:row});
 }
 return {sequence:rows.length,head};
}
export function syntheticAuthority(){
 let rows=[],anchor={sequence:0,head:genesis},available=true;
 function check(){if(!available)throw Error('anchor unavailable');if(canonical(inspect(rows))!==canonical(anchor))throw Error('ledger rollback or divergence');}
 return Object.freeze({
  reserve(r){check();validate(r);const next=[...rows,JSON.parse(canonical(r))];const checkpoint=inspect(next);
   // Synchronous atomic transition in this model only.
   rows=next;anchor=checkpoint;return Object.freeze({...anchor});
  },
  checkpoint(){check();return Object.freeze({...anchor});},
  snapshot(){return JSON.parse(canonical(rows));},
  simulateRestore(snapshot){rows=JSON.parse(canonical(snapshot));},
  simulateAvailability(value){available=value===true;}
 });
}
