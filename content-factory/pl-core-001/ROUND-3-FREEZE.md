# PL-CORE-001 — Round 3 independent review and experimental freeze

Date: 22 Dec 2026 SGT. Owner-approved three-round consolidated workflow. **Conditional GO for frozen experimental development prototype only. NO-GO learner use, release or operational runtime.**

## Immutable tested baseline
- Candidate: 7005d818b735564596b974e22587c7209961565f, dev/pl-core-001-integrated. Round 1 6c510f9f3b2f23abe525a33da08a5c068b947599 preserved; CF014 closeout a55f1c8294ce68c0bc65e7373eef0731d1addac2 preserved. GitHub compare verified nine modified files versus Round 1, all under content-factory/pl-core-001; versus CF014 closeout, exactly thirteen added files, no modified existing file, behind 0. Frozen R8 and prior security code unchanged. This document freezes the tested SHA; documentation does not extend test evidence to new code.

## Independent revalidation
- Locally fetched source/dependencies of exact candidate via GitHub. Node v24.24.0: integrated 13/13 and four CF014 security test files 21/21 (34/34 current independent tests).
- Original adverse probes: failed family excluded from default list, generate and session reject; R8 technical fixture explicitly labeled; saved wrong->correct and attempts:null rejected; same-seed identity stable and independent seed A/B different; tampered CF012 sourceCommit rejected; registry content pins checked by supplied tests; arbitrary MCQ input is invalid; unknown format denied with blank. All five original major groups verified fixed in the isolated harness.
- Independent arithmetic reconstructed from rendered stems, not generator answer fields: 800/800 across SG percentage, TH money, SG algebra, TH time; four marking cases tested per item (800/800 groups); all four families 200 distinct stems and 200 distinct IDs. Currency stems carry SGD display unit. Two new independent R8 fixture seeds ("reviewer-r3-0" and "reviewer-r3-1", SHA256) produced 80/80 actual selected-option correct values and 80/80 unique IDs.
- Mica reported current CF009 baseline 510/510, R8 17/17 and CF014 21/21. CF009 full suite not independently retrieved/rerun; R8 17/17 independently ran at Round 1 and R8 files unchanged, not rerun at Round 3. Hosted CI not observed.
- Successor MCQ remains research-only NO-GO: Round 2 independently reproduced 33.23% dev/33.29% holdout/33.72% fresh versus 30% ceiling; remediation quarantined but did not retune or lower gate. R8 is technical-only/educational MCQ incomplete, not a released educational substitute.

## Residual limitations / freeze decision
Two additional edge cases found on independent Round 3 review, both fail closed (not false correct results):
1. Oversized all-whitespace string (257 spaces) is marked blank before size check, then serialized as invalid-input; restore rejects the inconsistent attempt. Before runtime integration, enforce length/type bound before whitespace blank classification and test serialize/restore of oversize whitespace.
2. Valid per-item/session maximums (64 items x 100 attempts x 256-character strings) can produce a 2,013,977-character snapshot, exceeding the 1,048,576 restore cap. Restore rejects it. Before learner-facing integration, enforce a coherent aggregate serialized budget before mutation or adjust safe limits consistently; test maximum permitted session round-trip and storage quota handling.

These are explicit development-only replay/availability warnings; restrict synthetic harness fixtures to short normal inputs and snapshots within the bound, and do not treat all declared per-field maxima as simultaneously usable. No blocker or major from Round 2 remains in the ordinary isolated prototype; no warning waived for real learner use. Local state is not authenticated: recomputing grades does not protect against someone who rewrites the input and grade consistently. Production checkpoint/clock, durable authoritative ledger, key custody, enforced integration, revocation/root rotation, actual issuance and educator approval remain open. Device/offline tests and live UI integration remain unexecuted. No full curriculum claim. No real learner data, runtime, merge, deployment, spend, keys, publication or release. Future integration must address residual warnings and release gates; not another automatic micro-development loop.

## Disposition
Close PL-CORE-001 experimental integrated development milestone only. Retain exact SHA as tested freeze; separate, owner-approved next scope for app integration/pilot readiness, educator review, operational security and real-device tests. Do not alter frozen branches or deploy without separate decision.
