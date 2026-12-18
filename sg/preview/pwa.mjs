import {observeOffline,mountCacheCleanup} from '../../shared/offline-readiness.mjs';
const status=document.getElementById('offline-status'),install=document.getElementById('install-app');let deferred=null;

// Installation is optional. Browser capability, not the device name, determines native prompting.
function installGuide(){
 const slot=document.getElementById('install-help-slot');if(!slot)return null;
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const details=make('details'),title=make('summary'),intro=make('p'),label=make('label'),choice=make('select'),steps=make('ol'),note=make('p'),native=make('button'),installed=make('p');
 choice.id='install-platform';label.htmlFor=choice.id;native.type='button';native.className='primary';native.hidden=true;
 const words={heading:['Install Pocket LaoShi','ติดตั้ง Pocket LaoShi'],intro:['Installation is optional. You can learn in your browser.','ไม่ต้องติดตั้งก็เริ่มเรียนผ่านเบราว์เซอร์ได้'],device:['Choose your device','เลือกอุปกรณ์ของคุณ'],ios:['iPhone / iPad','iPhone / iPad'],android:['Android','Android'],fire:['Amazon Fire','Amazon Fire'],desktop:['Computer','คอมพิวเตอร์'],native:['Install now','ติดตั้งเลย'],installed:['Pocket LaoShi is running in app mode.','กำลังใช้ Pocket LaoShi ในโหมดแอป'],ios1:['Open this page in Safari.','เปิดหน้านี้ใน Safari'],ios2:['Tap Share (the square with an upward arrow).','แตะปุ่มแชร์ (รูปสี่เหลี่ยมมีลูกศรขึ้น)'],ios3:['Choose Add to Home Screen. If shown, enable Open as Web App.','เลือก เพิ่มไปยังหน้าจอโฮม หากมีตัวเลือกเปิดเป็นเว็บแอป ให้เปิดใช้งาน'],ios4:['Tap Add, then open LaoShi from your home screen.','แตะ เพิ่ม แล้วเปิด LaoShi จากหน้าจอโฮม'],android1:['Open this page in Chrome.','เปิดหน้านี้ใน Chrome'],android2:['Use Install now if available, or open the three-dot browser menu.','กด ติดตั้งเลย หากมีปุ่มนี้ หรือเปิดเมนูสามจุดของเบราว์เซอร์'],android3:['Choose Install app or Add to Home screen if offered.','เลือก ติดตั้งแอป หรือ เพิ่มไปยังหน้าจอหลัก หากมีตัวเลือก'],fire1:['Open LaoShi in your browser.','เปิด LaoShi ในเบราว์เซอร์'],fire2:['Check the browser menu for a home-screen or install option.','ดูในเมนูเบราว์เซอร์ว่ามีตัวเลือกเพิ่มไปหน้าจอหลักหรือติดตั้งหรือไม่'],fire3:['If unavailable, bookmark this page and continue learning in the browser.','หากไม่มี ให้บันทึกหน้านี้เป็นบุ๊กมาร์ก แล้วเรียนผ่านเบราว์เซอร์ต่อได้'],desktop1:['Open LaoShi in a supported browser.','เปิด LaoShi ในเบราว์เซอร์ที่รองรับ'],desktop2:['Look for an install icon in the address bar or browser menu.','มองหาไอคอนติดตั้งในแถบที่อยู่หรือเมนูเบราว์เซอร์'],fallback:['If your browser has no install option, you can still use LaoShi here.','หากเบราว์เซอร์ไม่มีตัวเลือกติดตั้ง ก็ยังใช้ LaoShi ในหน้านี้ได้']};
 const modes={ios:['ios1','ios2','ios3','ios4'],android:['android1','android2','android3'],fire:['fire1','fire2','fire3'],desktop:['desktop1','desktop2']};
 const ua=navigator.userAgent||'',platform=navigator.platform||'';const guess=/Kindle|Silk|\bKF[A-Z]+/i.test(ua)?'fire':/iPad|iPhone|iPod/i.test(ua)||(platform==='MacIntel'&&navigator.maxTouchPoints>1)?'ios':/Android/i.test(ua)?'android':'desktop';
 for(const k of Object.keys(modes)){const o=make('option');o.value=k;choice.append(o)}choice.value=guess;
 let promptReady=false,appInstalled=false;
 const standalone=()=>appInstalled||navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;
 const lang=()=>document.getElementById('language')?.value||'en';
 const tr=k=>{const [en,th]=words[k];return lang()==='th'?th:lang()==='bi'?th+' / '+en:en};
 function render(){title.textContent=tr('heading');intro.textContent=tr('intro');label.textContent=tr('device');native.textContent=tr('native');installed.textContent=tr('installed');for(const o of choice.options)o.textContent=tr(o.value);steps.replaceChildren(...modes[choice.value].map(k=>make('li',tr(k))));note.textContent=tr('fallback');const app=standalone();installed.hidden=!app;for(const e of [intro,label,choice,steps,note])e.hidden=app;native.hidden=app||!promptReady}
 details.append(title,intro,label,choice,steps,native,note,installed);slot.append(details);choice.onchange=render;document.getElementById('language')?.addEventListener('change',render);document.getElementById('language')?.addEventListener('laoshi-language-ready',render);native.onclick=()=>install.click();window.matchMedia('(display-mode: standalone)').addEventListener?.('change',render);render();
 return {ready(v){promptReady=v;render()},installed(){appInstalled=true;promptReady=false;render()}};
}
const guide=installGuide();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;install.hidden=false;guide?.ready(true)});
window.addEventListener('appinstalled',()=>{deferred=null;install.hidden=true;guide?.installed()});
install.onclick=async()=>{if(!deferred)return;const p=deferred;deferred=null;install.hidden=true;guide?.ready(false);try{await p.prompt();await p.userChoice}catch{}};
const messages={preparing:['กำลังเตรียมออฟไลน์','Preparing offline access'],ready:['พร้อมใช้งานออฟไลน์','Offline resources ready'],update:['ปิดทุกแท็บแล้วเปิดใหม่เพื่ออัปเดต','Close all preview tabs and reopen to update'],incomplete:['ออฟไลน์ยังไม่พร้อม ลองโหลดใหม่เมื่อออนไลน์','Offline setup incomplete. Reload when online.'],timeout:['ออฟไลน์ยังไม่พร้อม ลองโหลดใหม่เมื่อออนไลน์','Offline setup taking longer than expected. Reload when online.'],uncontrolled:['ดาวน์โหลดแล้ว แต่หน้านี้ยังไม่พร้อมเปิดออฟไลน์ กรุณาเปิดใหม่ผ่านเบราว์เซอร์ปกติขณะออนไลน์','Resources downloaded, but this page is not controlled for offline reopening. Open in your regular browser while online.'],unsupported:['เบราว์เซอร์นี้ไม่รองรับออฟไลน์','Offline support unavailable in this browser']};
let offlineMode='preparing';
function showOffline(mode){offlineMode=mode;const words=messages[mode];const lang=document.getElementById('language')?.value||'en';const text=lang==='en'?words[1]:lang==='bi'?words.join(' / '):words[0];status.textContent=text;const warning=document.getElementById('offline-warning');if(warning){warning.hidden=!['update','incomplete','timeout','uncontrolled'].includes(mode);warning.textContent=warning.hidden?'':text}}
document.getElementById('language')?.addEventListener('change',()=>showOffline(offlineMode));document.getElementById('language')?.addEventListener('laoshi-language-ready',()=>showOffline(offlineMode));
observeOffline(navigator.serviceWorker,showOffline);

// Singapore-only QA diagnostics. No writes, unregister, cache deletion or network probes.
const diagnostics=document.getElementById('offline-diagnostics'),diagOutput=document.getElementById('offline-diagnostics-output');
const workerInfo=w=>w?{state:w.state,scriptURL:w.scriptURL}:null;
const bounded=(promise,ms=3000)=>new Promise(resolve=>{const timer=setTimeout(()=>resolve({error:'Timed out'}),ms);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve({value})},e=>{clearTimeout(timer);resolve({error:String(e?.name??'Error')+': '+String(e?.message??e)})})});
let diagSequence=0;
async function inspectOffline(){
 const sequence=++diagSequence;diagOutput.textContent='Checking…';
 const sw=navigator.serviceWorker,expectedScope=new URL('./',location.href).href;
 const result={status:offlineMode,online:navigator.onLine,secureContext:globalThis.isSecureContext,expectedScope,controller:workerInfo(sw?.controller)};
 if(!sw){result.error='Service worker API unavailable';diagOutput.textContent=JSON.stringify(result,null,2);return}
 const reg=await bounded(sw.getRegistration(expectedScope));
 result.registration=reg.error??(reg.value?{scope:reg.value.scope,installing:workerInfo(reg.value.installing),waiting:workerInfo(reg.value.waiting),active:workerInfo(reg.value.active)}:null);
 const regs=await bounded(sw.getRegistrations());result.registrationScopes=regs.error??regs.value.map(r=>r.scope);
 const keys=await bounded(globalThis.caches?.keys());result.cacheNames=keys.error??keys.value??null;
 const candidate=(keys.value??[]).filter(k=>k==='pl-preview-sg-v2-r37');
 result.expectedCache=candidate[0]??'Current diagnostic cache not found';
 if(candidate.length){const listing=await bounded(caches.open(candidate[0]).then(c=>c.keys()));result.cachedURLs=listing.error??listing.value.map(r=>r.url);result.cachedCount=listing.value?.length??null}
 if(sw.controller&&typeof MessageChannel==='function'){
  const worker=sw.controller;
  const audit=await bounded(new Promise(resolve=>{const c=new MessageChannel();const timeout=setTimeout(()=>{c.port1.close();resolve({error:'No audit reply'})},2500);c.port1.onmessage=e=>{clearTimeout(timeout);c.port1.close();resolve(e.data)};try{worker.postMessage({type:'laoshi-offline-audit'},[c.port2])}catch(e){clearTimeout(timeout);c.port1.close();resolve({error:String(e)})}}));
  result.workerAudit=audit.error??audit.value;
 }else result.workerAudit='No controller or MessageChannel';
 result.status=offlineMode;result.controller=workerInfo(sw.controller);
 if(sequence===diagSequence)diagOutput.textContent=JSON.stringify(result,null,2);
}
if(diagnostics&&diagOutput){const run=()=>inspectOffline().catch(e=>{diagOutput.textContent='Diagnostics failed: '+String(e)});diagnostics.addEventListener('toggle',()=>{if(diagnostics.open)run()});document.getElementById('offline-diagnostics-refresh').onclick=run}

mountCacheCleanup(document.getElementById('cache-cleanup-slot'),{language:()=>document.getElementById('language')?.value||'en' });
