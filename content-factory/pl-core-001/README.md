# PL-CORE-001 — Integrated core prototype (Rounds 1+3, development-only)

Status: experimental-not-for-release. No merge, runtime activation, deployment,
live keys, learner data, spend, or publication. Educator review and operational
security remain separate gates. This is an implementation delivery for
independent review by ChatGPT (Round 2 done; Round 3 remediation awaiting
revalidation); self-tests are not independent QA.

Base: `dev/pl-cf-014-security` at `a55f1c8294ce68c0bc65e7373eef0731d1addac2`
(CF014.4 closeout, descending from CF014.3 `6665cd35` and frozen R8 `d27d38cc`).
Branch: `dev/pl-core-001-integrated`. No existing runtime files/routes were changed;
all new code is under `content-factory/pl-core-001/`.

## Architecture / data contract

- `adapter.mjs` — one versioned contract (`adapterVersion: 2`):
  `listFamilies({locale,topic})`, `descriptor(familyId)`,
  `verifyDescriptor(presented)` (fail-closed identity/cross-registry check),
  `generate(familyId,{index,seed}) -> {publicItem, privateItem}`,
  `mark(privateItem,format,input) -> correct|incorrect|blank|invalid`,
  `submitWorking(...)` (provisional manual rubric, no automated method marks),
  `createSession(requests)` / `restoreSession(serialized,requests)`
  (deterministic replay, reload, hint/solution/revision evidence).
  Public items never contain answer, solution, or misconception codes.
  A single wrong MCQ answer never produces a diagnosis (`diagnosis: null`);
  no private metadata appears in serialized/revision output (internal
  aggregate evidence is a separate explicitly-internal method). Item ids are
  content-derived and versioned; restore recomputes every saved result and
  rejects tampered state; inputs/session structures are bounded. Numeric
  answers: plain integer text only (whitespace/leading zeros accepted;
  currency/decimal/comma/exponent forms invalid). MCQ answers must be an
  exact option id, else invalid.
- `mcq-successor.mjs` — successor percentage MCQ, same stem/percentages as R8,
  ≥2/3 exact misconception distractors (PL-CF-013 M1–M9), ≤1 M10 neighbour,
  private per-option classification. **Bias gate FAILS; family is QUARANTINED
  research-only** — adapter list/descriptor/generate/session reject it; import
  explicitly for research/tests only. The adapter MCQ family is instead
  `sg-p6-na2-mcq-r8-fixture`: frozen R8 generator (untouched) exposed as a
  technical-fixture-only, non-educator family.
- `preserved/` — verbatim-logic copies of SG CF012.2 percentage-change
  (`1a789aa3`) and TH CF012.3F money (`ce475098`) generators. Canonical ledger
  hashes reproduce the pinned identities exactly (see REPORT.md). Registries are
  kept separate; no combined registry was created and no silent cross-registry
  issuance/reissue is possible through the adapter.
- `new-families.mjs` — at most two further bounded families: SG P6 algebra
  (200 items) and TH P3 Thai-first time v2 (200 items, 200 distinct stems),
  each with an independent
  stem-parsing oracle. Objective mapping is provisional.
- `trust.mjs` — CF014.3 synthetic approval/reservation/trust-policy exercise on
  synthetic fixtures with ephemeral keys. No issuance for actual content
  identities, no live trust authority, no production keys, no fallback.
- `evidence.mjs` — reproducible evidence generator (predeclared seeds below).
- `pl-core-001.test.mjs` — successor/adapter/family/trust tests (13 tests,
  incl. Round 3 adverse probes for each Round 2 major).

## Interface compatibility / future runtime integration gaps

Existing contracts were read and preserved, not rewritten: `shared/adaptive.mjs`
(topic summary/session), `shared/revision.mjs` (revision keys/intervals),
`shared/content-pack.mjs` (locale/pack metadata), SG/TH profiles and grading.
The adapter deliberately does not import runtime modules, so storage/cache
namespaces and grading contracts are untouched. Gaps before any runtime use:
public/private transport separation in the app, seed custody/issuance uniqueness,
educator-approved objective mapping, Thai educator language review, device/offline
evidence, and the operational security requirements below.

## Operational security requirements (separately approved, not implemented)

Authenticated anchor/clock, durable reservation ledger, enforced integration
(no direct-call bypass), role-separated key custody, cumulative
revocation/rotation with continuity, recovery procedure, hosted CI gate, and
educator gate. The synthetic proof provides none of these; no production
security is claimed.

## Reproduction commands

```bash
node --test content-factory/pl-core-001/pl-core-001.test.mjs   # 13/13
node content-factory/pl-core-001/evidence.mjs                  # bias/oracle/trust evidence JSON
node --test tests/*.mjs                                        # CF009 baseline 510/510
node --test content-factory/mcq-package.test.mjs               # R8 17/17
node --test content-factory/issuance-proof.test.mjs content-factory/approval-proof.test.mjs \
  content-factory/approved-issuance-proof.test.mjs content-factory/trust-policy-proof.test.mjs  # CF014 21/21
```

Predeclared seeds: dev `sha256("pl-core-001-dev-<i>")`, holdout
`sha256("pl-core-001-holdout-<i>")`, i=0..63, 40 items each (2560/dataset).
Holdout was not used for tuning. Hosted CI was not observed and is not claimed.

## Synthetic sample items (no learner data)

- SG percentage change: "Increase 100 by 5%."
- TH money: "มะลิซื้อสมุดราคา 21 บาท และดินสอราคา 8 บาท ต้องจ่ายเงินทั้งหมดกี่บาท"
- R8 fixture MCQ (technical only): "10% of a number is 71. What is the number?"
- SG algebra: "If x = 3, find the value of 2x + 1."
- TH time: "กิจกรรมเริ่มเวลา 07:00 น. และจบเวลา 07:15 น. ใช้เวลาทั้งหมดกี่นาที"
