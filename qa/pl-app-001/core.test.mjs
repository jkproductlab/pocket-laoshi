import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FIXTURES} from './fixtures.mjs';
import {EDITION} from './edition.mjs';
import {LIMITS,mark,createSession,restoreSession,migrateV2Session,saveSession,isLocalQaEnabled} from './core.mjs';

const items=FIXTURES.families.flatMap(f=>f.items.slice(0,4)).slice(0,8);
const make=()=>createSession({edition:EDITION.code,fixtureVersion:FIXTURES.fixtureVersion,items});
const restore=s=>restoreSession(s,{edition:EDITION.code,fixtureVersion:FIXTURES.fixtureVersion,items});

test('fixture boundary: pinned, formative, quarantined absent',()=>{
  assert.equal(FIXTURES.edition,EDITION.code);
  assert.equal(FIXTURES.sourceCoreCommit,'7005d818b735564596b974e22587c7209961565f');
  assert.equal(FIXTURES.clientVisibleAnswers,true);assert.equal(FIXTURES.secureExam,false);
  assert.equal(FIXTURES.families.length,2);
  for(const f of FIXTURES.families){assert.equal(f.items.length,12);assert.match(f.registry.sourceHash,/^[0-9a-f]{64}$/);}
  assert.ok(!JSON.stringify(FIXTURES).includes('"familyId":"sg-p6-na2-mcq-core"'));
  if(EDITION.code==='sg')assert.equal(FIXTURES.diagnostics.length,5);else assert.equal(FIXTURES.diagnostics.length,0);
});
test('all fixture answers mark correct and neighbouring integer incorrect',()=>{
  for(const f of FIXTURES.families)for(const item of f.items){
    assert.equal(mark(item.privateItem,'numeric',item.privateItem.answer),'correct');
    assert.equal(mark(item.privateItem,'numeric',String(BigInt(item.privateItem.answer)+1n)),'incorrect');
  }
  for(const item of FIXTURES.diagnostics){
    assert.equal(mark(item.privateItem,'single-select',item.privateItem.answer),'correct');
    assert.equal(mark(item.privateItem,'single-select','not-an-option'),'invalid');
  }
});
test('four outcomes distinct; oversized spaces invalid and round-trip',()=>{
  const s=make(),id=items[0].publicItem.itemId;
  assert.equal(s.attempt(id,'').result,'blank');
  assert.equal(s.attempt(id,'12.0').result,'invalid');
  assert.equal(s.attempt(id,' '.repeat(257)).result,'invalid');
  assert.equal(s.attempt(id,' '.repeat(256)).result,'blank');
  assert.equal(s.attempt(id,items[0].privateItem.answer).result,'correct');
  const r=restore(s.serialize());
  assert.deepEqual(r.entries[0].attempts.map(a=>a.result),['blank','invalid','invalid','blank','correct']);
  assert.equal(mark(items[0].privateItem,'numeric','\t'.repeat(300)),'invalid');
});
test('aggregate budget rejects mutation atomically at realistic maximum pressure',()=>{
  const many=Array.from({length:64},(_,i)=>({publicItem:{...items[i%items.length].publicItem,itemId:'qa-item-'+i},
    privateItem:items[i%items.length].privateItem}));
  const s=createSession({edition:EDITION.code,fixtureVersion:1,items:many});
  let rejected=null;
  outer:for(const e of s.entries)for(let i=0;i<LIMITS.maxAttemptsPerItem;i++){
    const before=s.revision,beforeAttempts=e.attempts.length;
    try{s.attempt(e.publicItem.itemId,'9'.repeat(256),{working:'w'.repeat(10000)});}
    catch(err){rejected=err;assert.equal(s.revision,before);assert.equal(e.attempts.length,beforeAttempts);break outer;}
  }
  assert.equal(rejected?.code,'serialized-budget-exceeded');
  assert.ok(s.serialize().length<=LIMITS.maxSerializedChars);
  const r=restoreSession(s.serialize(),{edition:EDITION.code,fixtureVersion:1,items:many});
  assert.equal(r.revision,s.revision);
});
test('restore recomputes and rejects tamper, extra keys, wrong version/edition',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,'999999');
  const p=JSON.parse(s.serialize());p.entries[0].attempts[0].result='correct';
  assert.throws(()=>restore(JSON.stringify(p)),/does not recompute/);
  const q=JSON.parse(s.serialize());q.extra=true;assert.throws(()=>restore(JSON.stringify(q)),/unknown key/);
  const v=JSON.parse(s.serialize());v.sessionVersion=2;assert.throws(()=>restore(JSON.stringify(v)),/explicit migration/);
  assert.throws(()=>restoreSession(s.serialize(),{edition:EDITION.code==='sg'?'th':'sg',fixtureVersion:1,items}),/mismatch/);
});
test('explicit v2 migration copies valid data and rejects oversized-space history',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,items[0].privateItem.answer);
  const v2=JSON.stringify({adapterVersion:2,entries:JSON.parse(s.serialize()).entries});
  const m=migrateV2Session(v2,{edition:EDITION.code,fixtureVersion:1,items});
  assert.equal(m.entries[0].attempts[0].result,'correct');assert.ok(m.serialize().length<=LIMITS.maxSerializedChars);
  const bad=JSON.parse(v2);bad.entries[0].attempts=[{input:' '.repeat(257),inputKind:'string',result:'blank'}];
  assert.throws(()=>migrateV2Session(JSON.stringify(bad),{edition:EDITION.code,fixtureVersion:1,items}),/malformed/);
});
test('quota/conflict save is recoverable and does not delete previous value',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,'1');
  const store={v:'previous',getItem(){return this.v;},setItem(){throw Error('QuotaExceededError');}};
  const r=saveSession(store,'qa',s);assert.equal(r.ok,false);assert.equal(r.recoverable,true);
  assert.equal(store.v,'previous');assert.ok(r.snapshot.length>0);
  const mem={v:null,getItem(){return this.v;},setItem(k,v){this.v=v;}};
  assert.equal(saveSession(mem,'qa',s,{expectedRevision:undefined}).ok,true);
  const conflict=saveSession(mem,'qa',s,{expectedRevision:999});
  assert.equal(conflict.code,'storage-conflict');assert.equal(mem.v,s.serialize());
});
test('local gate and static isolation boundaries',()=>{
  assert.equal(isLocalQaEnabled({hostname:'localhost',protocol:'http:',search:'?qa=pl-app-001'}),true);
  assert.equal(isLocalQaEnabled({hostname:'example.com',protocol:'https:',search:'?qa=pl-app-001'}),false);
  assert.equal(isLocalQaEnabled({hostname:'localhost',protocol:'http:',search:''}),false);
  const app=fs.readFileSync(new URL('./app.mjs',import.meta.url),'utf8');
  const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
  for(const banned of ['serviceWorker','fetch(','pocket-laoshi-sg-v2','pocket-laoshi-th-v1','XMLHttpRequest'])
    assert.ok(!app.includes(banned),banned);
  assert.ok(app.includes('pocket-laoshi-qa-pl-app-001-v3:'));
  assert.ok(!html.includes('manifest'));
});
test('revision queue has no diagnosis/mastery inference',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,'999999');s.attempt(items[1].publicItem.itemId,'');
  const q=s.revisionQueue();assert.equal(q.length,2);assert.ok(q.every(x=>x.diagnosis===null));
});
