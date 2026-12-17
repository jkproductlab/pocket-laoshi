// Bump revision on every preview asset or bank update.
const PREFIX='pl-preview-sg-v2-',CACHE=PREFIX+'r14';
const paths=['../../shared/voice.mjs','../../shared/achievements.mjs','../../shared/weekly.mjs','../../shared/points.mjs','../../shared/mission.mjs','../../shared/difficulty.mjs','../../shared/revision.mjs','../../shared/content-pack.mjs','../../shared/adaptive.mjs','./','./index.html','./preview.mjs','./pwa.mjs','./manifest.json','./icon.svg','../../shared/engine.mjs','../../shared/sg-profile.mjs','../../shared/sg-diagram.mjs','../../shared/sg-formats.mjs','../../shared/sg-papers.mjs','../../shared/sg-session.mjs','../drafts/whole-algebra-rate.json','../drafts/fractions-percentage-ratio.json','../drafts/measurement-geometry.json','../drafts/statistics.json'];
const urls=()=>paths.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls().map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!urls().includes(e.request.url))return;e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(e.request))||fetch(e.request)})())});
