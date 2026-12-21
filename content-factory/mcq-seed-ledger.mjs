// Experimental trusted issuance ledger. No seed bytes are persisted here.
import {createHmac} from 'node:crypto';
import {openSync,closeSync,writeFileSync,fsyncSync,mkdirSync} from 'node:fs';
import {join,isAbsolute} from 'node:path';
export function reserveMCQSeed(directory,seed){
 if(typeof directory!=='string'||!isAbsolute(directory))throw Error('absolute trusted ledger directory required');
 if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('private generation seed required');
 const commitment=createHmac('sha256',seed).update('cf011-seeded-v2-commitment').digest('hex');
 mkdirSync(directory,{recursive:true,mode:0o700});
 // Exclusive creation prevents reuse across processes sharing this trusted directory.
 // Failed issuance burns the reservation; never delete it to retry.
 const fd=openSync(join(directory,commitment),'wx',0o600);
 try{writeFileSync(fd,'reserved\n');fsyncSync(fd);}finally{closeSync(fd);}
 const dirfd=openSync(directory,'r');try{fsyncSync(dirfd);}finally{closeSync(dirfd);}
 return commitment;
}
