# CF014.3 — Synthetic trust policy and revocation checkpoint
Base: CF014.2 a204361c7fe086096e3abbb893e4a6831492aaf9 (Mica conditional GO, isolated synthetic only). Existing modules and frozen R8 source unchanged.
## Proof
- Separate ephemeral Ed25519 policy root signs restricted canonical policy; approval and signing keys are independently pinned by DER SPKI SHA-256 fingerprints and all three roles must be distinct.
- Policy binds schema, source commit, registry digest, generator revision, experimental status/audience and approved key pair as a complete tuple. No fallback or cross-tuple mixing. Numeric and MCQ fixture identities are illustrative; they do not certify the actual CF009/R8 registries.
- Explicit revoked approval key, signing key, issuance ID and policy root rejection. An independently supplied latest sequence AND policy text hash deny older, future or same-sequence divergent signed snapshots. Both issuance and verification pass the policy gate before existing approval/issuance checks. Denied issuance does not reserve.
- Synthetic integer seconds: max policy lifetime 300, anchor observation age 60; policy expiry exclusive. Unknown/unavailable anchor fails closed. These bounds are illustrative, not production SLAs.
- Verify manifest metadata equals approved identity; positive and negative fixtures use ephemeral keys and synthetic artifacts only. Private answer text and seed never returned.
## Validation
Run in content-factory:
    node --test approval-proof.test.mjs issuance-proof.test.mjs approved-issuance-proof.test.mjs trust-policy-proof.test.mjs
Developer local: 21/21 (10 existing, 11 new). Full numeric and R8 tests and independent QA required. Hosted CI status must be separately observed.
## Boundaries
Anchor, clock, policy root and exact expected approval are trusted inputs from outside the artifact. This proof has no authenticated real checkpoint service, persistent monotonic state, production key custody, authoritative clock, revocation publication or recovery. A stale anchor and clock supplied together can still accept an old signed policy (explicit test); only an externally authenticated fresh anchor can prevent this. No assumption that revocation is irreversible across root-authorized newer snapshots; policy governance must define cumulative revocation/reinstatement and root rotation. In-memory reservation is not a globally durable service. Earlier synthetic functions remain callable directly; this is not an enforced runtime integration. No production security or curriculum claim, deployment, pilot, live keys, student data, release or publication.
