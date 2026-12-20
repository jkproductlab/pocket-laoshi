// Experimental limits for two registered families only.
import {canonical,parseCanonical} from './canonical.mjs';
export const limits=Object.freeze({manifestBytes:8192,artifactBytes:1048576,depth:24,string:4096,nodes:100000});
export function boundedBytes(s,max){
 if(typeof s!=='string'||s.length>max||Buffer.byteLength(s,'utf8')>max)throw Error('byte limit');
 return s;
}
export function boundedParse(s,max){
 boundedBytes(s,max);
 let depth=0,quoted=false,escaped=false,length=0,nodes=0;
 for(const ch of s){
  if(quoted){
   if(++length>limits.string*6+2)throw Error('encoded string limit');
   if(escaped){escaped=false;continue;}
   if(ch==='\\'){escaped=true;continue;}
   if(ch==='"')quoted=false;
  }else if(ch==='"'){quoted=true;length=0;}
  else if(ch==='{'||ch==='['){if(++depth>limits.depth)throw Error('depth limit');if(++nodes>limits.nodes)throw Error('node limit');}
  else if(ch==='}'||ch===']'){if(--depth<0)throw Error('invalid depth');}
  else if(ch===','||ch===':'){if(++nodes>limits.nodes)throw Error('node limit');}
 }
 if(quoted||depth!==0)throw Error('invalid JSON');
 const v=parseCanonical(s),stack=[v];let visited=0;
 while(stack.length){
  const x=stack.pop();if(++visited>limits.nodes)throw Error('node limit');
  if(typeof x==='string'&&x.length>limits.string)throw Error('string limit');
  if(x&&typeof x==='object')for(const [k,val] of Object.entries(x)){if(k.length>limits.string)throw Error('key limit');stack.push(val);}
 }
 return v;
}
export function exactEnvelope(o,keys){
 if(!o||Object.getPrototypeOf(o)!==Object.prototype||Reflect.ownKeys(o).length!==keys.length)throw Error('envelope shape');
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))throw Error('envelope fields');}
}
export function plainText(s){
 if(typeof s!=='string'||!s.trim()||s.length>1024||/[<>\u0000-\u001f\u007f]/u.test(s))throw Error('plain text contract');
 return s;
}
