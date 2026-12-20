// Offline trusted experiment only. No runtime import, no caller-selected answer mode.
import {verifyV2Complete} from './package-v2-builder.mjs';
import {exactEnvelope,boundedParse,limits} from './bounded-input.mjs';
import {evaluateExactAnswer} from './exact-answer.mjs';
export function gradeVerifiedAnswer(pkg,policy,source,itemId,input){
 if(typeof itemId!=='string'||itemId.length>256)throw Error('item identity');
 exactEnvelope(pkg,['publicEnvelope','privateText']);
 exactEnvelope(pkg.publicEnvelope,['policyText','policySignature','manifestText','signature','publicText']);
 // Snapshot string fields once; verify this exact snapshot before reading any answer.
 const p={publicEnvelope:{...pkg.publicEnvelope},privateText:pkg.privateText};
 verifyV2Complete(p,policy,source);
 const pub=boundedParse(p.publicEnvelope.publicText,limits.artifactBytes),priv=boundedParse(p.privateText,limits.artifactBytes);
 const index=pub.items.findIndex(i=>i.id===itemId);
 if(index<0||priv.items[index]?.id!==itemId)throw Error('unregistered item');
 return evaluateExactAnswer(priv.items[index].answer,input,pub.items[index].answerMode);
}
