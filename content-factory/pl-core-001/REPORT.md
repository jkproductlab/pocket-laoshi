# PL-CORE-001 — delivery report (Rounds 1+3 implementation, not independent QA)

Verdict by gate:

| Gate | Result |
|---|---|
| Successor MCQ misconception target (≥2/3, ≤1 neighbour) | PASS — 2560/2560 items both datasets, misconception rate 68.0% dev / 68.5% holdout (R8 was ~2.6%) |
| Successor MCQ option-only bias gate (1062 rules, max ≤0.30) | **FAIL — NO-GO for this family; frozen R8 retained** |
| Preserved CF012 SG/TH identities | PASS — pins reproduce exactly, registries separate |
| New SG algebra / TH time families | PASS as bounded prototypes — oracle 200/200 each; educator mapping pending |
| Unified adapter/harness | PASS — SG+TH, correct/wrong/blank/invalid, hint, revision, reload replay, malformed/duplicate rejection |
| Trust boundary synthetic exercise | PASS as synthetic proof only — verify/replay/cross-registry rejection; no production security claim |
| Baseline regressions | 510/510 CF009, 17/17 R8, 21/21 CF014 (run unchanged at pinned bases, reported separately) |
| Merge/release/runtime/deploy/live keys/learner data/publication | NO-GO — none done or claimed |

Blockers: 0 for the integrated prototype delivery. Majors: 1 — successor MCQ
bias gate failure (below). Warnings/minors in RISK-REGISTER.md.

## 1. Intelligent MCQ

R8 confirmed from source: stem "p% of a number is A. What is the number?",
p ∈ {10,20,25,40,50}, 40 items/seed, wholes on a unit grid, 1062-rule detector
(`mcq-answer-bias.mjs`), thresholds target ≤0.28 / warning ≤0.30 / fail >0.30.

Successor keeps stem/percentages/ranges and requires ≥2 exact misconception
distractors (M1, M2, M4, M5, M6, M6b, M7, M8a/b/c, M9; M3 excluded — ratio
<0.3 for all p≤50, implausible per PL-CF-013) and ≤1 M10 neighbour, with
private per-option codes, exact answers, worked solutions, position balance
10/10/10/10 per seed, and cue-scored candidate selection.

Evidence (`evidence.mjs`, predeclared disjoint seeds, 64×40=2560 per dataset):

- Dev: oracle 2560/2560, positions 640×4, ranks [448,704,704,704],
  distance ranks [609,799,768,384], max rule `divisible:5` **33.23% — FAIL**.
- Holdout: oracle 2560/2560, positions 640×4, ranks [448,704,704,704],
  distance ranks [587,821,768,384], max rule `divisible:5` **33.29% — FAIL**.
- Per-stratum maxima are higher (exploratory, n=512/stratum): rank 0 is only
  feasible for p∈{40,50} (only M9/M8b sit above the whole), so rank-0
  concentration there is structural; p∈{10,20,25} can never have rank 0.

Tradeoff, stated plainly: misconception values are deterministic ratios of the
whole, so they cannot share the unit grid that made R8's neighbours
divisibility-neutral. For p∈{10,20,40} the whole is always a multiple of 5
while misconception values often are not, producing the `divisible:5` cue.
Cue-scored selection reduced the maximum from ~56% (naive misconception
selection) to ~33%, but not below the 0.30 ceiling. Thresholds were not
relaxed and holdout was not tuned on. **Recommendation: NO-GO successor
family; retain frozen R8.** Round 2 may test whether a different percentage
set (including p>50, where M5 sits above the whole) or a different stem
changes the structural bound — that is new scope, not a silent fix.

## 2. Curriculum families

- SG `p6-percentage-change` (CF012.2, `1a789aa3`): preserved identity,
  objective, locale en-SG, provenance; canonical pin
  `1c73fb30…ba6182` reproduces exactly; 200 items.
- TH `th-p3-money` (CF012.3F, `ce475098`): preserved identity, objective
  (2551/2560), locale th-TH, provenance; pin `1319701b…bdbdf` reproduces
  exactly; 200 items. No Thai percentage, no 2568 equivalence claim.
- New SG algebra (200) and TH time (200): bounded, original wording,
  independent stem-parsing oracles 200/200 each. Objective IDs are provisional
  local identifiers, not official curriculum references.
- Coverage: see COVERAGE.md. No full-curriculum claim.

## 3. Unified contracts / harness

Adapter v1 covers family/locale/topic/objective selection, numeric + MCQ
generation, public/private separation, deterministic marking
(correct/incorrect/blank/invalid distinct), hint/solution reveal, revision
queue without single-answer diagnosis, structured working as provisional
manual rubric (no automated method marks), session serialize/restore replay,
and malformed/unsupported/duplicate/tampered-descriptor rejection. Existing
runtime files, adaptive/storage/cache namespaces and grading contracts are
unchanged. Tests: 9/9.

## 4. Trust boundary

Pinned registry identities are verified fail-closed; cross-registry
presentation is rejected; CF014.3 synthetic approval/reservation/trust policy
exercised on synthetic fixtures (verify true, replay rejected, cross-registry
tuple rejected). No issuance for actual content identities, no live authority
or keys, no fallback or runtime integration. Operational requirements are
listed in README.md; no production security is claimed.

## 5. Testing

- `node --test content-factory/pl-core-001/pl-core-001.test.mjs` — 9/9.
- `node content-factory/pl-core-001/evidence.mjs` — dev/holdout bias, oracle,
  misconception, per-stratum, preserved pins, new-family oracles, trust.
- Baselines unchanged at pinned bases: `node --test tests/*.mjs` 510/510;
  R8 `mcq-package.test.mjs` 17/17; CF014 four security files 21/21.
- Negative tests: tamper/cross-registry descriptor, unknown family/format,
  duplicate item ID, malformed session, missing seed, out-of-range index,
  invalid numeric forms ($/decimal/Thai unit suffix), trust replay.
- Hosted CI not observed; not claimed. Educator, device/offline, and
  operational-security gates not executed — labelled incomplete, not passed.

## 6. Diff inventory

New files only, all under `content-factory/pl-core-001/`:
README.md, REPORT.md, COVERAGE.md, RISK-REGISTER.md, adapter.mjs,
mcq-successor.mjs, new-families.mjs, trust.mjs, evidence.mjs,
pl-core-001.test.mjs, preserved/percentage-change.mjs,
preserved/percentage-change-ledger.mjs, preserved/th-money.mjs.
No existing file modified. Base `a55f1c82`; candidate commit recorded in the
Register handoff.


## Round 3 remediation (ChatGPT Round 2 review, 22 Dec 2026)

Round 2 verdict: CONDITIONAL GO isolated remediation only, NO-GO freeze as
delivered; 47/47 tests, 800/800 numeric, bias FAIL confirmed incl. fresh
33.72%. Round 3 preserves Round 1 commit `6c510f9` and fixes all five major
groups in one commit on the same branch. The successor was NOT tuned and the
0.30 ceiling was NOT lowered.

1. **Quarantine + R8 fixture.** Successor `sg-p6-na2-mcq-core` is no longer
   listed and descriptor/generate/familySize/session reject it
   (`quarantined-family`); it is reachable only by explicitly importing the
   research-only `mcq-successor.mjs`. The adapter MCQ path now exposes the
   frozen R8 generator (untouched, `d27d38cc`) as
   `sg-p6-na2-mcq-r8-fixture`, status
   `technical-fixture-only-non-educator-experimental`, with versioned
   content-derived identity. MCQ harness is therefore technical-fixture
   complete; the misconception-successor educational goal remains NO-GO /
   deferred (not silently replaced).
2. **Replay integrity.** Adapter v2 restore strictly validates bounded shape,
   exact keys, version and public-item identity, and recomputes every saved
   result from the regenerated private answer. Tampered result
   (incorrect→correct), `attempts:null`, extra keys, wrong version and
   oversized payloads are rejected. Invalid non-string/oversized attempts are
   stored canonically (`inputKind`) and survive reload as invalid, never
   blank. No private codes/answers in serialized or revision-queue output;
   internal aggregate evidence is a separate explicitly-internal method.
3. **Cross-seed identity.** Item ids are
   `<family>@v<version>:<128-bit content digest>` over family/version/
   registry/stem/options. Reviewer seeds independent-a/b at index 0 now yield
   different ids; same-seed replay is stable; 80/80 unique across 2 seeds×40.
   No raw seed/answer embedded. Applies to R8 fixture without modifying the
   frozen generator.
4. **Descriptor provenance/pins.** `verifyDescriptor` requires exact key sets
   and exact match of every field incl. registry `sourceCommit`/`provenance`
   (40-zero commit rejected). Local families carry deterministic content
   digests (algebra `67261496…`, TH time v2 `276344c8…`) and registry hashes,
   recomputed and checked fail-closed on load; R8 sourceHash is the frozen
   generator file sha256 (`c0196df9…`, test-verified). Evaluated candidate
   commit is recorded externally in the Register/report (no self-referential
   pin, no issuer certification claim). Old ledger hashes/namespaces and
   cross-registry rejection preserved.
5. **Option membership.** MCQ input must be exactly one of the item's option
   ids; `not-one-of-the-options`/non-strings are `invalid`, blank stays
   `blank`, unknown format is rejected even with blank input. Private option
   codes are never learner-facing (successor quarantined; R8 fixture has none).

Warnings resolved in the same batch: SG currency word problems carry
adapter-level `SGD` display unit (family unit `number-or-SGD`; canonical
CF012 bytes/pin `1c73fb30…` unchanged); TH time v2 reparameterised to
200/200 distinct stems (was 170/200) with version/digest/oracle updated and
provisional mapping retained; bounded schema throughout (session ≤64 items,
≤100 attempts/item, input ≤256 chars, working ≤10000, serialized ≤1MiB,
exact request/descriptor keys); numeric formatting contract documented in
adapter/README (plain integer, whitespace/leading zeros accepted, currency/
decimal/comma/exponent/Thai-numeral forms invalid). No learner-facing grade
or curriculum claim is made.

Round 3 tests: `pl-core-001.test.mjs` 13/13 (9 original updated + 4 adverse
probe groups). Baselines rerun in full for Round 3 (see README commands):
CF009 `tests/*.mjs`, R8 `mcq-package.test.mjs`, CF014 four security files —
exact counts recorded in the Register handoff. Hosted CI/educator/device/
operational-security gates remain incomplete, labelled not passed.
