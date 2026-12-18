// Bounded, normalized vector ink. No recognition or marking.
export const MAX_STROKES=200,MAX_POINTS=512;
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1);
export const emptyPad=()=>({schema:1,grid:false,strokes:[]});
export function loadPad(raw){try{const d=JSON.parse(raw);if(d?.schema!==1||typeof d.grid!=='boolean'||!Array.isArray(d.strokes)||d.strokes.length>MAX_STROKES)return emptyPad();if(d.strokes.some(s=>!Array.isArray(s)||!s.length||s.length>MAX_POINTS||!s.every(validPoint)))return emptyPad();return d}catch{return emptyPad()}}
export function padKey(path,pack,context,id,version){return 'pocket-laoshi-ink-v1@'+JSON.stringify([path.replace(/(?:index|nt)\.html$/,'').replace(/\/$/,''),pack,context,id,String(version)])}
export function appendStroke(d,points){if(d.strokes.length>=MAX_STROKES||!Array.isArray(points)||!points.length||points.length>MAX_POINTS||!points.every(validPoint))return d;return {...d,strokes:[...d.strokes,points.map(p=>[...p])]}}
const distance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
export function eraseStroke(d,p,r=.035){if(!validPoint(p))return d;const strokes=d.strokes.filter(s=>!s.some((a,i)=>distance(p,a,s[i+1]??a)<=r));return strokes.length===d.strokes.length?d:{...d,strokes}}
export function createHistory(initial=emptyPad()){let current=initial,undo=[],redo=[];return {get value(){return current},get canUndo(){return !!undo.length},get canRedo(){return !!redo.length},commit(next){if(next===current)return false;undo.push(current);if(undo.length>30)undo.shift();current=next;redo=[];return true},undo(){if(!undo.length)return false;redo.push(current);current=undo.pop();return true},redo(){if(!redo.length)return false;undo.push(current);current=redo.pop();return true}}}

// Active pen mode filters pointer type, not a guarantee of hardware palm rejection.
export function acceptsInkPointer(pointerType,button,penOnly=false){return button===0&&(!penOnly||pointerType==='pen')}

// Unsaved ink is retained in memory, never evicted or written to another key.
// Bound new dirty drawings; existing dirty drawings remain editable.
export const MAX_PENDING_PADS=8;
// Limit the current preview/edition to 1 MiB of UTF-16 key/value storage and 256 pads.
// Never evict saved work; a user-confirmed clear may free capacity.
export const MAX_INK_BYTES=1024*1024,MAX_SAVED_PADS=256;
function inkScope(key){try{if(!key.startsWith('pocket-laoshi-ink-v1@'))return null;const a=JSON.parse(key.slice('pocket-laoshi-ink-v1@'.length));return Array.isArray(a)&&a.length===5&&a.every(x=>typeof x==='string')?JSON.stringify(a.slice(0,2)):null}catch{return null}}
export function inkBudget(store,key,raw,{maxBytes=MAX_INK_BYTES,maxPads=MAX_SAVED_PADS}={}){
 const scope=inkScope(key);if(!scope)return {allowed:true};
 const old=store.getItem(key),bytes=(k,v)=>2*(k.length+v.length);let used=0,count=0;
 for(let i=0;i<store.length;i++){const k=store.key(i);if(inkScope(k??'')!==scope)continue;const v=store.getItem(k);if(v!==null){used+=bytes(k,v);count++}}
 const previous=old===null?0:bytes(key,old),next=raw===null?0:bytes(key,raw),total=used-previous+next,pads=count-Number(old!==null)+Number(raw!==null);
 // Existing over-budget installations may shrink or delete drawings, never grow.
 return {allowed:total<=Math.max(maxBytes,used)&&pads<=Math.max(maxPads,count),used,count,total,pads};
}
export function createInkBuffer(storage,{maxPending=MAX_PENDING_PADS,maxBytes=MAX_INK_BYTES,maxPads=MAX_SAVED_PADS}={}){
 const pending=new Map(),reasons=new Map();
 function flush(key){if(!pending.has(key))return true;try{const store=storage(),data=pending.get(key),raw=JSON.stringify(data),remove=!!inkScope(key)&&!data.grid&&!data.strokes.length;
 if(!inkBudget(store,key,remove?null:raw,{maxBytes,maxPads}).allowed){reasons.set(key,'budget');return false}
 if(remove)store.removeItem(key);else store.setItem(key,raw);pending.delete(key);reasons.delete(key);return true}catch{reasons.set(key,'storage');return false}}
 return {
  get count(){return pending.size},
  has:key=>pending.has(key),
  reason:key=>reasons.get(key)??null,
  get budgetBlocked(){return [...reasons.values()].includes('budget')},
  canEdit:key=>pending.has(key)||pending.size<maxPending,
  read(key){if(pending.has(key))return {data:pending.get(key),saved:false};try{return {data:loadPad(storage().getItem(key)),saved:true}}catch{return {data:emptyPad(),saved:false}}},
  save(key,data){if(!key||(!pending.has(key)&&pending.size>=maxPending))return false;pending.set(key,data);return flush(key)},
  flushAll(){for(const key of pending.keys())flush(key);return pending.size===0}
 };
}

// Inventory and explicit deletion only within this exact preview and edition.
export function listSavedInk(store,path,pack){
 const scope=inkScope(padKey(path,pack,'practice','_',1)),rows=[];
 for(let i=0;i<store.length;i++){const key=store.key(i);if(inkScope(key??'')!==scope)continue;const raw=store.getItem(key);if(raw===null)continue;const [, ,context,id,version]=JSON.parse(key.slice('pocket-laoshi-ink-v1@'.length));rows.push({key,context,id,version,raw,bytes:2*(key.length+raw.length)})}
 return rows.sort((a,b)=>a.context.localeCompare(b.context)||a.id.localeCompare(b.id)||a.version.localeCompare(b.version));
}
export function deleteSavedInk(store,path,pack,row,protect=()=>true){
 try{
  if(!row||inkScope(row.key??'')!==inkScope(padKey(path,pack,'practice','_',1)))return false;
  const current=listSavedInk(store,path,pack).find(r=>r.key===row.key);
  if(!current||current.raw!==row.raw||protect(current))return false;
  store.removeItem(current.key);return store.getItem(current.key)===null;
 }catch{return false}
}
