// CF-003 restricted JSON canonical encoding, version 1 (not RFC 8785).
import {createHash} from 'node:crypto';
export function canonical(v){
 if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'){if(!Number.isSafeInteger(v)||Object.is(v,-0))throw Error('only safe integers');return String(v);}
 if(Array.isArray(v)){
  if(Reflect.ownKeys(v).length!==v.length+1||Object.keys(v).length!==v.length||!Array.from({length:v.length},(_,i)=>Object.hasOwn(v,i)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,i),'value')).every(Boolean))throw Error('sparse or extended array');
  return '['+v.map(canonical).join(',')+']';
 }
 if(typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null)){
  const keys=Object.keys(v).sort();
  if(Reflect.ownKeys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),'value')))throw Error('non-JSON properties');
  return '{'+keys.map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
 }
 throw Error('unsupported JSON type');
}
export const hashText=s=>createHash('sha256').update(s,'utf8').digest('hex');
export const hashObject=v=>hashText(canonical(v));
export function parseCanonical(s){
 if(typeof s!=='string')throw Error('expected text');
 const v=JSON.parse(s);if(canonical(v)!==s)throw Error('not canonical JSON');return v;
}
export function exactKeys(value,keys){
 if(!value||typeof value!=='object'||Array.isArray(value)||canonical(Object.keys(value).sort())!==canonical([...keys].sort()))throw Error('unexpected fields');
}
