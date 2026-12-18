import test from 'node:test';import assert from 'node:assert/strict';import {practiceKey,restorePractice,savePractice,clearPractice,commitMark,replayMark,acquirePracticeWriter,readPracticeBaseline,practiceBaselineMatches,recoverMarkJournal,validateMarkEntries} from '../shared/practice-recovery.mjs';
const bank=[{id:'a',revision:1},{id:'b',revision:2}];const pack='sg-p6-maths';const snapshot={schema:1,pack,mode:'practice',queue:[{id:'a',version:'1'},{id:'b',version:'2'}],index:1,marked:false,answer:'3/4',hint:true,responses:[{id:'a',correct:true,answer:'2'}]};
test('recover queue order, completed responses and unsubmitted fraction',()=>{const s=restorePractice(JSON.stringify(snapshot),bank,pack);assert.deepEqual(s.queue,bank);assert.equal(s.answer,'3/4');assert.equal(s.hint,true)});
test('reject changed content, wrong edition and impossible response sequence',()=>{for(const s of [{...snapshot,pack:'th-p3-maths'},{...snapshot,index:0},{...snapshot,queue:[{id:'a',version:'2'},{id:'b',version:'2'}]}])assert.equal(restorePractice(JSON.stringify(s),bank,pack),null)});
test('marked checkpoint restores without remarking',()=>{const s={...snapshot,marked:true,responses:[...snapshot.responses,{id:'b',correct:false,answer:'3/4'}]};assert.equal(restorePractice(JSON.stringify(s),bank,pack).marked,true)});
test('keys isolate path and pack; index aliases normalize',()=>{assert.equal(practiceKey('/v035/sg/preview/',pack),practiceKey('/v035/sg/preview/index.html',pack));assert.notEqual(practiceKey('/v035/sg/preview/',pack),practiceKey('/v034/sg/preview/',pack));assert.notEqual(practiceKey('/v035/sg/preview/',pack),practiceKey('/v035/sg/preview/','th-p3-maths'))});
test('quota failure reports false and never deletes another key',()=>{const storage={setItem(){throw Error('quota')},removeItem(){throw Error('denied')}};assert.equal(savePractice(storage,'k',snapshot),false);assert.equal(clearPractice(storage,'k'),false)});

test('daily checkpoints expire across dates but ordinary practice resumes',()=>{const now=new Date(2026,11,18,12).getTime();assert.equal(restorePractice(JSON.stringify({...snapshot,mode:'mission',day:'2026-12-17'}),bank,pack,now),null);assert.equal(restorePractice(JSON.stringify({...snapshot,mode:'mission'}),bank,pack,now),null);assert.ok(restorePractice(JSON.stringify({...snapshot,mode:'mission',day:'2026-12-18'}),bank,pack,now));assert.ok(restorePractice(JSON.stringify({...snapshot,day:'2026-12-17'}),bank,pack,now))});
test('interrupted marking replays exact values without incrementing twice',()=>{const m=new Map();let fail=true;const s={getItem:k=>m.get(k)??null,setItem(k,v){if(k==='checkpoint'&&fail)throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)};const keys=['history','checkpoint'];const entries=[['history','{"attempts":1}'],['checkpoint','{"marked":true}']];assert.deepEqual(commitMark(s,'journal',keys,entries),{accepted:true,complete:false});assert.equal(m.get('history'),entries[0][1]);assert.equal(commitMark(s,'journal',keys,entries).accepted,false);fail=false;assert.ok(replayMark(s,'journal',keys));assert.ok(replayMark(s,'journal',keys));assert.equal(m.get('history'),entries[0][1]);assert.equal(m.get('checkpoint'),entries[1][1]);assert.ok(!m.has('journal'))});
test('journal failure prevents partial marking; unknown destination rejected',()=>{const m=new Map();const s={getItem:k=>m.get(k)??null,setItem(k,v){if(k==='journal')throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)};assert.equal(commitMark(s,'journal',['history'],[['history','x']]).accepted,false);assert.equal(m.size,0);m.set('journal',JSON.stringify({schema:1,entries:[['other','x']]}));assert.equal(replayMark(s,'journal',['history']),false);assert.ok(!m.has('other'))});

test('exclusive writer rejects sibling page and releases on close',async()=>{let busy=false;const locks={request:async(k,o,fn)=>{if(busy)return fn(null);busy=true;try{await fn({name:k})}finally{busy=false}}};const a=await acquirePracticeWriter(locks,'edition');assert.equal(a.status,'acquired');assert.equal((await acquirePracticeWriter(locks,'edition')).status,'busy');a.release();await Promise.resolve();const b=await acquirePracticeWriter(locks,'edition');assert.equal(b.status,'acquired');b.release();assert.equal((await acquirePracticeWriter(null,'edition')).status,'unsupported')});
test('stale storage snapshot detects changes including checkpoint deletion',()=>{const m=new Map([['history','a'],['checkpoint','b']]);const s={getItem:k=>m.get(k)??null};const b=readPracticeBaseline(s,['history','checkpoint']);assert.ok(practiceBaselineMatches(s,b));m.delete('checkpoint');assert.ok(!practiceBaselineMatches(s,b))});
test('corrupt journal quarantines raw bytes without overwriting records',()=>{const m=new Map([['journal','{broken'],['history','existing']]);const s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};assert.equal(recoverMarkJournal(s,'journal',['history']),'quarantined');assert.equal(m.get('journal-quarantine'),'{broken');assert.equal(m.get('history'),'existing');assert.ok(!m.has('journal'));m.set('journal','different corruption');assert.equal(recoverMarkJournal(s,'journal',['history']),'quarantined');assert.equal(m.get('journal-quarantine-1'),'different corruption');assert.equal(m.get('journal-quarantine'),'{broken')});
test('valid pending journal is replayed, quota failure never quarantines it',()=>{const raw=JSON.stringify({schema:1,entries:[['history','{"attempts":1}']]});const m=new Map([['journal',raw]]);let fail=true;const s={getItem:k=>m.get(k)??null,setItem(k,v){if(fail)throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)};assert.equal(recoverMarkJournal(s,'journal',['history']),'blocked');assert.equal(m.get('journal'),raw);assert.ok(!m.has('journal-quarantine'));fail=false;assert.equal(recoverMarkJournal(s,'journal',['history']),'replayed');assert.equal(m.get('history'),'{"attempts":1}')});
test('quarantine quota failure preserves corrupt original',()=>{const s={getItem:k=>k==='journal'?'broken':null,setItem(){throw Error('quota')},removeItem(){throw Error('must not delete')}};assert.equal(recoverMarkJournal(s,'journal',['history']),'blocked')});

test('missing baseline never authorizes a write',()=>{assert.equal(practiceBaselineMatches({getItem:()=>null},null),false);assert.equal(practiceBaselineMatches({getItem:()=>null},[]),false)});
test('semantic journal rejects history wipe before any write and preserves raw',()=>{const keys=['history','revision','mission','points','checkpoint'],q={id:'a',revision:1},now=new Date(2026,11,18,12).getTime(),cp={schema:1,pack,mode:'practice',queue:[{id:'a',version:'1'}],index:0,marked:true,answer:'2',hint:false,responses:[{id:'a',correct:true,answer:'2'}]},rev={schema:1,records:{a:{version:'1',last:now,due:now+86400000,stage:0,correct:true}}},old=JSON.stringify({b:{correct:false,attempts:3}}),entries=[['history',JSON.stringify({a:{correct:true,attempts:1}})],['revision',JSON.stringify(rev)],['checkpoint',JSON.stringify(cp)]],m=new Map([['history',old]]),s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},validate=(e,storage)=>validateMarkEntries(e,storage,{keys,bank:[q,{id:'b',revision:1}],items:[{id:'a',version:'1'},{id:'b',version:'1'}],pack,correctAnswer:()=>true,now});assert.equal(commitMark(s,'journal',keys,entries,validate).accepted,false);const raw=JSON.stringify({schema:1,entries});m.set('journal',raw);assert.equal(recoverMarkJournal(s,'journal',keys,validate),'quarantined');assert.equal(m.get('history'),old);assert.equal(m.get('journal-quarantine'),raw);entries[0][1]=JSON.stringify({a:{correct:true,attempts:1},b:{correct:false,attempts:3}});assert.deepEqual(commitMark(s,'journal',keys,entries,validate),{accepted:true,complete:true});assert.equal(JSON.parse(m.get('history')).b.attempts,3)});

// PL-024 J-1: recordRevision appends in practice order; loadRevision emits in bank order.
// Both editions must accept the same records regardless of object insertion order.
for(const edition of ['sg-p6-maths','th-p3-maths']){
 const now=new Date(2026,11,18,12).getTime(),day='2026-12-18';
 const qs=[{id:'a',revision:1,options:[{id:'1'},{id:'2'}]},{id:'b',revision:1,options:[{id:'1'},{id:'2'}]}];
 const items=qs.map(q=>({id:q.id,version:'1'})),keys=['history','revision','mission','points','checkpoint'];
 const record=correct=>({version:'1',last:now,due:now+86400000,stage:0,correct});
 const before={schema:1,pack:edition,day,mode:'mission',queue:[{id:'b',version:'1'},{id:'a',version:'1'}],index:1,marked:false,answer:'2',hint:false,responses:[{id:'b',correct:false,answer:'1'}]};
 const after={...before,marked:true,responses:[{answer:'1',correct:false,id:'b'},{id:'a',correct:true,answer:'2'}]};
 const mission={schema:1,day,review:[],practice:before.queue,optional:[],done:['b']};
 const prior={history:JSON.stringify({b:{correct:false,attempts:1}}),revision:JSON.stringify({schema:1,records:{b:record(false)}}),mission:JSON.stringify(mission),points:JSON.stringify({schema:1,days:[]}),checkpoint:JSON.stringify(before)};
 const entries=[['history',JSON.stringify({b:{correct:false,attempts:1},a:{correct:true,attempts:1}})],['revision',JSON.stringify({schema:1,records:{b:record(false),a:record(true)}})],['mission',JSON.stringify({...mission,done:['b','a']})],['points',JSON.stringify({schema:1,days:[day]})],['checkpoint',JSON.stringify(after)]];
 const validate=(e,s)=>validateMarkEntries(e,s,{keys,bank:qs,items,pack:edition,correctAnswer:(_q,a)=>a==='2',now});
 const fixture=(failKey=null)=>{const m=new Map(Object.entries(prior));return {m,s:{getItem:k=>m.get(k)??null,setItem(k,v){if(k===failKey)throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)}}};
 test(edition+' accepts reverse-bank-order marks, awards mission points and restores checkpoint',()=>{
  const {m,s}=fixture();
  assert.deepEqual(commitMark(s,'journal',keys,entries,validate),{accepted:true,complete:true});
  assert.equal(JSON.parse(m.get('history')).a.attempts,1);
  assert.deepEqual(JSON.parse(m.get('points')).days,[day]);
  assert.equal(restorePractice(m.get('checkpoint'),qs,edition,now).marked,true);
 });
 test(edition+' saves ordinary practice and repeated correct answer without changing schedule',()=>{
  const {m,s}=fixture(),ordinary={...before,mode:'practice'};
  m.set('checkpoint',JSON.stringify(ordinary));
  const first=entries.filter(([key])=>key!=='mission'&&key!=='points').map(([key,value])=>[key,key==='checkpoint'?JSON.stringify({...after,mode:'practice'}):value]);
  assert.deepEqual(commitMark(s,'journal',keys,first,validate),{accepted:true,complete:true});
  const schedule=m.get('revision');
  m.set('checkpoint',JSON.stringify(ordinary));
  const repeat=first.map(([key,value])=>[key,key==='history'?JSON.stringify({b:{correct:false,attempts:1},a:{correct:true,attempts:2}}):value]);
  assert.deepEqual(commitMark(s,'journal',keys,repeat,validate),{accepted:true,complete:true});
  assert.equal(JSON.parse(m.get('history')).a.attempts,2);assert.equal(m.get('revision'),schedule);assert.deepEqual(JSON.parse(m.get('points')).days,[]);
 });
 test(edition+' recovers reverse-order journal at every interrupted destination',()=>{
  for(const key of keys){const {m,s}=fixture(key);assert.deepEqual(commitMark(s,'journal',keys,entries,validate),{accepted:true,complete:false});s.setItem=(k,v)=>m.set(k,v);assert.equal(recoverMarkJournal(s,'journal',keys,validate),'replayed');for(const [k,v] of entries)assert.equal(m.get(k),v);assert.equal(recoverMarkJournal(s,'journal',keys,validate),'clean')}
 });
 test(edition+' rejects changed values, extra fields, and reordered arrays without writing',()=>{
  for(const mutate of [
   e=>{const r=JSON.parse(e[1][1]);r.records.b.correct=true;e[1][1]=JSON.stringify(r)},
   e=>{const r=JSON.parse(e[1][1]);r.records.a.extra=true;e[1][1]=JSON.stringify(r)},
   e=>{const r=JSON.parse(e[4][1]);r.queue.reverse();e[4][1]=JSON.stringify(r)},
   e=>{const r=JSON.parse(e[0][1]);r.b.attempts=2;e[0][1]=JSON.stringify(r)},
  ]){
   const {m,s}=fixture(),bad=entries.map(e=>[...e]);mutate(bad);
   assert.deepEqual(commitMark(s,'journal',keys,bad,validate),{accepted:false,complete:false});assert.deepEqual([...m],Object.entries(prior));
  }
 });
}
