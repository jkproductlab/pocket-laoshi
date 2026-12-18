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
