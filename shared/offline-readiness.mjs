// Readiness requires a matching activated controller and an explicit cache audit.
export function offlineState(reg,controller,{timedOut=false,failed=false,verified=false,cacheMissing=false,cachedUncontrolled=false}={}){
 if(reg?.waiting)return 'update';
 if(reg?.active?.state==='activated'&&controller?.state==='activated'&&controller.scriptURL===reg.active.scriptURL){
  if(verified)return 'ready';
  if(cacheMissing)return 'incomplete';
 }
 if(cachedUncontrolled&&reg?.active?.state==='activated'&&!controller)return 'uncontrolled';
 if(failed&&!reg?.active)return 'incomplete';
 return timedOut?'timeout':'preparing';
}
// An active worker can attest its cache; only a matching controller can establish readiness.
export function auditOffline(worker,{timeout=2500,Channel=globalThis.MessageChannel}={}){
 return new Promise(resolve=>{
  if(!worker?.postMessage||!Channel){resolve(null);return}
  const channel=new Channel();let timer;
  const finish=value=>{clearTimeout(timer);channel.port1.close();channel.port2.close();resolve(value)};
  timer=setTimeout(()=>finish(null),timeout);
  channel.port1.onmessage=e=>{const d=e.data;finish(d?.type==='laoshi-offline-audit'&&typeof d.complete==='boolean'?d.complete:null)};
  try{worker.postMessage({type:'laoshi-offline-audit'},[channel.port2])}catch{finish(null)}
 });
}
export function observeOffline(sw,report,{timeout=12000,poll=500,audit=auditOffline,scope=globalThis.location?new URL('./',globalThis.location.href).href:null}={}){
 if(!sw){report('unsupported');return}
 let reg,failed=false,timedOut=false,ended=false,last,interval,deadline,verified=false,cacheMissing=false,checking=false,auditedWorker=null,cachedUncontrolled=false,generation=0;const watched=new WeakSet();
 function emit(state){if(state!==last){last=state;report(state)}}
 function check(){if(ended)return;const state=offlineState(reg,sw.controller,{timedOut,failed,verified,cacheMissing,cachedUncontrolled});emit(state)}
 function watch(worker){if(!worker||watched.has(worker))return;watched.add(worker);worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg?.active)failed=true;inspect()})}
 function inspect(){
  if(ended)return;
  if(reg){watch(reg.installing);watch(reg.waiting);watch(reg.active)}
  const worker=sw.controller??reg?.active;
  if(worker!==auditedWorker){generation++;verified=false;cacheMissing=false;cachedUncontrolled=false;auditedWorker=worker}
  check();
  if(!checking&&!verified&&!cachedUncontrolled&&!reg?.waiting&&reg?.active?.state==='activated'&&worker?.state==='activated'&&worker.scriptURL===reg.active.scriptURL){
   checking=true;const ticket=generation,controller=sw.controller;Promise.resolve().then(()=>audit(worker)).then(value=>{if(!ended&&generation===ticket&&sw.controller===controller&&(sw.controller??reg?.active)===worker){verified=value===true&&!!controller;cachedUncontrolled=value===true&&!controller;cacheMissing=value===false}},()=>{}).finally(()=>{checking=false;check()});
  }
 }
 function recheck(){generation++;verified=false;cacheMissing=false;cachedUncontrolled=false;timedOut=false;clearTimeout(deadline);deadline=setTimeout(()=>{timedOut=true;inspect()},timeout);inspect()}
 emit('preparing');sw.addEventListener('controllerchange',recheck);
 interval=setInterval(()=>{if(!ended&&!verified)inspect()},poll);deadline=setTimeout(()=>{timedOut=true;inspect()},timeout);
 // A usable existing registration must not depend on a potentially slow network update.
 const attach=r=>{if(ended||!r||(scope&&r.scope!==scope))return;if(reg!==r){generation++;verified=false;cachedUncontrolled=false;cacheMissing=false;reg?.removeEventListener?.('updatefound',recheck);reg=r;reg.addEventListener('updatefound',recheck)}inspect()};
 if(typeof sw.getRegistration==='function')Promise.resolve().then(()=>sw.getRegistration(scope??undefined)).then(attach,()=>{});
 Promise.resolve().then(()=>sw.register('./sw.js',{scope:scope??'./'})).then(attach,()=>{failed=true;check()});
 if(sw.ready)Promise.resolve(sw.ready).then(attach,()=>{});
 return ()=>{ended=true;clearInterval(interval);clearTimeout(deadline);sw.removeEventListener('controllerchange',recheck);reg?.removeEventListener?.('updatefound',recheck)};
}

// Explicit cleanup of orphaned QA caches only. A registered scope might belong to
// an installed app even with no visible client. Never unregister or delete it.
export function obsoleteCacheScope(name,origin){
 const m=/^pl-staging-(v021|v022|v030|v0301|v031|v032|v033|v034|v035|v035-integrated|v0351|v0351-diag)-(sg|th)-(?:[0-9]{8}-)?r[0-9]+$/.exec(name);
 if(!m||m[1]==='v0351-diag'&&m[2]!=='sg')return null;
 return new URL('/pocket-laoshi-staging/'+m[1]+'/'+m[2]+'/preview/',origin).href;
}
export async function inspectOrphanCaches({cacheStorage,workers,location}){
 if(!/^\/pocket-laoshi-staging\/v0353\/(sg|th)\/preview\/(?:index\.html)?$/.test(location.pathname)||!workers?.getRegistrations||!cacheStorage?.keys)return [];
 const regs=await workers.getRegistrations(),names=await cacheStorage.keys();
 // Protect any overlapping scope, including a broader root registration.
 const covered=scope=>regs.some(r=>scope.startsWith(r.scope)||r.scope.startsWith(scope));
 const rows=[];
 for(const name of names){const scope=obsoleteCacheScope(name,location.origin);if(!scope||covered(scope))continue;const keys=await (await cacheStorage.open(name)).keys();if(!keys.length)continue;
 const base=new URL('../../',scope).href,ed=new URL(scope).pathname.split('/').at(-3);
 if(!keys.every(r=>r.url.startsWith(scope)||r.url.startsWith(base+'shared/')||r.url.startsWith(base+ed+'/drafts/')))continue;
 rows.push({name,scope,count:keys.length});}
 return rows;
}
export async function removeOrphanCache(args,name){
 // Recheck registrations and cache contents at the moment of explicit deletion.
 const rows=await inspectOrphanCaches(args);if(!rows.some(r=>r.name===name))return false;
 return args.cacheStorage.delete(name);
}
export function mountCacheCleanup(host,{location=globalThis.location,cacheStorage=globalThis.caches,workers=globalThis.navigator?.serviceWorker,language=()=> 'en'}={}){
 if(!host)return;const args={location,cacheStorage,workers};const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const tr=(en,th)=>language()==='th'?th:language()==='bi'?th+' / '+en:en;
 const panel=el('details'),title=el('summary'),note=el('p'),refresh=el('button'),status=el('p'),list=el('div');refresh.type='button';refresh.className='secondary';status.setAttribute('role','status');panel.append(title,note,refresh,status,list);host.replaceChildren(panel);
 function labels(){title.textContent=tr('Manage unused offline downloads (QA)','จัดการไฟล์ออฟไลน์ที่ไม่ได้ใช้');note.textContent=tr('Only unregistered older QA downloads can be removed. Registered apps and learning records are protected. Removed downloads need internet to restore.','ลบได้เฉพาะไฟล์ทดสอบรุ่นเก่าที่ไม่ได้ลงทะเบียน แอปที่ลงทะเบียนและข้อมูลการเรียนจะไม่ถูกลบ ต้องใช้อินเทอร์เน็ตเพื่อดาวน์โหลดใหม่');refresh.textContent=tr('Check unused downloads','ตรวจสอบไฟล์ที่ไม่ได้ใช้')}
 let seq=0;async function render(message=''){const ticket=++seq;labels();list.replaceChildren();status.textContent=tr('Checking…','กำลังตรวจสอบ');try{const rows=await inspectOrphanCaches(args);if(ticket!==seq)return;status.textContent=message||tr(rows.length+' eligible downloads.','ไฟล์ที่ลบได้ '+rows.length);for(const row of rows){const item=el('div'),label=el('p',row.name+' · '+row.count+' '+tr('resources','ไฟล์')),button=el('button',tr('Remove download','ลบไฟล์')),confirm=el('div'),yes=el('button',tr('Confirm removal','ยืนยันการลบ')),no=el('button',tr('Cancel','ยกเลิก'));label.style.overflowWrap='anywhere';for(const b of [button,yes,no]){b.type='button';b.className='secondary'}confirm.hidden=true;confirm.append(el('p',tr('Remove this unused offline download?','ลบไฟล์ออฟไลน์ที่ไม่ได้ใช้นี้หรือไม่')),yes,no);button.onclick=()=>{confirm.hidden=false;button.hidden=true;no.focus()};no.onclick=()=>{confirm.hidden=true;button.hidden=false;button.focus()};yes.onclick=async()=>{yes.disabled=true;let ok=false;try{ok=await removeOrphanCache(args,row.name)}catch{}await render(ok?tr('Download removed.','ลบไฟล์แล้ว'):tr('Download protected or unavailable. Nothing removed.','ไฟล์ได้รับการป้องกัน ไม่ได้ลบ'))};item.append(label,button,confirm);list.append(item)}}catch{if(ticket===seq)status.textContent=tr('Storage inspection unavailable. Nothing removed.','ไม่สามารถตรวจสอบพื้นที่จัดเก็บ ไม่ได้ลบไฟล์')}}
 labels();refresh.onclick=()=>render();panel.addEventListener('toggle',()=>{if(panel.open)render()});document.getElementById('language')?.addEventListener('change',()=>{labels();if(panel.open)render()});
}
