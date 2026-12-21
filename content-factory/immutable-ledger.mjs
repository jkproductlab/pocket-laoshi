import {canonical,hashObject,exactKeys} from './canonical.mjs';
import {canonicalFamily} from './package-builder.mjs';
import {mixedRegistry} from './mixed-registry.mjs';
import {portabilityRegistry} from './portability-registry.mjs';
import {conversionRegistry} from './p6-conversion-registry.mjs';
import {decimalRegistry} from './p6-decimal-registry.mjs';
import {batchRegistry} from './p6-batch-registry.mjs';
import {batchItemKeys} from './p6-batch.mjs';
const specs={
 'p6-percentage-change':batchItemKeys,
 ...Object.fromEntries(Object.keys(mixedRegistry).map(id=>[id,batchItemKeys])),
 ...Object.fromEntries(Object.keys(portabilityRegistry).map(id=>[id,batchItemKeys])),
 ...Object.fromEntries(Object.keys(conversionRegistry).map(id=>[id,batchItemKeys])),
 ...Object.fromEntries(Object.keys(decimalRegistry).map(id=>[id,batchItemKeys])),
 ...Object.fromEntries(Object.keys(batchRegistry).map(id=>[id,batchItemKeys])),
 'proper-fraction-division-decimal': ['id','parameters','status','stem','answer','hint','solution','numeric','mcq','mcqExclusion','alternatives','rejectedOptions'],
 'rectangular-corner-cutout-area': ['id','parameters','status','format','stem','answer','unit','hint','solution','diagram']
};
function freezeTree(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freezeTree(x);Object.freeze(v);}return v;}
export function immutableRegisteredLedger(id,input=canonicalFamily(id)){
 if(!Object.hasOwn(specs,id))throw Error('unregistered ledger');
 const expected=canonicalFamily(id);
 // Strict registered reconstruction also checks nested item and exclusion shape.
 if(canonical(input)!==canonical(expected))throw Error('ledger differs from pinned source');
 const clone=JSON.parse(canonical(input));
 for(const i of clone.payload.items)exactKeys(i,specs[id]);
 if(hashObject(clone.payload)!==clone.sha256)throw Error('ledger digest');
 return freezeTree(clone);
}
