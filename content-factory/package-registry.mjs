// Pinned development registry; no curriculum approval. No answer-bearing generators imported.
import {batchRegistry} from './p6-batch-registry.mjs';
import {decimalRegistry} from './p6-decimal-registry.mjs';
import {conversionRegistry} from './p6-conversion-registry.mjs';
import {portabilityRegistry} from './portability-registry.mjs';
import {mixedRegistry} from './mixed-registry.mjs';
import {modes} from './answer-mode.mjs';
export const STATUS='experimental-not-for-release';
const entries={
 'p6-percentage-change':{kind:'percentage-change-ledger',revision:1,objective:'Provisional SG-P6-NA2 percentage increase and decrease',seed:'cf012',count:200,sourceHash:'1c73fb300fa75ff46cdf0e5a919e8e0393461f36b33272a7a49e842537ba6182',idPrefix:'cf-sg-p6-percentage-change-v1-',unit:'number',answerMode:'integer-only'},
 ...Object.fromEntries(Object.entries(batchRegistry).map(([id,r])=>[id,{...r,kind:"batch-ledger"}])),
 ...decimalRegistry,
 ...conversionRegistry,
 ...portabilityRegistry,
 ...mixedRegistry,
 'proper-fraction-division-decimal':{kind:'fraction',revision:1,objective:'PL-001 P5/P6 divide proper fraction by proper fraction',seed:'cf001',count:297,sourceHash:'59500c9a98fc43ce5e0aab56b4a330dea6fbcbdef4f0ac3a33f404cbdd4c0758',idPrefix:'cf-sg-p6-fraction-div-v1-',unit:'decimal'},
 'rectangular-corner-cutout-area':{kind:'geometry',revision:1,objective:'PL-001 P5/P6 L-shaped composite area',seed:'cf002b',count:881,sourceHash:'b9aa8d387a4ab1f300828b2657dd6204f2fce9242cb5fee9840b3bbedc3d7adc',idPrefix:'cf-sg-p6-cutout-area-v1-',unit:'cm²'}
};
// Legacy numeric packages get explicit conservative decimal-only mode; old source ledgers stay frozen.
for(const [id,e] of Object.entries(entries)){
 const answerMode=e.answerMode??'decimal-only',modeOverrides=Object.freeze({...e.modeOverrides});
 if(!modes.includes(answerMode)||Object.keys(modeOverrides).length>e.count||Object.entries(modeOverrides).some(([item,mode])=>!item.startsWith(e.idPrefix)||!modes.includes(mode)||mode===answerMode))throw Error('registry marking policy');
 entries[id]=Object.freeze({...e,answerMode,modeOverrides});
}
export const registry=Object.freeze(entries);
export function entry(id){if(typeof id!=='string'||!Object.hasOwn(registry,id))throw Error('unregistered family');return registry[id];}
