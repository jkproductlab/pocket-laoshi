// Versioned metadata adapter. Raw content and marking remain owned by subject modules.
const token=/^[a-z0-9][a-z0-9.-]*$/;
const required=(v,label)=>{if(typeof v!=='string'||!v.trim())throw Error('Missing '+label);return v};
export function localeTag(value){return Intl.getCanonicalLocales(required(value,'locale'))[0]}
export function localeText(values,requested,fallback){
 const target=localeTag(requested),backup=localeTag(fallback),map=new Map(Object.entries(values).map(([k,v])=>[localeTag(k),required(v,'translation')]));
 for(const tag of new Set([target,target.split('-')[0],backup,backup.split('-')[0]])){if(map.has(tag))return {text:map.get(tag),locale:tag,fallback:tag!==target&&tag!==target.split('-')[0]}}
 throw Error('Translation unavailable');
}
export function createContentPack(meta,items,adapt){
 for(const k of ['id','subject','curriculum','level','version'])required(meta[k],k);
 if(!token.test(meta.id)||!token.test(meta.subject))throw Error('Invalid pack identity');
 const locales=[...new Set(meta.contentLocales.map(localeTag))];if(!locales.length)throw Error('Missing content locale');
 const defaultLocale=localeTag(meta.defaultLocale);if(!locales.includes(defaultLocale))throw Error('Default locale not in pack');
 const seen=new Set();const records=items.map(raw=>{
  const m=adapt(raw);const id=required(raw.id,'item id');if(seen.has(id))throw Error('Duplicate item '+id);seen.add(id);
  for(const k of ['topic','skill','difficulty','format','version','qaStatus'])required(m[k],k);
  const contentLocales=[...new Set((m.contentLocales??locales).map(localeTag))];if(!contentLocales.length||contentLocales.some(l=>!locales.includes(l)))throw Error('Item locale outside pack');
  return Object.freeze({id,sourceId:raw.sourceId??id,packId:meta.id,subject:meta.subject,curriculum:meta.curriculum,level:meta.level,topic:m.topic,skill:m.skill,difficulty:m.difficulty,format:m.format,version:m.version,qaStatus:m.qaStatus,contentLocales:Object.freeze(contentLocales),raw});
 });
 return Object.freeze({schemaVersion:1,meta:Object.freeze({...meta,contentLocales:Object.freeze(locales),defaultLocale}),items:Object.freeze(records)});
}
export function legacyMathPack(edition,bank){
 if(edition==='sg')return createContentPack({id:'sg-p6-maths',subject:'mathematics',curriculum:'sg-2021-primary-cohort',level:'p6',version:'draft-1',contentLocales:['en-SG'],defaultLocale:'en-SG'},bank,q=>{if(q.edition!=='sg'||q.grade!==6||q.subject!=='Mathematics'||q.curriculumVersion!=='2021-primary-cohort')throw Error('Wrong SG pack');return {topic:q.topic,skill:q.subskill,difficulty:typeof q.difficulty==='string'&&q.difficulty.trim()?q.difficulty:'unknown',format:q.format,version:String(q.revision??'1'),qaStatus:q.qaStatus}});
 if(edition==='th')return createContentPack({id:'th-p3-maths',subject:'mathematics',curriculum:'th-2551-2560',level:'p3',version:'draft-1',contentLocales:['th-TH','en'],defaultLocale:'th-TH'},bank,q=>{if(q.edition!=='th'||q.grade!==3||q.regime!=='2551/2560')throw Error('Wrong TH pack');return {topic:q.category,skill:q.subskill,difficulty:typeof q.difficulty==='string'&&q.difficulty.trim()?q.difficulty:'unknown',format:q.format,version:String(q.revision??'1'),qaStatus:q.qaStatus}});
 throw Error('Unknown legacy edition');
}
// Explicit contexts; target language optional for non-language subjects.
export function learningLocale({interfaceLocale,instructionLocale,contentLocale,targetLocale=null}){
 return Object.freeze({interfaceLocale:localeTag(interfaceLocale),instructionLocale:localeTag(instructionLocale),contentLocale:localeTag(contentLocale),targetLocale:targetLocale===null?null:localeTag(targetLocale)});
}
