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
export function createInkBuffer(storage,{maxPending=MAX_PENDING_PADS}={}){
 const pending=new Map();
 function flush(key){if(!pending.has(key))return true;try{storage().setItem(key,JSON.stringify(pending.get(key)));pending.delete(key);return true}catch{return false}}
 return {
  get count(){return pending.size},
  has:key=>pending.has(key),
  canEdit:key=>pending.has(key)||pending.size<maxPending,
  read(key){if(pending.has(key))return {data:pending.get(key),saved:false};try{return {data:loadPad(storage().getItem(key)),saved:true}}catch{return {data:emptyPad(),saved:false}}},
  save(key,data){if(!key||(!pending.has(key)&&pending.size>=maxPending))return false;pending.set(key,data);return flush(key)},
  flushAll(){for(const key of pending.keys())flush(key);return pending.size===0}
 };
}
