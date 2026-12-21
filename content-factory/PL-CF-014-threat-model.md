# CF014.1 — Offline trust architecture (proposal)
Base: frozen CF011 R8 d27d38cc2d9032bbc28d9f4c64b405ba85f1126f. Synthetic-only. No runtime integration or release.
## Trust boundaries
Generator and CI are untrusted for approval. Builder produces candidate artifacts; independent reviewer checks exact source commit, generator revision, registry fingerprint, schema, public/private digests, objective and evidence. Separate approval key signs canonical authorization binding all these fields, intended audience, expiry and issuance ID. Signer must verify authorization and reconstructed candidate before signing. Verifier receives manifest pin and trusted keys through an independently authenticated approval channel, never from the package itself. No private answer material or seed in public distribution.
## Threats and controls
- Compromised builder or authorized signer: independent approval signature and exact manifest pin; reject unauthorized re-signing and changed candidate.
- Seed prediction/reuse: OS CSPRNG 32 bytes, confidential custody, commitment bound to issuance; reject repeated commitments globally across generator revisions. Length alone does not prove entropy.
- Concurrent issuance, deleted or rolled-back local ledger: transactional unique commitment and issuance ID in one authoritative store, append-only audit chain and externally anchored monotonic checkpoint. Local file locks and hash chains alone cannot detect restored snapshots. Fail closed when anchor unavailable or stale; reserve before signing, burn reservation on failure.
- Replay/downgrade: independently pinned schema, generator revision, registry fingerprint, active version, audience and time bounds. Reject unknown combinations; no automatic fallback. Reissue old families only after explicit approval under new registry; no silent migration.
- Revocation: signed monotonic trust-policy snapshot with expiry and revoked key/issuance IDs; independent latest checkpoint required. Offline verification cannot know revocations newer than its authenticated snapshot; bound freshness and deny when expired.
- CI: synthetic ephemeral keys only, read-only permissions, isolated branch, no deployment; test results evidence not approval. No production secret in logs or artifacts.
## Proof phases
A: canonical approval envelope and independent approval/signing keys; reject tamper, wrong key, expiry, replay and changed pins.
B: synthetic authoritative reservation model with concurrency, cross-directory reuse, rollback and unavailable anchor tests. Explicitly distinguish simulated anchor from real durable service.
C: compatibility and revocation matrix covering numeric CF009 and MCQ R8 separately; no merge.
D: independent Mica exact-head QA; security and educator gates remain separate.
## Acceptance
All positive fixtures pass; all negative cases fail closed with specific causes. No public answer/seed leakage, no persistent verified grading cache, no live credentials, no learner data. Existing numeric and MCQ regressions unchanged. Production key custody, trusted clock, external anchor durability, recovery and approval distribution require separate design and approval; this proposal does not establish operational security.
