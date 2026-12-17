// Observe registration and controller lifecycle; never claim ready without an active matching controller.
export function offlineState(reg,controller,{timedOut=false,failed=false}={}){
 if(reg?.waiting)return 'update';
 if(reg?.active?.state==='activated' && controller?.state==='activated' && controller.scriptURL===reg.active.scriptURL)return 'ready';
 if(failed&&!reg?.active)return 'incomplete';
 return timedOut?'timeout':'preparing';
}
export function observeOffline(sw,report,{timeout=12000,poll=500}={}){
 if(!sw){report('unsupported');return}
 let reg,failed=false,timedOut=false,ended=false,last,interval,deadline;const watched=new WeakSet();
 function emit(state){if(state!==last){last=state;report(state)}}
 function check(){if(ended)return;const state=offlineState(reg,sw.controller,{timedOut,failed});emit(state);if(state==='ready'||state==='update'||state==='incomplete'){clearInterval(interval);clearTimeout(deadline)}}
 function watch(worker){if(!worker||watched.has(worker))return;watched.add(worker);worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg?.active)failed=true;check()})}
 function inspect(){if(reg){watch(reg.installing);watch(reg.waiting);watch(reg.active)}check()}
 emit('preparing');sw.addEventListener('controllerchange',inspect);
 interval=setInterval(inspect,poll);deadline=setTimeout(()=>{timedOut=true;inspect();clearInterval(interval)},timeout);
 Promise.resolve().then(()=>sw.register('./sw.js',{scope:'./'})).then(r=>{reg=r;reg.addEventListener('updatefound',inspect);inspect()},()=>{failed=true;check()});
 return ()=>{ended=true;clearInterval(interval);clearTimeout(deadline);sw.removeEventListener('controllerchange',inspect)};
}
