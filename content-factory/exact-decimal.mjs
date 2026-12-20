// Build-side exact terminating decimals; no floating point or rounding.
export function exactDecimal(n,d=1){
 if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d<=0)throw Error('integer rational required');
 let a=BigInt(n),b=BigInt(d),negative=a<0n;if(negative)a=-a;
 let whole=a/b,rem=a%b,tail='';
 while(rem&&tail.length<12){rem*=10n;tail+=String(rem/b);rem%=b;}
 if(rem)return null;
 return (negative?'-':'')+whole+(tail?'.'+tail:'');
}
export function isCanonicalDecimal(s){return typeof s==='string'&&s.length<=32&&/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*[1-9])?(?![\s\S])/.test(s)&&s!=='-0';}
