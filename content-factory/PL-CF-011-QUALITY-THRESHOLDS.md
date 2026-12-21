# R7.3 Experimental MCQ quality thresholds
Proposed engineering criteria, not educator certification. Freeze before independent holdout evaluation.

- Four-option random baseline: 0.25. For each predeclared option-only rule use expected success with uniform tie-breaking and random fallback when no option matches. Evaluate both match and complement strategies where meaningful.
- Target <=0.28; warning >0.28 and <=0.30; fail >0.30. Apply to maximum rule accuracy, not average across rules. Report rule count, top rules, sole-match support and precision; investigate concentrated shortcuts even below aggregate threshold.
- Development sample: at least 64 distinct synthetic seeds, 40 items each. Independent holdout: at least 64 fresh independently selected synthetic seeds, no overlap, frozen generator and detector commit. Report overall and percentage-conditioned results; small strata are exploratory and require larger independent samples before acceptance.
- Both aggregate datasets must pass the 0.30 ceiling; warnings require explicit review. No tuning on holdout; any revision requires fresh holdout.
- Report seed-cluster bootstrap confidence intervals for leading rules (resample whole seeds, not individual items), with reproducible analysis randomness. Intervals are descriptive, not simultaneous guarantees; multiple rule search and dependence preclude interpreting nominal intervals as proof of no bias.
- Require exact arithmetic oracle, unique positive integer options, 10 correct positions and 10 numerical ranks per position/rank per 40-item seed, deterministic reconstruction, grading parity and frozen numeric regression. Any failure blocks experimental acceptance.
- Detector coverage is finite; passing does not establish absence of all shortcuts or educational validity. Educator review of distractor plausibility and curriculum fit remains separate.
- R7.4 must implement the deterministic gate and report missing/invalid evidence as failure. Independent QA owns holdout selection and verifies results. No production keys, learner data, merge, deployment, publication or curriculum claim.
