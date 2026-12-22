// Regenerate fixtures.mjs from the pinned PL-CORE-001 tested core
// (7005d818b735564596b974e22587c7209961565f). The adapter lives in the core
// candidate tree, not in the SG/TH candidate branches, so point
// PL_CORE_ADAPTER at that exact checkout's adapter and compare byte-for-byte:
//
//   PL_CORE_ADAPTER=/path/to/core/content-factory/pl-core-001/adapter.mjs \
//     node qa/pl-app-001/generate-fixtures.mjs sg > /tmp/fixtures-sg.mjs
//   diff /tmp/fixtures-sg.mjs qa/pl-app-001/fixtures.mjs
//
// (use "th" on the TH branch). No output difference is the pass condition.
import {pathToFileURL} from 'node:url';
const edition=process.argv[2];
if(!['sg','th'].includes(edition)){console.error('usage: generate-fixtures.mjs sg|th');process.exit(2);}
if(!process.env.PL_CORE_ADAPTER){console.error('PL_CORE_ADAPTER must point at the pinned core adapter.mjs');process.exit(2);}
const {generate,descriptor}=await import(pathToFileURL(process.env.PL_CORE_ADAPTER).href);
const indices=[0,7,13,29,50,57,83,100,111,137,160,199];
function fam(id){
  const d=descriptor(id);
  return {familyId:d.familyId,version:d.version,locale:d.locale,topic:d.topic,
    objectiveId:d.objectiveId,objective:d.objective,format:d.format,unit:d.unit,
    status:d.status,registry:d.registry,
    items:indices.map(index=>{const g=generate(id,{index});
      return {sourceIndex:index,publicItem:g.publicItem,privateItem:g.privateItem};})};
}
const families=edition==='sg'
  ?['p6-percentage-change','sg-p6-algebra-core'].map(fam)
  :['th-p3-money','th-p3-time-core'].map(fam);
let diagnostics=[];
if(edition==='sg'){
  const seed=Buffer.alloc(32,7);
  diagnostics=[0,1,2,3,4].map(index=>{
    const g=generate('sg-p6-na2-mcq-r8-fixture',{index,seed});
    return {sourceIndex:index,publicItem:g.publicItem,privateItem:g.privateItem};});
}
const data={fixtureVersion:1,edition,sourceCoreCommit:'7005d818b735564596b974e22587c7209961565f',
  freezeCommit:'16f6527fbd4f15519798ac3816824359104d6626',clientVisibleAnswers:true,
  formativeOnly:true,secureExam:false,families,diagnostics,quarantinedFamilyId:'sg-p6-na2-mcq-core'};
process.stdout.write('// Generated build-time synthetic fixture from pinned PL-CORE-001 7005d818.\n'+
  '// QA/formative only: answers are client-visible; never use as secure exam/issuance.\n'+
  `export const FIXTURES=${JSON.stringify(data,null,2)};\n`);
