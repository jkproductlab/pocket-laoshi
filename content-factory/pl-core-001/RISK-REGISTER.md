# PL-CORE-001 risk register / open work

## Major

- M-1 Successor MCQ bias gate FAIL (dev 33.23%, holdout 33.29%, ceiling 0.30;
  top rule divisible:5). Structural: misconception ratios leave the unit grid;
  rank 0 feasible only for p∈{40,50}. Family NO-GO, frozen R8 retained.
  Round 3: family QUARANTINED research-only (adapter rejects it); frozen R8
  exposed as technical fixture only. Successor remains deferred NO-GO.
  Possible future directions (new scope, owner/educator decision): p>50
  strata, different stem, or educator-accepted diagnostic-vs-bias tradeoff.
  Do not relax thresholds silently.

## Warnings

- W-1 Per-stratum bias maxima 41–48% (n=512/stratum, exploratory). Pooled gate
  is the frozen criterion; strata must be reported, not hidden.
- W-2 Misconception code concentration: M10 in ~96% of items (exactly 2
  misconception distractors usually), M9 ~20% of distractors, M5/M7/M8c rare.
  Educator plausibility review pending; no code exceeds 40% of distractors.
- W-3 New-family objective mapping provisional; TH time indicator unmapped;
  Thai wording not educator-reviewed. No curriculum claim.
- W-4 Preserved CF012 numeric contract is plain-integer only ($/decimal/Thai
  suffix invalid). Adapter preserves it; runtime UX decision still open.
- W-5 Trust exercise is synthetic only: caller-trusted root/anchor/clock,
  in-memory authority, direct-call bypass exists in CF014 proof modules.
  Operational requirements in README.md are unimplemented.

## Minor

- m-1 Successor generation is slow (~0.7s/seed) due to cue scoring; acceptable
  offline, not for runtime.
- m-2 Single MCQ template retained (as R8); context variety is future work.
- m-3 Adapter objective IDs are local provisional identifiers; a governed
  objective registry does not yet exist.

## Incomplete gates (labelled, not passed)

Educator review (SG + Thai), hosted CI, physical-device/offline evidence,
operational security implementation, runtime integration, seed custody.

## Round 3 closed (Round 2 majors 1–5 + warnings)

Default successor exposure, replay trust, seed-independent identity,
descriptor provenance gaps, option-membership grading, SG unit labelling,
TH duplicate stems and unbounded schema — all fixed with adverse-probe tests
(see REPORT.md Round 3). Remaining: M-1 successor bias (deferred), W-1/W-2
successor research warnings, W-3 educator mapping, W-5 synthetic-only trust.
