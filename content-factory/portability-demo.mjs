import {generateKeyPairSync} from 'node:crypto';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {portabilityIds,buildPortability} from './portability.mjs';
import {canonical} from './canonical.mjs';
import {createV2,verifyV2Complete} from './package-v2-builder.mjs';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const policy={trustedPublicKey:publicKey,now:1000,activeVersion:1,revokedKeyIds:[]};
const dir=process.argv[2];if(dir)mkdirSync(dir,{recursive:true});
function nodes(o){return 1+(o&&typeof o==='object'?Object.values(o).reduce((n,x)=>n+nodes(x),0):0);}
for(const id of portabilityIds){
 const s=buildPortability(id),p=createV2(id,s,privateKey,{version:1,issuedAt:900,expiresAt:2000});
 const count=verifyV2Complete(p,policy,s),e=p.publicEnvelope,pub=JSON.parse(e.publicText),priv=JSON.parse(p.privateText);
 if(dir)writeFileSync(join(dir,id+'.json'),canonical(s));
 console.log(JSON.stringify({id,verified:count,counts:s.payload.counts,hash:s.sha256,bytes:{policy:Buffer.byteLength(e.policyText),manifest:Buffer.byteLength(e.manifestText),public:Buffer.byteLength(e.publicText),private:Buffer.byteLength(p.privateText)},nodes:{public:nodes(pub),private:nodes(priv)},longestStem:Math.max(...pub.items.map(i=>i.stem.length)),longestAlt:0}));
}
