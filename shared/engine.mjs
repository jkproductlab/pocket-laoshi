export const editions=Object.freeze({sg:{locale:'en-SG',grade:6,storage:'pocket-laoshi-v1',cache:'laoshi-sg-'},th:{locale:'th-TH',grade:3,storage:'pocket-laoshi-th-v1',cache:'laoshi-th-'}});
export const paperSpecs={p1:{minutes:70,calculator:false,groups:[{format:'mcq',marks:1,count:10},{format:'mcq',marks:2,count:8},{format:'numeric',marks:2,count:12}]},p2:{minutes:80,calculator:true,groups:[{format:'numeric',marks:2,count:5},{format:'structured',count:10,total:40}]}};
export function validateBank(items,edition,{release=false}={}){
const errors=[],seen=new Set();if(!editions[edition]||!Array.isArray(items))return ['Invalid edition or bank'];
for(const q of items){const id=q?.id||'(missing id)';const err=m=>errors.push(id+': '+m);if(!q||typeof q!=='object'){err('Invalid item');continue}
if(typeof q.id!=='string'||!q.id.trim()||seen.has(q.id))err('Missing or duplicate ID');seen.add(q.id);
if(q.edition!==edition||q.locale!==editions[edition].locale||q.grade!==editions[edition].grade)err('Edition, locale or grade mismatch');
for(const k of ['subject','curriculumVersion','strand','topic','subskill','objectiveRef','stem','hint','provenance','revision'])if(typeof q[k]!=='string'||!q[k].trim())err('Missing '+k);
if(edition==='sg'&&/\bspeed\b/i.test(q.topic+' '+q.subskill))err('Out-of-scope speed');
if(!['mcq','numeric','multipart','structured'].includes(q.format))err('Invalid format');
if(!Number.isInteger(q.marks)||q.marks<1||q.marks>5)err('Invalid marks');
if(!['AO1','AO2','AO3'].includes(q.ao))err('Invalid AO');
if(!Array.isArray(q.steps)||!q.steps.length||q.steps.some(s=>typeof s!=='string'||!s.trim()))err('Missing worked steps');
if(!['draft','reviewed','approved'].includes(q.qaStatus))err('Invalid QA status');
if(release&&(q.qaStatus!=='approved'||!q.reviewer))err('Not release approved');
if(q.format==='mcq'){if(!Array.isArray(q.options)||q.options.length!==4||new Set(q.options.map(o=>o.id)).size!==4||new Set(q.options.map(o=>String(o.label).trim())).size!==4||!q.options.every(o=>typeof o.id==='string'&&o.id&&typeof o.label==='string'&&o.label.trim())||!q.options.some(o=>o.id===q.answer))err('Invalid MCQ key/options')}
if(q.format==='numeric'&&!(typeof q.answer==='number'&&Number.isFinite(q.answer)))err('Invalid numeric key');
if(q.tolerance!==undefined&&(!Number.isFinite(q.tolerance)||q.tolerance<0||q.format!=='numeric'))err('Invalid tolerance');
if(['multipart','structured'].includes(q.format)&&(!Array.isArray(q.rubric)||!q.rubric.length||q.rubric.some(r=>!Number.isInteger(r.marks)||r.marks<1||!r.criterion)||q.rubric.reduce((a,r)=>a+r.marks,0)!==q.marks))err('Invalid rubric totals');
}return errors}
export function markObjective(q,response){if(q.format==='mcq')return {earned:response===q.answer?q.marks:0,pending:false};if(q.format==='numeric'){const raw=String(response??'').trim();const n=Number(raw);return {earned:raw!==''&&Number.isFinite(n)&&Math.abs(n-q.answer)<=(q.tolerance??0)?q.marks:0,pending:false}}return {earned:null,pending:true}}
export function validatePaper(items,key){const spec=paperSpecs[key];if(!spec||!Array.isArray(items))return ['Invalid paper'];const errors=[];if(new Set(items.map(q=>q.id)).size!==items.length)errors.push('Duplicate items');if(items.reduce((s,q)=>s+q.marks,0)!==50)errors.push('Expected 50 marks');if(items.length!==spec.groups.reduce((s,g)=>s+g.count,0))errors.push('Incorrect item count');for(const g of spec.groups){const subset=items.filter(q=>q.format===g.format&&(g.marks===undefined||q.marks===g.marks));if(subset.length!==g.count)errors.push('Incorrect group '+g.format+' '+(g.marks??''));if(g.total!==undefined&&(subset.reduce((s,q)=>s+q.marks,0)!==g.total||subset.some(q=>q.marks<3||q.marks>5)))errors.push('Incorrect structured marks')}if(items.some(q=>q.edition!=='sg'||!q.paperEligibility?.includes(key)))errors.push('Ineligible item');return errors}
