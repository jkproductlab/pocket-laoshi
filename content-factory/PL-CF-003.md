# PL-CF-003 — experimental package hardening
Approved isolated development. No merge, publication, pilot, deployment, runtime
ingestion, third family or real signing credentials. No learner package is released.

Run:
```sh
node content-factory/package-demo.mjs
node --test tests/*.test.mjs tests/pl027-a1.mjs tests/pl027-a2a.mjs tests/pl027-a2b.mjs tests/pl027-a3.mjs
```

Two pinned family registry entries bind objective, revision, seed, exact old source
hash, count, ID prefix and units. Source validation is exact canonical equality to
a trusted reconstructed frozen build, not a generic JSON Schema engine and not a
new independent arithmetic oracle. Unknown fields, changed provenance, seed,
cognitive demand, items, exclusions and hash fail even when attacker recomputes
the old hash. Earlier Python independent oracles remain unchanged and required.
New canonical encoding v1 restricts types to plain JSON with safe integers
(decimal numbers represented by strings), sorted object keys, preserved array
order; not RFC 8785. Canonical byte parser rejects duplicate-key and noncanonical
representations. Canonical ledger rejects key-order-equivalent parameter objects,
validates minimal family identity and seed; production-grade resource limits and
cross-language canonical interoperability not implemented. Both existing families
are adapted in a shipped build-only module; 297 fraction and 881 geometry items
unchanged. Fraction exclusions shape-mapped, not entire old package byte-identical.

Ed25519 manifest binds canonical question+answer artifact digests, external
trusted public-key fingerprint, pinned registry hash, source revision, status,
count and encoding. Test keypair generated in memory; never exported or saved.
Public verifier does not import answer-bearing generators and checks signature,
manifest contract, digest, canonical form, item fields/unique IDs and diagram
coordinate contract (top-left origin, y-down). Build-side full verifier checks
both artifacts against registry-backed source. Signature authenticates trusted
signer, not educator correctness. Trust-root provisioning, signer custody,
revocation/rotation, rollback/session pinning, dependency separation and hostile
input size limits are still design gates. Do not embed the builder or source
bank in a public bundle. A validly signed manifest is not launch approval.

Numeric-only demonstration: question artifact allowlist includes ID, stem, unit,
format and geometry diagram; answer/hint/solution in separate private artifact,
no MCQs or misconception metadata leaked. Question itself remains mathematically
solvable; public digest of complete private artifact is not encryption. Private
artifact must be stored and served separately with access controls, not simply
put next to public files. Offline marking would require local answers or
deferred server marking; cannot promise answer secrecy while giving offline
instant grading. No runtime loader, data transfer, UI, encryption or device test.

CF-001/002A/002B untouched, all CF-1–5 and PL-027 gates tracked. Professional
educator approval deferred to pre-launch; AI QA not a substitute. Mica to verify
full exact commit, old oracles, signature and recomputed-hash tamper rejection,
wrong trust key, validly re-signed bad content, canonical identity, allowlists and
coordinate contract. Record measured active QA and remaining release risks.
