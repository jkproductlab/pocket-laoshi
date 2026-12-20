// Static public identity metadata; no answer-bearing imports.
export const decimalRegistry=Object.freeze(Object.fromEntries([
 ['p6-mean-unsorted',81,'Provisional SG P6 mean of unsorted measurements','f7f3bfce169ec12fc48828ca9b4fc46fb9225ad15cc4a59aaabe34c7c1804cbe'],
 ['p6-mean-missing',84,'Provisional SG P6 missing measurement from mean','b4eb61c9c84624db483bee02e823b016f35fe7a23d0faef0cbb8db99136d1ba7']
].map(([id,count,objective,sourceHash])=>[id,Object.freeze({revision:1,objective,seed:'cf006',count,sourceHash,idPrefix:'cf-sg-'+id+'-v1-',unit:'cm',kind:'decimal-ledger'})])));
