// Regenerate th/preview/pl-app-002-pool.mjs from pinned PL-CORE-001 7005d818.
// The engine adapter lives in the core candidate tree, not this branch:
//   PL_CORE_ADAPTER=/path/to/core/content-factory/pl-core-001/adapter.mjs \
//     node qa/pl-app-002/generate-pool.mjs > /tmp/pl-app-002-pool.mjs
//   diff /tmp/pl-app-002-pool.mjs th/preview/pl-app-002-pool.mjs
// No output difference is the pass condition. Full eligible TH pool:
// th-p3-money v1 (200) + th-p3-time-core v2 (200), numeric, th-TH.
import {pathToFileURL} from 'node:url';
if(!process.env.PL_CORE_ADAPTER){console.error('PL_CORE_ADAPTER must point at the pinned core adapter.mjs');process.exit(2);}
const {generate,descriptor,familySize}=await import(pathToFileURL(process.env.PL_CORE_ADAPTER).href);
function fam(id){
  const d=descriptor(id),n=familySize(id),items=[];
  for(let index=0;index<n;index++){
    const g=generate(id,{index});
    items.push([index,g.publicItem.itemId,g.publicItem.stem,g.privateItem.answer,g.privateItem.solution,g.privateItem.hint]);
  }
  return {familyId:d.familyId,version:d.version,locale:d.locale,topic:d.topic,
    objectiveId:d.objectiveId,objective:d.objective,format:d.format,unit:d.unit,
    status:d.status,registry:d.registry,items};
}
const data={poolVersion:1,adapterVersion:2,edition:'th',
  sourceCoreCommit:'7005d818b735564596b974e22587c7209961565f',
  freezeCommit:'16f6527fbd4f15519798ac3816824359104d6626',
  clientVisibleAnswers:true,formativeOnly:true,secureExam:false,
  families:['th-p3-money','th-p3-time-core'].map(fam)};
process.stdout.write('// Generated build-time synthetic QA pool from pinned PL-CORE-001 7005d818.\n'+
  '// PL-APP-002 TH: full eligible TH numeric families (money 200 + time 200).\n'+
  '// QA/formative only: answers are client-visible; never a secure exam, issuance,\n'+
  '// or learner record. Regenerate: qa/pl-app-002/generate-pool.mjs (byte-identical).\n'+
  '// Item tuple: [sourceIndex,itemId,stem,answer,solution,hint].\n'+
  `export const POOL=${JSON.stringify(data)};\n`);
