# PL-CF-005 — grouped SG P6 experimental numeric expansion
Owner approved five new families, one consolidated QA. No production or pilot.
Frozen CF-004 branch unchanged; this branch adds five static registry entries and
extends four factory modules only (registry, builder, ledger and policy). Existing
source/ledger hashes, banks, assets, and application untouched. Registry digest
changes with added entries: old synthetic manifests do not verify under the new
registry and remain verifiable with prior frozen branch; no live package exists.
New families use the existing v2 bounded verifier, with no new ingress path.

Reproduce from repository root (temporary folder outside tracked tree):
```sh
node content-factory/p6-batch-demo.mjs /tmp/cf005-source
python3 content-factory/validate-p6-batch.py /tmp/cf005-source
node content-factory/package-v2-demo.mjs
node --test tests/*.test.mjs tests/pl027-a1.mjs tests/pl027-a2a.mjs tests/pl027-a2b.mjs tests/pl027-a3.mjs
```
Demo generates ephemeral test keys and writes only private experimental source
JSON to the optional local path (not signed packages); delete it after review.
Independent Python oracle reconstructs domain, answers, stem/solution and key
shape, explicit exclusions, canonical hash (ASCII keys), original anchor keys.
Five objectives provisionally mapped to PL-001 existing bank evidence; 40
anchor numerics/keys, not claim stems or contexts preserved. Ratio anchors in
choir/recipe contexts converted to beads; mean uses abstract recorded values
and 5 direct-text anchors, not diagram-based anchors. No broader syllabus claim.

| Family | Domain | Accepted | Excluded | Anchors |
|--|--:|--:|--:|--:|
| Whole number order of operations | 512 | 512 | 0 | 8 |
| Percentage of whole | 99 | 85 | 14 | 9 |
| Equivalent ratio | 120 | 68 | 52 | 10 |
| Liquid volume/capacity | 512 | 512 | 0 | 8 |
| Arithmetic mean | 722 | 155 | 567 | 5 |
| Total | 1965 | 1332 | 633 | 40 |

Noninteger percentage/ratio-unit/mean and nonascending mean data excluded by
explicit experimental domain rules; not curricular restrictions. Repetition
and cognitive demand uncalibrated. Numeric-only; no MCQs or new diagram renderer.
Each new source hash is canonical ledger hash, pinned in static registry; item
allowlist, frozen trusted reconstruction, immutable ledger, v2 signed manifest
policy and public/private separation reused. No signer keys saved or live.
Max new public 110,565 B, private 99,921 B, max visited artifact nodes 2,565,
longest stem 130, max manifest 639 B, policy 469 B in demo; within v2 bounds.
No alt text (no diagram). Prior geometry remains largest. Full seven-family
numeric candidate total 2,510 across seven objectives, not unique educational
skills or learner-ready items. Educator review before launch, not experiments;
hosted CI, live trust lifecycle, UI/device, access control and CF/PL-027 gates open.
