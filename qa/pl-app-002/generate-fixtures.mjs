// Regenerate sg/preview/pl-app-002-fixtures.mjs from the pinned PL-CORE-001
// tested core (7005d818b735564596b974e22587c7209961565f). The engine adapter
// lives in the core candidate tree, not in this branch, so point
// PL_CORE_ADAPTER at that exact checkout's adapter and compare byte-for-byte:
//
//   PL_CORE_ADAPTER=/path/to/core/content-factory/pl-core-001/adapter.mjs \
//     node qa/pl-app-002/generate-fixtures.mjs > /tmp/pl-app-002-fixtures.mjs
//   diff /tmp/pl-app-002-fixtures.mjs sg/preview/pl-app-002-fixtures.mjs
//
// Pool: 48 items per eligible SG numeric family, spread across every
// sub-variant block of the 200-item family (percentage: plain/SGD x
// increase/decrease; algebra: evaluate/solve/word), plus 8 frozen R8
// diagnostic items (local-only, never persisted). The quarantined successor
// family sg-p6-na2-mcq-core is never generated.
import {pathToFileURL} from 'node:url';
if(!process.env.PL_CORE_ADAPTER){console.error('PL_CORE_ADAPTER must point at the pinned core adapter.mjs');process.exit(2);}
const {generate,descriptor}=await import(pathToFileURL(process.env.PL_CORE_ADAPTER).href);
// Deterministic strided indices inside each sub-variant block.
const spread=(start,end,n)=>Array.from({length:n},(_,i)=>start+Math.floor(i*(end-start)/n));
const BLOCKS={
  'p6-percentage-change':[
    ['percentage-increase',spread(0,50,12)],
    ['percentage-decrease',spread(50,100,12)],
    ['percentage-increase-sgd',spread(100,150,12)],
    ['percentage-decrease-sgd',spread(150,200,12)],
  ],
  'sg-p6-algebra-core':[
    ['algebra-evaluate',spread(0,50,16)],
    ['algebra-solve',spread(50,150,16)],
    ['algebra-word',spread(150,200,16)],
  ],
};
function fam(id){
  const d=descriptor(id);
  const items=[];
  for(const [subtopic,indices] of BLOCKS[id])for(const index of indices){
    const g=generate(id,{index});
    items.push({sourceIndex:index,subtopic,publicItem:g.publicItem,privateItem:g.privateItem});
  }
  return {familyId:d.familyId,version:d.version,locale:d.locale,topic:d.topic,
    objectiveId:d.objectiveId,objective:d.objective,format:d.format,unit:d.unit,
    status:d.status,registry:d.registry,items};
}
const families=['p6-percentage-change','sg-p6-algebra-core'].map(fam);
const seed=Buffer.alloc(32,7);
const diagnostics=[0,1,2,3,4,5,6,7].map(index=>{
  const g=generate('sg-p6-na2-mcq-r8-fixture',{index,seed});
  return {sourceIndex:index,subtopic:'percentage-find-whole-diagnostic',
    publicItem:g.publicItem,privateItem:g.privateItem};
});
const data={fixtureVersion:1,edition:'sg',adapterContract:'pl-app-002-sg-v1',
  sourceCoreCommit:'7005d818b735564596b974e22587c7209961565f',
  freezeCommit:'16f6527fbd4f15519798ac3816824359104d6626',
  clientVisibleAnswers:true,formativeOnly:true,secureExam:false,
  families,diagnostics,quarantinedFamilyId:'sg-p6-na2-mcq-core'};
process.stdout.write('// Generated build-time synthetic fixture pool from pinned PL-CORE-001 7005d818.\n'+
  '// QA/formative only: answers are client-visible; never use as secure exam/issuance.\n'+
  '// Regenerate with qa/pl-app-002/generate-fixtures.mjs (see header there).\n'+
  `export const FIXTURES=${JSON.stringify(data)};\n`);
