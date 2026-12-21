import {buildThMoney} from './th-money.mjs';
const s=buildThMoney();
console.log(JSON.stringify({family:s.payload.family,counts:s.payload.counts,sourceHash:s.sha256}));
