# PL-CF-001 — experimental build-time content factory

Isolated proof of concept derived from PL-027 A8 (e089c57e8d10bdd77624c183beb6fc66918ed633).
No application import, public content, deployment, curriculum certification or bank replacement.
The existing nine original SG P6 fraction-division anchors (FPR-010–018) are read only;
their keys are regression fixtures. Curriculum mapping is provisional. Procedural demand,
difficulty calibration and marks are separate; no marks assigned in this experiment.

## Reproduce
```sh
node content-factory/build.mjs > /tmp/cf001.json
python3 content-factory/validate.py /tmp/cf001.json
node content-factory/build.mjs alternate > /tmp/cf001-alt.json
python3 content-factory/validate.py /tmp/cf001-alt.json
node --test tests/*.test.mjs tests/pl027-a1.mjs tests/pl027-a2a.mjs tests/pl027-a2b.mjs tests/pl027-a3.mjs
```

No third-party dependencies. Node emits deterministic JSON with SHA-256 of UTF-8
compact payload; Python uses exact Fraction arithmetic independently of JS integer
cross-products. Both seeds must reconcile the full bounded domain. Seed changes
option order only, not item identity. Revisions belong in the item namespace.
Generated artifacts are ephemeral, not release packages. No migration or runtime
loader; future work needs schema validation, signed manifests and session pinning.

31 reduced proper fractions, denominators 2–10, 961 ordered pairs. Like-denominator
pairs and answers not positive/exact within 3 decimal places or above 10 are explicitly
excluded. 297 numeric candidates; 76 have four distinct exact options, 221 numeric-only.
664 excluded pairs are itemized; all alternative exclusions logged. The filter is a
prototype display-domain decision, not a curriculum rule. MCQ alternatives express
candidate mathematical misconceptions; semantic credibility remains unvalidated.
No rounding/rescaling/fabricated alternatives to force four options. No claim that
these are 297 distinct objectives or ready-to-publish questions.

The initial anchor set has nine items for one objective; this is a capability comparison,
not measured productivity savings. Mica should independently review the domain and
sample by risk (boundary cases, answer near 1, exact decimal, distractor collisions,
numeric-only, exclusions), and measure active QA minutes, material defects and
rejected candidates. Educator must validate the family, calibration and misconception
interpretation. A second objective/grade portability trial is separate, pending evidence.
