// Versioned, isolated preview cache. Bump revision on every app or bank update.
const CACHE='laoshi-preview-th-v2-20261217-r20';
const PREFIX='laoshi-preview-th-v2-';
const paths=['../drafts/challenge-practice.json','../../shared/progress-migration.mjs','../../shared/thai-nt-result.mjs','../../shared/achievements.mjs','../../shared/weekly.mjs','../../shared/points.mjs','../../shared/mission.mjs','../../shared/difficulty.mjs','../../shared/revision.mjs','../../shared/content-pack.mjs','../../shared/adaptive.mjs','./','./index.html','./nt.html','./preview.mjs','./nt.mjs','./pwa.mjs','./manifest.json','./icon.svg','../../shared/thai-profile.mjs','../../shared/thai-practice.mjs','../../shared/thai-nt.mjs','../../shared/thai-nt-session.mjs','../../shared/thai-nt-rubric.mjs','../../shared/thai-diagram.mjs','../drafts/numbers-operations.json','../drafts/fractions-patterns.json','../drafts/measurement.json','../drafts/geometry-symmetry.json','../drafts/pictograms-tables.json'];
const urls=()=>paths.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls().map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!urls().includes(e.request.url))return;e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(e.request))||fetch(e.request)})())});
