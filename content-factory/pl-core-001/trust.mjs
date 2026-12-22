// PL-CORE-001 experimental trust boundary exercise (synthetic fixtures only).
// Exercises the CF014.3 synthetic approval/reservation/trust policy with
// ephemeral in-memory keys. No issuance for actual content identities, no live
// trust authority, no production keys, no fallback, no runtime integration.
// Operational requirements for any real system are listed in README.md.
import {generateKeyPairSync,randomBytes,createHash} from 'node:crypto';
import {hashText} from '../canonical.mjs';
import {authorize} from '../approval-proof.mjs';
import {syntheticAuthority} from '../issuance-proof.mjs';
import {syntheticManifest} from '../approved-issuance-proof.mjs';
import {keyId,signPolicy,issueWithPolicy,verifyWithPolicy} from '../trust-policy-proof.mjs';
import {descriptor} from './adapter.mjs';

export function exerciseTrustBoundary(){
  const root=generateKeyPairSync('ed25519');
  const approval=generateKeyPairSync('ed25519');
  const signing=generateKeyPairSync('ed25519');
  const authority=syntheticAuthority();
  const common={schema:1,status:'experimental-not-for-release',audience:'offline-synthetic'};
  // Synthetic candidate referencing the pinned SG identity by hash only;
  // public/private text are synthetic fixtures, not actual content.
  const sg=descriptor('p6-percentage-change');
  const syntheticRegistryHash=createHash('sha256')
    .update('pl-core-001-synthetic:'+sg.registry.hash).digest('hex');
  const candidate={
    issuanceId:'pl-core-001-synthetic-1',
    sourceCommit:sg.registry.sourceCommit,
    registryHash:syntheticRegistryHash,
    generatorRevision:1,
    objectiveId:'provisional.sg-p6-na2.percentage-change',
    publicText:'synthetic public fixture',privateText:'synthetic private fixture',
    seed:randomBytes(32),
  };
  const tuple={...common,sourceCommit:candidate.sourceCommit,registryHash:candidate.registryHash,
    generatorRevision:candidate.generatorRevision,
    approvalKeyId:keyId(approval.publicKey),signingKeyId:keyId(signing.publicKey)};
  const policy={...common,sequence:1,issuedAt:100,expiresAt:200,allowed:[tuple],
    revokedKeyIds:[],revokedIssuanceIds:[]};
  const envelope=signPolicy(policy,root.privateKey);
  const anchor={sequence:1,policyHash:hashText(envelope.text),observedAt:150};
  const expected={...common,issuanceId:candidate.issuanceId,sourceCommit:candidate.sourceCommit,
    registryHash:candidate.registryHash,generatorRevision:candidate.generatorRevision,
    manifestHash:hashText(syntheticManifest(candidate)),issuedAt:100,expiresAt:250};
  const approvalEnvelope=authorize(expected,approval.privateKey);
  const artifact=issueWithPolicy(candidate,approvalEnvelope,expected,approval.publicKey,
    signing.privateKey,authority,envelope,anchor,root.publicKey,150);
  const verified=verifyWithPolicy(artifact,approvalEnvelope,expected,approval.publicKey,
    signing.publicKey,envelope,anchor,root.publicKey,150);
  // Replay of the same issuance must be rejected by reservation (no-reuse).
  let replayRejected=false;
  try{
    issueWithPolicy(candidate,approvalEnvelope,expected,approval.publicKey,
      signing.privateKey,authority,envelope,anchor,root.publicKey,150);
  }catch{replayRejected=true;}
  // Cross-registry tuple (TH registry hash substituted) must be denied.
  const th=descriptor('th-p3-money');
  const cross={...candidate,issuanceId:'pl-core-001-synthetic-2',
    registryHash:createHash('sha256').update('pl-core-001-synthetic:'+th.registry.hash).digest('hex'),
    seed:randomBytes(32)};
  const crossExpected={...expected,issuanceId:cross.issuanceId,registryHash:cross.registryHash,
    manifestHash:hashText(syntheticManifest(cross))};
  let crossRejected=false;
  try{
    issueWithPolicy(cross,authorize(crossExpected,approval.privateKey),crossExpected,
      approval.publicKey,signing.privateKey,authority,envelope,anchor,root.publicKey,150);
  }catch{crossRejected=true;}
  return {verified,replayRejected,crossRegistryRejected:crossRejected,
    authoritySequence:authority.checkpoint().sequence,
    scope:'synthetic fixtures only; no actual content issuance, no live keys'};
}
