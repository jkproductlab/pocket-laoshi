// Static schema helper; no answer-bearing imports.
export const modes=Object.freeze(['integer-only','decimal-only','decimal-or-fraction']);
export function pinnedMode(r,id){return Object.hasOwn(r.modeOverrides,id)?r.modeOverrides[id]:r.answerMode;}
export function modeField(r,id){const mode=pinnedMode(r,id);return mode===r.answerMode?{}:{answerMode:mode};}
// Only use this with a completely verified manifest and item.
export function resolvedMode(manifest,item){return Object.hasOwn(item,'answerMode')?item.answerMode:manifest.defaultAnswerMode;}
