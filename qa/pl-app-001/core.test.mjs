import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FIXTURES} from './fixtures.mjs';
import {EDITION} from './edition.mjs';
import {LIMITS,SESSION_VERSION,mark,createSession,restoreSession,migrateV2Session,migrateV3Session,
  saveSession,resetSession,allowedSelections,selectionItems,isLocalQaEnabled} from './core.mjs';

const MIXED={kind:'mixed',familyId:null};
const items=selectionItems(FIXTURES,MIXED);
const allowed=allowedSelections(FIXTURES);
let seq=0;
const make=(over={})=>createSession({edition:EDITION.code,fixtureVersion:FIXTURES.fixtureVersion,
  items,selection:MIXED,sessionId:'qa-test-session-'+(++seq),...over});
const restore=s=>restoreSession(s,{edition:EDITION.code,fixtureVersion:FIXTURES.fixtureVersion,items,allowedSelections:allowed});
const memStore=(initial=null)=>({v:initial,getItem(){return this.v;},
  setItem(k,v){this.v=v;},removeItem(){this.v=null;}});

test('fixture boundary: pinned, formative, quarantined absent',()=>{
  assert.equal(FIXTURES.edition,EDITION.code);
  assert.equal(FIXTURES.sourceCoreCommit,'7005d818b735564596b974e22587c7209961565f');
  assert.equal(FIXTURES.clientVisibleAnswers,true);assert.equal(FIXTURES.secureExam,false);
  assert.equal(FIXTURES.families.length,2);
  for(const f of FIXTURES.families){assert.equal(f.items.length,12);assert.match(f.registry.sourceHash,/^[0-9a-f]{64}$/);}
  assert.ok(!JSON.stringify(FIXTURES).includes('"familyId":"sg-p6-na2-mcq-core"'));
  if(EDITION.code==='sg')assert.equal(FIXTURES.diagnostics.length,5);else assert.equal(FIXTURES.diagnostics.length,0);
  assert.equal(SESSION_VERSION,4);
});
test('all fixture answers mark correct and neighbouring integer incorrect',()=>{
  for(const f of FIXTURES.families)for(const item of f.items){
    assert.equal(item.publicItem.format,'numeric');
    assert.equal(mark(item.privateItem,'numeric',item.privateItem.answer),'correct');
    assert.equal(mark(item.privateItem,'numeric',String(BigInt(item.privateItem.answer)+1n)),'incorrect');
  }
  for(const item of FIXTURES.diagnostics){
    assert.equal(mark(item.privateItem,'single-select',item.privateItem.answer),'correct');
    assert.equal(mark(item.privateItem,'single-select','not-an-option'),'invalid');
  }
});
test('four submitted outcomes distinct from unattempted; oversized spaces invalid and round-trip',()=>{
  const s=make(),id=items[0].publicItem.itemId;
  assert.equal(s.outcomes()[0],'unattempted');
  assert.equal(s.attempt(id,'').result,'blank');
  assert.equal(s.outcomes()[0],'blank');assert.equal(s.outcomes()[1],'unattempted');
  assert.equal(s.attempt(id,'12.0').result,'invalid');
  assert.equal(s.attempt(id,' '.repeat(257)).result,'invalid');
  assert.equal(s.attempt(id,' '.repeat(256)).result,'blank');
  assert.equal(s.attempt(id,items[0].privateItem.answer).result,'correct');
  const r=restore(s.serialize());
  assert.deepEqual(r.entries[0].attempts.map(a=>a.result),['blank','invalid','invalid','blank','correct']);
  assert.equal(r.sessionId,s.sessionId);assert.equal(r.revision,5);
  assert.equal(mark(items[0].privateItem,'numeric','\t'.repeat(300)),'invalid');
});
test('position and per-item drafts round-trip exactly (pause/reload)',()=>{
  const s=make();
  s.attempt(items[0].publicItem.itemId,'999999');
  s.setDraft(items[2].publicItem.itemId,'42','draft working, manual review');
  s.setDraft(items[3].publicItem.itemId,'','only working');
  s.setPosition({screen:'quiz',view:'revision',queue:[items[0].publicItem.itemId],cursor:0,index:0});
  const r=restore(s.serialize());
  assert.deepEqual(r.position,s.position);
  assert.equal(r.drafts[items[2].publicItem.itemId].answer,'42');
  assert.equal(r.drafts[items[2].publicItem.itemId].status,'synthetic-draft-manual-review');
  assert.equal(r.drafts[items[3].publicItem.itemId].working,'only working');
  // Submitting clears only that item draft; other drafts survive.
  r.attempt(items[2].publicItem.itemId,'1',{working:'submitted'});
  assert.equal(r.drafts[items[2].publicItem.itemId],undefined);
  assert.ok(r.drafts[items[3].publicItem.itemId]);
  assert.equal(r.entries[2].attempts.at(-1).workingStatus,'manual-review');
});
test('aggregate budget rejects mutation atomically at realistic maximum pressure',()=>{
  const many=Array.from({length:64},(_,i)=>({publicItem:{...items[i%items.length].publicItem,itemId:'qa-item-'+i},
    privateItem:items[i%items.length].privateItem}));
  const custom={kind:'custom',familyId:null};
  const s=createSession({edition:EDITION.code,fixtureVersion:1,items:many,selection:custom,sessionId:'qa-budget-session'});
  let rejected=null;
  outer:for(const e of s.entries)for(let i=0;i<LIMITS.maxAttemptsPerItem;i++){
    const before=s.revision,beforeAttempts=e.attempts.length;
    try{s.attempt(e.publicItem.itemId,'9'.repeat(256),{working:'w'.repeat(10000)});}
    catch(err){rejected=err;assert.equal(s.revision,before);assert.equal(e.attempts.length,beforeAttempts);break outer;}
  }
  assert.equal(rejected?.code,'serialized-budget-exceeded');
  assert.ok(s.serialize().length<=LIMITS.maxSerializedChars);
  const r=restoreSession(s.serialize(),{edition:EDITION.code,fixtureVersion:1,items:many,
    allowedSelections:[{...custom,itemIds:many.map(i=>i.publicItem.itemId)}]});
  assert.equal(r.revision,s.revision);
  // Draft mutation is budget-checked atomically too.
  const d=make();d.setDraft(items[0].publicItem.itemId,'1','w'.repeat(10000));
  assert.throws(()=>d.setDraft(items[0].publicItem.itemId,'1','w'.repeat(10001)),/draft/);
  assert.equal(d.drafts[items[0].publicItem.itemId].working.length,10000);
});
test('restore restricts to allowlisted numeric selection, explicit practice mode, pinned edition',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,'999999');
  const good=s.serialize();
  const tamper=fn=>{const p=JSON.parse(good);fn(p);return JSON.stringify(p);};
  assert.throws(()=>restore(tamper(p=>{p.entries[0].attempts[0].result='correct';})),/does not recompute/);
  assert.throws(()=>restore(tamper(p=>{p.extra=true;})),/unknown key/);
  assert.throws(()=>restore(tamper(p=>{p.sessionVersion=2;})),/explicit migration/);
  assert.throws(()=>restore(tamper(p=>{p.mode='diagnostic';})),/only explicit practice/);
  assert.throws(()=>restore(tamper(p=>{p.selection={kind:'diagnostic',familyId:null};})),/allowlisted/);
  assert.throws(()=>restore(tamper(p=>{p.selection={kind:'family',familyId:FIXTURES.families[0].familyId};})),/allowlisted/);
  assert.throws(()=>restore(tamper(p=>{p.entries=p.entries.slice(0,4);p.revision=1;})),/allowlisted|mismatch/);
  assert.throws(()=>restore(tamper(p=>{p.entries.reverse();})),/allowlisted|mismatch/);
  assert.throws(()=>restoreSession(good,{edition:EDITION.code==='sg'?'th':'sg',fixtureVersion:1,items,allowedSelections:allowed}),/mismatch/);
  assert.throws(()=>restoreSession(good,{edition:EDITION.code,fixtureVersion:99,items,allowedSelections:allowed}),/mismatch/);
  // R8/diagnostic items can never be a practice session or a restored session.
  if(FIXTURES.diagnostics.length){
    assert.throws(()=>createSession({edition:EDITION.code,fixtureVersion:1,items:FIXTURES.diagnostics,
      selection:MIXED,sessionId:'qa-r8-practice'}),/numeric fixture items only/);
    const diag=createSession({edition:EDITION.code,fixtureVersion:1,items:FIXTURES.diagnostics,
      mode:'diagnostic',selection:{kind:'diagnostic',familyId:null},sessionId:'qa-r8-diag'});
    diag.attempt(FIXTURES.diagnostics[0].publicItem.itemId,'not-an-option');
    assert.deepEqual(diag.revisionQueue(),[]);
    assert.throws(()=>diag.serialize(),/never serialized/);
    const store=memStore('practice-snapshot');
    const r=saveSession(store,'qa',diag,{expectedSnapshot:'practice-snapshot',replaceConfirmed:true});
    assert.equal(r.ok,false);assert.equal(r.code,'diagnostic-not-persistable');
    assert.equal(store.v,'practice-snapshot');
  }
});
test('revision invariants: equals attempts, MAX_SAFE_INTEGER rejected at restore and mutation',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,'1');
  const p=JSON.parse(s.serialize());
  for(const bad of [Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER-1,2,0,-1,1.5,'1']){
    const q={...p,revision:bad};
    assert.throws(()=>restore(JSON.stringify(q)),/revision|ambiguous/,String(bad));
  }
  const ceiling=make();ceiling.revision=Number.MAX_SAFE_INTEGER;
  assert.throws(()=>ceiling.attempt(items[0].publicItem.itemId,'1'),/revision ceiling/);
  assert.equal(ceiling.entries[0].attempts.length,0);
});
test('explicit v2 migration uses actual v2 schema, budget before usable state, rejects ambiguous history',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,items[0].privateItem.answer);
  // Actual PL-CORE-001 adapter v2 serialize() shape: adapterVersion + entries,
  // attempts exactly {input,inputKind,result}. No edition/revision/working.
  const v2=JSON.stringify({adapterVersion:2,entries:JSON.parse(s.serialize()).entries.map(e=>({
    publicItem:e.publicItem,attempts:e.attempts.map(({input,inputKind,result})=>({input,inputKind,result}))}))});
  const m=migrateV2Session(v2,{edition:EDITION.code,fixtureVersion:1,items,selection:MIXED,
    sessionId:'qa-v2-migrated',allowedSelections:allowed});
  assert.equal(m.entries[0].attempts[0].result,'correct');assert.equal(m.revision,1);
  assert.equal(m.position.index,1); // deterministic: first unattempted
  assert.ok(m.serialize().length<=LIMITS.maxSerializedChars);
  const badSpace=JSON.parse(v2);
  badSpace.entries[0].attempts=[{input:' '.repeat(257),inputKind:'string',result:'blank'}];
  assert.throws(()=>migrateV2Session(JSON.stringify(badSpace),
    {edition:EDITION.code,fixtureVersion:1,items,selection:MIXED,allowedSelections:allowed}),/malformed/);
  const withWorking=JSON.parse(v2);
  withWorking.entries[0].attempts[0].workingDigest=null;withWorking.entries[0].attempts[0].workingStatus='none';
  assert.throws(()=>migrateV2Session(JSON.stringify(withWorking),
    {edition:EDITION.code,fixtureVersion:1,items,selection:MIXED,allowedSelections:allowed}),/ambiguous/);
  const subset=JSON.parse(v2);subset.entries=subset.entries.slice(0,4);
  assert.throws(()=>migrateV2Session(JSON.stringify(subset),
    {edition:EDITION.code,fixtureVersion:1,items,selection:MIXED,allowedSelections:allowed}),/allowlisted|mismatch/);
  const extra=JSON.parse(v2);extra.edition=EDITION.code;
  assert.throws(()=>migrateV2Session(JSON.stringify(extra),
    {edition:EDITION.code,fixtureVersion:1,items,selection:MIXED,allowedSelections:allowed}),/unknown key/);
  // Oversized aggregate: valid per-attempt history whose v4 snapshot exceeds
  // the budget must be rejected, not truncated into a usable session.
  const many=Array.from({length:64},(_,i)=>({publicItem:{...items[i%items.length].publicItem,itemId:'qa-item-'+i},
    privateItem:items[i%items.length].privateItem}));
  const big={adapterVersion:2,entries:many.map(i=>({publicItem:i.publicItem,
    attempts:Array.from({length:20},()=>({input:'9'.repeat(256),inputKind:'string',result:'incorrect'}))}))};
  assert.throws(()=>migrateV2Session(JSON.stringify(big),
    {edition:EDITION.code,fixtureVersion:1,items:many,selection:{kind:'custom',familyId:null},
     allowedSelections:[{kind:'custom',familyId:null,itemIds:many.map(i=>i.publicItem.itemId)}]}),
    /aggregate budget/);
});
test('explicit v3 migration: allowlisted only, revision checked, R8/subset rejected',()=>{
  const s=make();s.attempt(items[0].publicItem.itemId,'999999');
  const v4=JSON.parse(s.serialize());
  const v3=JSON.stringify({sessionVersion:3,edition:EDITION.code,fixtureVersion:1,
    revision:1,entries:v4.entries});
  const m=migrateV3Session(v3,{edition:EDITION.code,fixtureVersion:1,fixtures:FIXTURES,sessionId:'qa-v3-migrated'});
  assert.equal(m.revision,1);assert.equal(m.entries[0].attempts[0].result,'incorrect');
  assert.equal(m.position.index,1);
  const badRevision=JSON.parse(v3);badRevision.revision=Number.MAX_SAFE_INTEGER;
  assert.throws(()=>migrateV3Session(JSON.stringify(badRevision),
    {edition:EDITION.code,fixtureVersion:1,fixtures:FIXTURES}),/revision|ambiguous/);
  const subset=JSON.parse(v3);subset.entries=subset.entries.slice(0,1);
  assert.throws(()=>migrateV3Session(JSON.stringify(subset),
    {edition:EDITION.code,fixtureVersion:1,fixtures:FIXTURES}),/allowlisted/);
  if(FIXTURES.diagnostics.length){
    const r8=JSON.stringify({sessionVersion:3,edition:EDITION.code,fixtureVersion:1,revision:0,
      entries:FIXTURES.diagnostics.map(i=>({publicItem:i.publicItem,attempts:[]}))});
    assert.throws(()=>migrateV3Session(r8,{edition:EDITION.code,fixtureVersion:1,fixtures:FIXTURES}),/allowlisted/);
  }
});
test('save is exact-snapshot CAS: stale, deleted, equal-revision distinct, readback, quota',()=>{
  const a=make();a.attempt(items[0].publicItem.itemId,'1');
  const store=memStore();
  assert.equal(saveSession(store,'qa',a).code,'expected-snapshot-required');
  assert.equal(store.v,null);
  const first=saveSession(store,'qa',a,{expectedSnapshot:null});
  assert.equal(first.ok,true);
  // Stale tab: expected snapshot no longer current.
  const b=restore(store.v);b.attempt(items[1].publicItem.itemId,'2');
  assert.equal(saveSession(store,'qa',b,{expectedSnapshot:first.snapshot}).ok,true);
  a.attempt(items[1].publicItem.itemId,'3');
  const stale=saveSession(store,'qa',a,{expectedSnapshot:first.snapshot});
  assert.equal(stale.code,'storage-conflict');assert.equal(store.v,b.serialize());
  // Deleted storage is a conflict, never silently recreated.
  const deleted=memStore(null);
  const del=saveSession(deleted,'qa',a,{expectedSnapshot:first.snapshot});
  assert.equal(del.code,'storage-conflict');assert.equal(del.observed,null);assert.equal(deleted.v,null);
  // Equal revision, distinct session: exact snapshot differs -> conflict;
  // and even with the current snapshot, replacing another session needs
  // explicit replaceConfirmed.
  const c=make();c.attempt(items[0].publicItem.itemId,'1');
  assert.equal(c.revision,1);
  const other=memStore();const d=make();d.attempt(items[0].publicItem.itemId,'2');
  saveSession(other,'qa',d,{expectedSnapshot:null});
  assert.equal(saveSession(other,'qa',c,{expectedSnapshot:other.v}).code,'storage-conflict');
  assert.equal(saveSession(other,'qa',c,{expectedSnapshot:other.v,replaceConfirmed:true}).ok,true);
  // Quota: previous value preserved, snapshot recoverable.
  const quota={v:'previous',getItem(){return this.v;},setItem(){throw Error('QuotaExceededError');}};
  const qr=saveSession(quota,'qa',a,{expectedSnapshot:'previous',replaceConfirmed:true});
  assert.equal(qr.ok,false);assert.equal(qr.recoverable,true);assert.equal(quota.v,'previous');
  assert.ok(qr.snapshot.length>0);
  // Readback mismatch: reported, observed value left untouched.
  const lying={v:null,getItem(){return this.v;},setItem(){this.v='something-else';}};
  const lr=saveSession(lying,'qa',a,{expectedSnapshot:null});
  assert.equal(lr.code,'storage-readback-mismatch');assert.equal(lying.v,'something-else');
  // getItem throwing: unavailable, nothing written.
  const down={getItem(){throw Error('denied');},setItem(){throw Error('must not write');}};
  assert.equal(saveSession(down,'qa',a,{expectedSnapshot:null}).code,'storage-unavailable');
});
test('reset is exact-snapshot CAS with verified readback; failure is not success',()=>{
  const s=make();const store=memStore();
  const saved=saveSession(store,'qa',s,{expectedSnapshot:null});
  assert.equal(resetSession(store,'qa',{expectedSnapshot:'stale'}).code,'storage-conflict');
  assert.equal(store.v,saved.snapshot);
  assert.equal(resetSession(store,'qa',{expectedSnapshot:saved.snapshot}).ok,true);
  assert.equal(store.v,null);
  assert.deepEqual(resetSession(store,'qa',{expectedSnapshot:null}),{ok:true,alreadyAbsent:true});
  const stuck={v:'x',getItem(){return this.v;},removeItem(){/* silently keeps value */}};
  const fail=resetSession(stuck,'qa',{expectedSnapshot:'x'});
  assert.equal(fail.ok,false);assert.equal(fail.code,'storage-readback-mismatch');assert.equal(stuck.v,'x');
  const throwing={v:'x',getItem(){return this.v;},removeItem(){throw Error('denied');}};
  assert.equal(resetSession(throwing,'qa',{expectedSnapshot:'x'}).ok,false);
});
test('revision queue preserves identity/history and has no diagnosis/mastery inference',()=>{
  const s=make();
  s.attempt(items[0].publicItem.itemId,'999999');s.attempt(items[1].publicItem.itemId,'');
  const q=s.revisionQueue();assert.equal(q.length,2);assert.ok(q.every(x=>x.diagnosis===null));
  // Revision retry appends to the same session/entry; unattempted excluded.
  s.setPosition({screen:'quiz',view:'revision',queue:q.map(x=>x.itemId),cursor:0,index:0});
  s.attempt(items[0].publicItem.itemId,items[0].privateItem.answer);
  assert.equal(s.entries[0].attempts.length,2);
  assert.deepEqual(s.revisionQueue().map(x=>x.itemId),[items[1].publicItem.itemId]);
  assert.equal(restore(s.serialize()).sessionId,s.sessionId);
});
test('local gate, static isolation and packaging exclusion boundaries',()=>{
  assert.equal(isLocalQaEnabled({hostname:'localhost',protocol:'http:',search:'?qa=pl-app-001'}),true);
  assert.equal(isLocalQaEnabled({hostname:'example.com',protocol:'https:',search:'?qa=pl-app-001'}),false);
  assert.equal(isLocalQaEnabled({hostname:'localhost',protocol:'http:',search:''}),false);
  const app=fs.readFileSync(new URL('./app.mjs',import.meta.url),'utf8');
  const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
  for(const banned of ['serviceWorker','fetch(','pocket-laoshi-sg-v2','pocket-laoshi-th-v1','XMLHttpRequest'])
    assert.ok(!app.includes(banned),banned);
  assert.ok(!html.includes('manifest'));
  // Concrete packaging exclusion, checked when run inside the candidate repo:
  // Jekyll/GitHub Pages exclude + git-archive export-ignore + no deploy
  // workflow + service worker never caches QA assets.
  const root=new URL('../../',import.meta.url);
  if(fs.existsSync(new URL('.github/workflows/test.yml',root))){
    const config=fs.readFileSync(new URL('_config.yml',root),'utf8');
    assert.match(config,/exclude:[\s\S]*qa\/pl-app-001/);
    const attrs=fs.readFileSync(new URL('.gitattributes',root),'utf8');
    assert.match(attrs,/qa\/pl-app-001\/\*\* export-ignore/);
    const workflow=fs.readFileSync(new URL('.github/workflows/test.yml',root),'utf8');
    for(const banned of ['deploy','upload-pages','upload-artifact','actions/deploy-pages'])
      assert.ok(!workflow.includes(banned),banned);
    const sw=fs.readFileSync(new URL('sw.js',root),'utf8');
    assert.ok(!sw.includes('pl-app-001')&&!sw.includes('qa/'));
  }
});
