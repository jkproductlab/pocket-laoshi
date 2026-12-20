// Experimental answer evaluator, never wired to learner UI or public packages.
// Bounded strings, no coercion, no floating-point comparison, no expression evaluation.
import {isCanonicalDecimal} from './exact-decimal.mjs';
const MAX_INPUT=64, MAX_DIGITS=18, MAX_SCALE=12;
const decimalPattern=/^(-?)(0|[1-9][0-9]*)(?:\.([0-9]+))?(?![\s\S])/;
const fractionPattern=/^(-?)(0|[1-9][0-9]*)\/([1-9][0-9]*)(?![\s\S])/;
function decimal(s){
 const m=decimalPattern.exec(s);
 if(!m)return null;
 const [,sign,whole,part='']=m;
 if(whole.length>MAX_DIGITS||part.length>MAX_SCALE)return null;
 return [BigInt(sign+whole+part),10n**BigInt(part.length)];
}
function fraction(s){
 const m=fractionPattern.exec(s);
 if(!m||m[2].length>MAX_DIGITS||m[3].length>MAX_DIGITS)return null;
 return [BigInt(m[1]+m[2]),BigInt(m[3])];
}
// Trusted expected value is a canonical decimal string within the same numeric bounds.
// Only explicit policy strings are accepted; invalid policy/key is a programmer error.
// Outer ASCII spaces are accepted; no unit suffix, comma, exponent, sign +,
// mixed fraction, Unicode or internal whitespace. Negative zero input equals zero.
export function evaluateExactAnswer(expected,input,mode='decimal-only'){
 if(mode!=='decimal-only'&&mode!=='decimal-or-fraction'&&mode!=='integer-only')throw Error('unknown answer policy');
 if(!isCanonicalDecimal(expected))throw Error('noncanonical expected answer');
 const target=decimal(expected);if(!target||(mode==='integer-only'&&expected.includes('.')))throw Error('expected answer outside bounds');
 if(typeof input!=='string'||input.length>MAX_INPUT)return 'invalid';
 const s=input.replace(/^ +| +$/g,'');
 if(mode==='integer-only'&&!/^-?(0|[1-9][0-9]*)(?![\s\S])/.test(s))return 'invalid';
 const value=decimal(s)||(mode==='decimal-or-fraction'?fraction(s):null);
 if(!value)return 'invalid';
 return value[0]*target[1]===target[0]*value[1]?'correct':'incorrect';
}
