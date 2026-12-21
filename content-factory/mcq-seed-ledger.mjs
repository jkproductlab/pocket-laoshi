// Experimental trusted issuance ledger. No seed bytes are persisted here.
import {createHmac} from 'node:crypto';
import {openSync,closeSync,writeFileSync,fsyncSync,lstatSync,realpathSync,constants} from 'node:fs';
import {join,isAbsolute,resolve} from 'node:path';
export function reserveMCQSeed(directory,seed){
 if(typeof directory!=='string'||!isAbsolute(directory))throw Error('absolute trusted ledger directory required');
 if(!Buffer.isBuffer(seed)||seed.length!==32)throw Error('private generation seed required');
 const commitment=createHmac('sha256',seed).update('cf011-seeded-v2-commitment').digest('hex');
 // Provision separately; reject symlink paths and insecure ownership/mode.
 const st=lstatSync(directory);
 if(!st.isDirectory()||st.isSymbolicLink()||realpathSync(directory)!==resolve(directory)||typeof process.getuid!=='function'||st.uid!==process.getuid()||(st.mode&0o777)!==0o700)throw Error('untrusted ledger directory');
 // Exclusive creation prevents reuse across processes sharing this trusted directory.
 // Failed issuance burns the reservation; never delete it to retry.
 const fd=openSync(join(directory,commitment),constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
 try{writeFileSync(fd,'reserved\n');fsyncSync(fd);}finally{closeSync(fd);}
 const dirfd=openSync(directory,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);try{fsyncSync(dirfd);}finally{closeSync(dirfd);}
 return commitment;
}
