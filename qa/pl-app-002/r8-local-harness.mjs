// LOCAL TEST HARNESS ONLY — frozen R8 diagnostic set retained for offline QA
// tests. This file lives under qa/pl-app-002, which _config.yml excludes
// from any Pages build. It is never imported by sg/preview, never hosted
// and never precached; sessions are in-memory only and cannot be persisted.
import {R8_FIXTURES} from './r8-fixtures.mjs';

export function createR8LocalSession({count=5}={}){
  if(!Number.isSafeInteger(count)||count<1||count>R8_FIXTURES.length)
    throw new Error('diagnostic count out of range');
  const entries=R8_FIXTURES.slice(0,count).map(item=>({
    subtopic:item.subtopic,publicItem:item.publicItem,
    privateItem:item.privateItem,attempts:[]}));
  return {
    kind:'r8-local-diagnostic',entries,
    attempt(itemId,input){
      const entry=entries.find(e=>e.publicItem.itemId===itemId);
      if(!entry)throw new Error('unknown item');
      const result=input===null||input===undefined||input===''?'blank'
        :!entry.privateItem.optionIds.includes(input)?'invalid'
        :input===entry.privateItem.answer?'correct':'incorrect';
      entry.attempts.push({input:typeof input==='string'?input:null,result});
      return {result,automatedMethodMarks:null,diagnosis:null};
    },
    revisionQueue(){return [];},
    outcomes(){return entries.map(e=>e.attempts.length?e.attempts.at(-1).result:'unattempted');},
  };
}
export {R8_FIXTURES};
