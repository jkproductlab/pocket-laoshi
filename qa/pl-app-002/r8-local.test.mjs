// Local-only R8 harness tests. Run explicitly:
//   node --test qa/pl-app-002/r8-local.test.mjs
// Not part of the preview bundle, precache or any hosted build.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createR8LocalSession,R8_FIXTURES} from './r8-local-harness.mjs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('R8 local harness: in-memory single-select marking, never revision',()=>{
  const d=createR8LocalSession({count:5});
  assert.equal(d.entries.length,5);
  assert.ok(d.entries.every(e=>e.publicItem.format==='single-select'));
  const e=d.entries[0];
  assert.equal(d.attempt(e.publicItem.itemId,e.privateItem.answer).result,'correct');
  assert.equal(d.attempt(e.publicItem.itemId,'not-an-option').result,'invalid');
  assert.deepEqual(d.revisionQueue(),[]);
  assert.equal(R8_FIXTURES.length,8);
});

test('R8 data/execution absent from preview bundle and precache',()=>{
  for(const p of ['../../sg/preview/pl-app-002.mjs',
      '../../sg/preview/pl-app-002-adapter.mjs',
      '../../sg/preview/pl-app-002-fixtures.mjs','../../sg/preview/sw.js']){
    const src=read(p);
    for(const forbidden of ['sg-p6-na2-mcq-r8','R8 diagnostic','createDiagnostic',
      'diagnostics','r8-local','r8-fixtures'])
      assert.ok(!src.includes(forbidden),p+' contains '+forbidden);
  }
  assert.ok(read('../../_config.yml').includes('- qa/pl-app-002'));
});
