// Bump revision on every preview asset or bank update.
const PREFIX='pl-preview-sg-v2-',CACHE=PREFIX+'r49';
const paths=['../../shared/practice-recovery.mjs','../../shared/offline-readiness.mjs','../../shared/math-typography.mjs','../../shared/working-pad.mjs','../../shared/working-pad-ui.mjs','../../shared/voice.mjs','../../shared/progress-migration.mjs','../../shared/achievements.mjs','../../shared/weekly.mjs','../../shared/points.mjs','../../shared/mission.mjs','../../shared/difficulty.mjs','../../shared/revision.mjs','../../shared/content-pack.mjs','../../shared/adaptive.mjs','./','./index.html','./preview.mjs','./pwa.mjs','./pl-app-002.mjs','./pl-app-002-adapter.mjs','./pl-app-002-fixtures.mjs','./pl-app-003.mjs','./pl-app-003-adapter.mjs','./pl-app-003-calibration.mjs','./manifest.json','./icon.svg','../../shared/engine.mjs','../../shared/sg-profile.mjs','../../shared/sg-diagram.mjs','../../shared/sg-formats.mjs','../../shared/sg-papers.mjs','../../shared/sg-session.mjs','../drafts/whole-algebra-rate.json','../drafts/fractions-percentage-ratio.json','../drafts/measurement-geometry.json','../drafts/statistics.json'];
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
self.addEventListener('message',e=>{if(e.data?.type!=='laoshi-offline-audit'||!e.ports?.[0])return;const port=e.ports[0];e.waitUntil((async()=>{let complete=false,missing=[],present=0,error=null,cacheExists=false;try{cacheExists=(await caches.keys()).includes(CACHE);if(cacheExists){const c=await caches.open(CACHE);const entries=await Promise.all(urls().map(u=>c.match(u)));missing=urls().filter((u,i)=>!entries[i]?.ok);present=entries.length-missing.length;complete=missing.length===0}else missing=urls()}catch(e){error=String(e?.name??'Error')+': '+String(e?.message??e)}port.postMessage({type:'laoshi-offline-audit',complete,cache:CACHE,cacheExists,expected:urls().length,present,missing,error})})())});
