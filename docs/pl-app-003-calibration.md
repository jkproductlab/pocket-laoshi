# PL-APP-003 — calibrated Percentage + Algebra practice (SG)

Base candidate `91f27e629dbff7822bfedea012d13e9c0212d8ed`; pinned engine
`7005d818b735564596b974e22587c7209961565f` immutable. TH unchanged. No
staging/release/merge in this change; parent handles GitHub/Register.

## Audit first
`qa/pl-app-003/audit.mjs` recomputes all 96 existing numeric fixtures from
their stems (see `qa/pl-app-003/AUDIT.md` + `audit.csv`): 48 percentage
(4 subtopics × 12) + 48 algebra (3 × 16), 96/96 correct, 0 duplicate
stems/IDs, all 96 tier-unlabelled. Gaps: no find-the-whole, no
percentage-change-as-percent, no change-amount-alone, no simplification,
single-variable small substitution only, no unknown interpretation, narrow
operand scales, repeated contexts.

## Calibrated synthetic pool (`pl-app-003-calibration-v1`)
Separate generated pool; frozen core and legacy banks are not mutated.
252 items = 7 objectives × 3 tiers × 12:

- Percentage: find whole given part + percent; percentage
  increase/decrease (find the percent); increase/decrease amount (find the
  amount, not the new total).
- Algebra: simplify linear expressions without brackets; substitution
  (two unknowns at Standard/Challenge); whole-number-coefficient linear
  equations; unknown interpretation in context.

Tiers are **internal calibration labels only** — Basic / Standard / PSLE
Challenge — not official levels or a mastery/syllabus claim. Basic uses
friendly percents and tens/hundreds; Standard hundreds with 15/35/45%-style
percents; Challenge thousands-scale contextual operands and less friendly
percents. Every item carries versioned calibration metadata (version, tier,
objective, steps, scale) and a worked bar-model (percentage) or units
(algebra) approach.

## Tier policy
Mixed practice allocates 30% Basic / 50% Standard / 20% PSLE Challenge by
largest-remainder rounding (ties: Standard, then Challenge, then Basic).
14 questions: raw 4.2/7.0/2.8 → floors 4/7/2 → extra seat to the largest
remainder (Challenge .8) → **4/7/3**. Tier-specific practice (Basic-only
etc.), topic practice (Percentage/Algebra, mixed tiers) and single-objective
practice are also offered. Objectives cycle evenly within a set (mixed 14 =
2 per objective). If a requested tier/objective slice cannot fill the count
without repeats, adjacent tiers fill in (Basic→Standard→Challenge,
Standard→Basic→Challenge, Challenge→Standard→Basic) and every substitution
is recorded in selection metadata, shown in the UI, persisted, and verified
on restore — fallback is never silent.

## Determinism, grading, isolation
Stable item IDs hash the calibration version + objective + tier + canonical
parameters; same seed + mode + count replays the exact selection. Grading
accepts an optional matching unit (`25%`, `$300`, `300 dollars`), rejects a
mismatched unit as invalid, compares decimals exactly, and accepts any
equivalent simplified linear expression (`3 + 5x` = `5x + 3`). Sessions use
their own QA storage key and ink pack with exact-snapshot CAS save/reset,
exact revision-queue resume, shared working pad and voice tutor; learner
history/missions/points/revision are untouched. No hosted R8/diagnostic
content; `qa/pl-app-003` is excluded from the site build; the three new
preview modules are precached (cache r49).

## Limitations
Synthetic/formative only, answers client-visible; not an exam, not
educator-validated, no difficulty evidence from real learners yet.
Browser/device/screen-reader verification pending (fake-DOM tests are not
browser evidence).
