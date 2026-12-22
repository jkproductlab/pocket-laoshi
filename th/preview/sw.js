// Versioned, isolated preview cache. Bump revision on every app or bank update.
const CACHE='laoshi-preview-th-v2-20261222-r43';
const PREFIX='laoshi-preview-th-v2-';
const paths=['../../shared/practice-recovery.mjs','../../shared/offline-readiness.mjs','../../shared/math-typography.mjs','../../shared/working-pad.mjs','../../shared/working-pad-ui.mjs','../../shared/voice.mjs','../drafts/challenge-practice.json','../../shared/progress-migration.mjs','../../shared/thai-nt-result.mjs','../../shared/achievements.mjs','../../shared/weekly.mjs','../../shared/points.mjs','../../shared/mission.mjs','../../shared/difficulty.mjs','../../shared/revision.mjs','../../shared/content-pack.mjs','../../shared/adaptive.mjs','./','./index.html','./nt.html','./preview.mjs','./pl-app-002.mjs','./pl-app-002-core.mjs','./pl-app-002-pool.mjs','./nt.mjs','./pwa.mjs','./manifest.json','./icon.svg','../../shared/thai-profile.mjs','../../shared/thai-practice.mjs','../../shared/thai-nt.mjs','../../shared/thai-nt-session.mjs','../../shared/thai-nt-rubric.mjs','../../shared/thai-diagram.mjs','../drafts/numbers-operations.json','../drafts/fractions-patterns.json','../drafts/measurement.json','../drafts/geometry-symmetry.json','../drafts/pictograms-tables.json'];
const urls=()=>paths.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls().map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
// Cache-first navigation for known app documents, including query aliases.
// Never return an HTML shell for a missing script, bank, or unrelated page.
function navigationShell(request){
 if(request.mode!=='navigate')return null;
 const u=new URL(request.url),scope=new URL(self.registration.scope);
 if(u.origin!==scope.origin)return null;
 if(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html')return new URL('index.html',scope).href;
 if(u.pathname===scope.pathname+'nt.html')return new URL('nt.html',scope).href;
 return null;
}
self.addEventListener('fetch',e=>{
 const request=e.request;if(request.method!=='GET')return;
 const shell=navigationShell(request);
 if(!shell&&!urls().includes(request.url))return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  if(shell){const saved=await c.match(shell);if(saved?.ok)return saved;const exact=await c.match(request);if(exact?.ok)return exact;return fetch(request)}
  return (await c.match(request))||fetch(request)
 })());
});

// Audit the exact current cache, not another preview's cache or network fallback.
self.addEventListener('message',e=>{if(e.data?.type!=='laoshi-offline-audit'||!e.ports?.[0])return;const port=e.ports[0];e.waitUntil((async()=>{let complete=false;try{if((await caches.keys()).includes(CACHE)){const c=await caches.open(CACHE);const entries=await Promise.all(urls().map(u=>c.match(u)));complete=entries.every(r=>!!r&&r.ok)}}catch{}port.postMessage({type:'laoshi-offline-audit',complete})})())});
