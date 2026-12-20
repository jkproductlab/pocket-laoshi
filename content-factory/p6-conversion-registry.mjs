// Static registry only; no grading key or generator imports.
export const conversionRegistry=Object.freeze(Object.fromEntries([
 ['p6-capacity-ml-to-l','Provisional SG P6 convert millilitres to litres','L','a83ba0521e4b49ceaf076905a3cff418ad8fcefdc1a33278a69fba45fa6d02c7'],
 ['p6-distance-m-to-km','Provisional SG P6 convert metres to kilometres','km','81d625692adba7aaa6a66532d49e2815fcc5254d1f67ea497925d58e8a571004']
].map(([id,objective,unit,sourceHash])=>[id,Object.freeze({revision:1,objective,seed:'cf007',count:50,sourceHash,idPrefix:'cf-sg-'+id+'-v1-',unit,kind:'conversion-ledger'})])));
