// PL-APP-002 TH integration tests (core + static app-flow wiring).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {POOL} from '../../th/preview/pl-app-002-pool.mjs';
import {ADAPTER,QA_INK_PREFIX,attempt,createSession,feedbackFor,hintFor,
  isQaInkKey,mark,moveTo,normalizeInput,normalizePreviewPath,poolItems,
  poolStats,qaInkKey,qaInkPrefix,qaStorageKey,replayMatches,
  resetSession,restoreSession,revisionItemIds,saveSession,serializeSession,
  sessionItemIds,sessionSummary,setDraft,setPaused,showHint,validatePool}
  from '../../th/preview/pl-app-002-core.mjs';

const items=poolItems(POOL);
const memStorage=()=>{const map=new Map();return{map,
  getItem:k=>map.has(k)?map.get(k):null,
  setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};};

test('pool: full eligible TH families pinned to PL-CORE-001 7005d818',()=>{
  assert.equal(validatePool(POOL),POOL);
  const stats=poolStats(POOL);
  assert.deepEqual(stats.families.map(f=>[f.familyId,f.items]),
    [['th-p3-money',200],['th-p3-time-core',200]]);
  assert.equal(stats.totalItems,400);
  assert.equal(ADAPTER.sourceCoreCommit,'7005d818b735564596b974e22587c7209961565f');
  assert.equal(ADAPTER.engineAdapterVersion,2);
  for(const item of items.values()){
    assert.match(item.stem,/[\u0e00-\u0e7f]/); // Thai stem
    assert.match(item.answer,/^\d+$/);
  }
  const tampered=JSON.parse(JSON.stringify(POOL));
  tampered.families[0].items.pop();
  assert.throws(()=>validatePool(tampered),/family mismatch/);
  const wrongPin=JSON.parse(JSON.stringify(POOL));
  wrongPin.sourceCoreCommit='0'.repeat(40);
  assert.throws(()=>validatePool(wrongPin),/pinned/);
});

test('rotation: deterministic replay, seed variation beyond fixed subset, mixed interleave',()=>{
  const a=sessionItemIds(POOL,{seed:'qa-th-1',selection:'mixed',count:10});
  assert.deepEqual(a,sessionItemIds(POOL,{seed:'qa-th-1',selection:'mixed',count:10}));
  assert.equal(new Set(a).size,10);
  // Mixed alternates money/time.
  a.forEach((id,i)=>assert.equal(items.get(id).topic,i%2===0?'money':'time'));
  // Different seeds rotate to (mostly) different items; union over seeds
  // covers far beyond any first-8/first-12 fixture subset.
  const union=new Set();
  for(let s=0;s<80;s++)
    for(const id of sessionItemIds(POOL,{seed:'seed-'+s,selection:'mixed',count:10}))union.add(id);
  assert.ok(union.size>300,'seed union coverage '+union.size);
  const first12=new Set(POOL.families.flatMap(f=>f.items.slice(0,12).map(r=>r[1])));
  assert.ok([...union].some(id=>!first12.has(id)));
  // Family-only selections stay in family; count bounds enforced.
  for(const id of sessionItemIds(POOL,{seed:'x',selection:'th-p3-time-core',count:40}))
    assert.equal(items.get(id).topic,'time');
  assert.throws(()=>sessionItemIds(POOL,{seed:'x',count:3}),/count/);
  assert.throws(()=>sessionItemIds(POOL,{seed:' ',count:10}),/seed/);
  assert.throws(()=>sessionItemIds(POOL,{seed:'x',selection:'sg',count:10}),/selection/);
});

test('marking/feedback/hints deterministic, Thai digits + units, blank vs invalid',()=>{
  const item=[...items.values()].find(i=>i.topic==='money');
  assert.equal(mark(item,item.answer),'correct');
  assert.equal(mark(item,item.answer+' บาท'),'correct');
  const thaiDigits=item.answer.replace(/\d/g,d=>'๐๑๒๓๔๕๖๗๘๙'[Number(d)]);
  assert.equal(mark(item,thaiDigits),'correct');
  assert.equal(mark(item,String(Number(item.answer)+1)),'incorrect');
  assert.equal(mark(item,''),'blank');
  assert.equal(mark(item,'  '),'blank');
  assert.equal(mark(item,'1.5'),'invalid');
  assert.equal(mark(item,'abc'),'invalid');
  assert.equal(mark(item,'9'.repeat(65)),'invalid');
  assert.deepEqual(normalizeInput('1,000'),{kind:'number',value:1000n});
  assert.match(feedbackFor(item,'correct','th'),/ถูกต้อง/);
  assert.ok(feedbackFor(item,'incorrect','th').includes(item.solution));
  assert.ok(!feedbackFor(item,'blank','th').includes(item.solution));
  assert.equal(hintFor(item,'th'),item.hint);
  assert.match(feedbackFor(item,'correct','en'),/Correct/);
});

test('session: attempt/draft/hint/pause/revision/summary preserve identity',()=>{
  let s=createSession(POOL,{seed:'qa-th-1',selection:'mixed',count:10});
  assert.ok(replayMatches(POOL,s));
  const [first,second]=s.itemIds;
  s=setDraft(s,first,'123');s=showHint(s,first);
  let r=attempt(POOL,s,first,items.get(first).answer);s=r.state;
  assert.equal(r.result,'correct');
  r=attempt(POOL,s,second,'999999');s=r.state;
  assert.equal(r.result,'incorrect');
  assert.deepEqual(revisionItemIds(s),[second]);
  assert.deepEqual(sessionSummary(s),
    {total:10,answered:2,correct:1,unanswered:8,revision:1,attempts:2});
  assert.equal(s.revision,2);
  const paused=setPaused(s,true);
  assert.throws(()=>attempt(POOL,paused,second,'1'),/paused/);
  const moved=moveTo(setPaused(paused,false),3,'revision');
  assert.equal(moved.index,3);assert.equal(moved.sessionId,s.sessionId);
  assert.throws(()=>attempt(POOL,s,'th-p3-money@v1:nope','1'),/not in session/);
});

test('persistence: isolated QA slot, CAS save/reset, restore replay, no migration',()=>{
  const key=qaStorageKey('/th/preview/index.html');
  assert.equal(key,'pocket-laoshi-qa-pl-app-002-th-v1@/th/preview');
  assert.ok(!key.includes('th-v2-draft-progress'));
  assert.equal(QA_INK_PREFIX,'pocket-laoshi-qa-pl-app-002-th-ink');
  const storage=memStorage();
  // Learner-like keys present must remain untouched.
  storage.setItem('pocket-laoshi-th-v2-draft-progress','{"learner":true}');
  let s=createSession(POOL,{seed:'qa-th-9',selection:'mixed',count:10});
  s=attempt(POOL,s,s.itemIds[0],items.get(s.itemIds[0]).answer).state;
  s=moveTo(setDraft(s,s.itemIds[1],'77'),1);
  const saved=saveSession(storage,key,POOL,s,null);
  assert.equal(saved.ok,true);
  assert.deepEqual(restoreSession(POOL,storage.getItem(key)),s);
  // Stale-tab CAS conflict leaves stored value untouched.
  const other=createSession(POOL,{seed:'other',selection:'mixed',count:10});
  const conflict=saveSession(storage,key,POOL,other,null);
  assert.equal(conflict.ok,false);assert.equal(conflict.reason,'conflict');
  assert.equal(storage.getItem(key),saved.raw);
  // Tampered identities / foreign version rejected, never migrated.
  const tampered=JSON.parse(saved.raw);tampered.itemIds[0]=tampered.itemIds[1];
  assert.throws(()=>restoreSession(POOL,JSON.stringify(tampered)),/replay|sessionId/);
  const foreign=JSON.parse(saved.raw);foreign.version=99;
  assert.throws(()=>restoreSession(POOL,JSON.stringify(foreign)),/no migration/);
  const regraded=JSON.parse(saved.raw);
  regraded.attempts[regraded.itemIds[0]][0].result='incorrect';
  assert.throws(()=>restoreSession(POOL,JSON.stringify(regraded)),/re-mark/);
  // Reset CAS + learner key untouched.
  assert.equal(resetSession(storage,key,null).ok,false);
  assert.equal(resetSession(storage,key,saved.raw).ok,true);
  assert.equal(storage.getItem(key),null);
  assert.equal(storage.getItem('pocket-laoshi-th-v2-draft-progress'),'{"learner":true}');
  assert.equal(serializeSession(POOL,s),saved.raw);
});

test('static integration: existing TH flow, offline precache, isolation boundaries',()=>{
  const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
  const html=read('th/preview/index.html'),glue=read('th/preview/pl-app-002.mjs'),
    sw=read('th/preview/sw.js');
  // Entry inside Learn page + section + module, existing surfaces preserved.
  for(const id of ['home','quiz','results','language','topic','working-pad','voice-panel'])
    assert.ok(html.includes(`id="${id}"`),id);
  assert.ok(html.includes('id="qa002-entry"'));
  assert.ok(html.includes('id="qa002"'));
  assert.ok(html.includes('src="pl-app-002.mjs"'));
  assert.ok(html.includes('href="nt.html"')); // NT route preserved
  // Offline: bumped cache precaches QA modules alongside existing assets.
  assert.ok(sw.includes('laoshi-preview-th-v2-20261222-r44'));
  for(const p of ['./pl-app-002.mjs','./pl-app-002-core.mjs','./pl-app-002-pool.mjs',
    './preview.mjs','./nt.html','../drafts/numbers-operations.json'])
    assert.ok(sw.includes(`'${p}'`),p);
  // Glue writes only QA namespaces; no learner keys, no SW registration.
  for(const banned of ['pocket-laoshi-th-v2-draft-progress','HISTORY_KEY',
    'practice-recovery','thai-practice','serviceWorker.register','sg-p6'])
    assert.ok(!glue.includes(banned),banned);
  assert.ok(glue.includes('qaStorageKey'));
  assert.ok(glue.includes('qaInkKey'));
  assert.ok(!glue.includes('QA_INK_PREFIX+')); // no unscoped ink keys
  // Screen ownership: legacy show() defers to entered QA; QA observer +
  // storage-event conflict handling present, no duplicate section unhide.
  const preview=read('th/preview/preview.mjs');
  assert.ok(preview.includes('qaOwnsScreen'));
  assert.ok(preview.includes("$(s).hidden=qa||s!==id"));
  assert.ok(glue.includes('MutationObserver'));
  assert.ok(glue.includes("addEventListener('storage'"));
  assert.ok(html.includes('id="qa002-unpause"'));
  assert.equal(html.split('id="qa002-load-saved"').length-1,1);
  assert.ok(glue.includes("mountWorkingPad")); // pad reuse
  assert.ok(glue.includes('createVoiceTutor')); // voice reuse
  // Packaging: generator/docs excluded, QA 001 exclusion retained.
  assert.ok(read('_config.yml').includes('qa/pl-app-002'));
  assert.ok(read('_config.yml').includes('qa/pl-app-001'));
  assert.ok(read('.gitattributes').includes('qa/pl-app-002/** export-ignore'));
});

test('correction: QA ink scoped by normalized path+version+item, no cross-preview sharing',()=>{
  const item='th-p3-money@v1:abc';
  assert.equal(normalizePreviewPath('/th/preview/index.html'),'/th/preview');
  assert.equal(normalizePreviewPath('/th/preview/'),'/th/preview');
  assert.equal(normalizePreviewPath('/th/preview/nt.html'),'/th/preview');
  assert.equal(qaInkKey('/th/preview/index.html',item),
    'pocket-laoshi-qa-pl-app-002-th-ink-v1@/th/preview/'+item);
  assert.equal(qaInkKey('/th/preview/',item),qaInkKey('/th/preview',item));
  // Different deployments/previews and prefix-sibling paths never share.
  assert.notEqual(qaInkKey('/owner/th/preview/',item),qaInkKey('/th/preview/',item));
  assert.ok(!isQaInkKey('/th/preview',qaInkKey('/th/preview2',item)));
  assert.ok(!isQaInkKey('/th/preview2',qaInkKey('/th/preview',item)));
  assert.ok(isQaInkKey('/th/preview/index.html',qaInkKey('/th/preview/',item)));
  // Learner ink and pre-correction unscoped QA ink are outside the namespace.
  assert.ok(!isQaInkKey('/th/preview',
    'pocket-laoshi-ink-v1@["/th/preview","th-p3-maths","practice","q1","1"]'));
  assert.ok(!isQaInkKey('/th/preview','pocket-laoshi-qa-pl-app-002-th-ink@'+item));
  assert.equal(qaInkPrefix('/'),QA_INK_PREFIX+'-v1@//');
  assert.throws(()=>qaInkKey('/th/preview',''),/ink item/);
});

test('correction: paused revision position restores exactly (index/view/draft/pause)',()=>{
  let s=createSession(POOL,{seed:'qa-th-rev',selection:'mixed',count:10});
  s=attempt(POOL,s,s.itemIds[0],'999999').state;
  s=attempt(POOL,s,s.itemIds[2],'999999').state;
  s=setDraft(s,s.itemIds[2],'42');
  s=setPaused(moveTo(s,2,'revision'),true);
  const storage=memStorage(),key=qaStorageKey('/th/preview/');
  const saved=saveSession(storage,key,POOL,s,null);
  assert.equal(saved.ok,true);
  const restored=restoreSession(POOL,storage.getItem(key));
  assert.deepEqual(restored,s);
  assert.equal(restored.index,2);
  assert.equal(restored.view,'revision');
  assert.equal(restored.paused,true);
  assert.deepEqual(revisionItemIds(restored),[s.itemIds[0],s.itemIds[2]]);
  // CAS: stale replace/reset against a changed slot both conflict, untouched.
  const other=createSession(POOL,{seed:'other-tab',selection:'mixed',count:10});
  assert.equal(saveSession(storage,key,POOL,other,null).reason,'conflict');
  assert.equal(resetSession(storage,key,null).reason,'conflict');
  assert.equal(storage.getItem(key),saved.raw);
  // Storage failure is reported distinctly from conflict.
  const broken={getItem:()=>saved.raw,setItem:()=>{throw Error('quota')},
    removeItem:()=>{throw Error('quota')}};
  assert.equal(saveSession(broken,key,POOL,s,saved.raw).reason,'storage');
  assert.equal(resetSession(broken,key,saved.raw).reason,'storage');
});
