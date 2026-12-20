# PL-CF-004 — consolidated experimental safeguards
Owner approved isolated hardening only. Frozen prior code unchanged. Run:
```sh
node --test tests/*.test.mjs tests/pl027-a1.mjs tests/pl027-a2a.mjs tests/pl027-a2b.mjs tests/pl027-a3.mjs
node content-factory/package-v2-demo.mjs
```
New v2 wrappers retain CF-003 v1 artifacts inside a second authenticated manifest.
Verify outer and inner signatures over bounded bytes before parsing; bind inner
manifest/signature and registered canonical ledger hash. Explicit limits per
registered family envelope: 8 KiB each manifest, 1 MiB each artifact, JSON depth
24, nodes 100,000, decoded strings 4,096 UTF-16 units; display stem/alt 1,024,
nonblank and no angle brackets/control characters. Exact envelope fields and
Ed25519 public KeyObject only. No exposed service, streaming parser, concurrency
budget or DoS certification; re-evaluate limits for future families. Old v1
verifier remains frozen and is not the untrusted ingress path.
Public verifier authenticates signer + structure + policy, NOT academic or
semantic correctness; trusted signer can still sign wrong plain text. Complete
build-side verifier compares both artifacts to trusted reconstruction. UI must
render stem/alt as text (e.g. DOM textContent), not HTML, regardless of checks.
Diagram coordinates pinned top-left, y-down. No rendering or device tests.
Registered ledger strict item allowlist + exact nested equality to trusted
reconstruction, canonical clone and recursive freeze; caller changes have no
effect. Existing canonical hash values pinned in v2. Generic future family schema
registration is still required; not a generic schema engine.
Version/expiry policy: caller supplies trusted public KeyObject, active family
version, trusted epoch-second clock, revoked-key ID list. Enforce exact version,
not-before, expiry exclusive, max seven-day test lifetime, revoked key rejection.
Within active window replay allowed; no persistent monotonic version store,
trust-root provisioning, live signer, revocation distribution or reliable device
clock yet. Production design: offline trusted root and signed rotating signer
registry; authorized build service/HSM, private keys never on clients; atomic
manifest activation with monotonic version state; retain explicitly authorized
session-pinned older packages without allowing general rollback; rotate/revoke
with authenticated policy updates, fail closed on expired policy for online
assessments. Synthetic test policy not production trust system.
Canonical encoding remains restricted JS v1, no Unicode normalization; object
keys sorted UTF-16 code units, string JSON escaping incl. lone surrogates,
safe integers only, arrays ordered. Test vectors cover integer-like keys,
astral vs BMP ordering, composed/decomposed forms and lone surrogate. No
cross-language compatibility claim.
Offline practice: future user-opt-in package may include local answer material for
instant feedback; explicitly treat it as inspectable, not secret. Separate mode
from online assessed scores. Online assessment: serve only sanitized prompts;
server retains answer store, marks authenticated submissions and pins session
version, controls access/rate, no answer artifact/client generator. Offline formal
assessment would need deferred grading; no assertion of tamper-proof offline
results. No actual server, client bundle, private artifact store, real credentials
or runtime ingestion built. Enforce module/asset boundary at integration (public
verifier has no generator imports; build-only modules must never ship).
QA: verify both v2 registered families, signed tampering, key/version/expiry policy,
bounded resource probes, immutable ledger, frozen prior paths and full regressions.
After acceptance and separate approval, group additional experimental objective
families rather than opening a round for each item. All PL-027 and CF findings,
teacher review, hosted CI, release/security and device requirements retained.
