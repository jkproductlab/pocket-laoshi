# PL-APP-001 grouped remediation report (implementation, not independent QA)

Successor to the reviewed v3 candidates on the same isolated branches.
No deploy, merge, live learners, spend, live keys, production or publication.
Owner preview HOLD; educator/readiness holds unchanged.

## Candidates / bases

- SG branch `dev/pl-app-001-sg`, reviewed candidate
  `71a0640ef9d5de8d394d175c340e6d90d65cc45e`, base PL-027 A8
  `e089c57e8d10bdd77624c183beb6fc66918ed633`.
- TH branch `dev/pl-app-001-th`, reviewed candidate
  `b0dccd0781c9906d754b8f232f7c121d2f81cd4c`, base V035.3.2 TH
  `5483c9114f4c5bffdaa729af5bbccee58b854042`.
- Shared fixture source PL-CORE-001 tested core
  `7005d818b735564596b974e22587c7209961565f`; documentation freeze
  `16f6527fbd4f15519798ac3816824359104d6626`. Fixtures unchanged and
  regeneration-checked byte-identical against the pinned adapter.
- Exact successor SHAs: recorded externally in Register/delivery report.
- Diff boundary: `qa/pl-app-001/` files plus two root packaging-exclusion
  files (`_config.yml`, `.gitattributes`). No existing app, bank, exam,
  cache, storage, workflow, engine or frozen file modified; no engine
  expansion.

## Remediation delivered

1. Save/resume/history: explicit replace/reset confirmation; revision as a
   view over the same session preserving attempts/identities; exact-snapshot
   CAS save/reset covering stale tabs, absent/deleted storage and
   equal-revision distinct sessions, with explicit conflict/readback
   recovery; accurate resume availability after results/back/start/reset;
   reset failure never reported as success; exact position + per-item draft
   resume (all-correct lands on results; skipped items continue
   deterministically); drafts explicitly synthetic-only/manual-review.
2. Restore/replay: normal restore restricted to explicit practice mode,
   numeric fixtures, pinned edition/fixture and allowlisted selection;
   diagnostics never persist, enter revision or overwrite progress;
   `revision === total attempts` invariant incl. MAX_SAFE_INTEGER rejection
   at restore/mutation; v2 migration validates the actual v2 schema and the
   aggregate budget before returning usable state and rejects ambiguous
   history (synthetic only, no app/real-data migration path); v3 slot payload
   explicitly migrated only when exactly allowlisted.
3. UX: unattempted distinct from submitted-blank; localized outcome
   labels/hints and all result/remediation/status text; honest Thai
   question-language label under English chrome; keyboard-accessible
   pause/retry/revision/save-error recovery/reset/complete navigation with
   focus management; no redesign. QA assets concretely excluded from
   deployable/public packaging (`_config.yml` Pages exclude,
   `.gitattributes` export-ignore, no deploy workflow, SW never caches QA),
   not only loopback/noindex.
4. Evidence: core adverse tests plus a deterministic DOM harness (labelled,
   not browser evidence) covering UI save/resume/revision/conflict/reset/
   diagnostics/language flows; fixture regeneration check; owner acceptance
   steps for the untested browser/device walkthrough.

## Limits

Self-tests are not independent review. Browser/device/offline/screen-reader,
educator/native review, hosted CI, operational security and pilot gates
remain separate and are not claimed passed. Educational successor MCQ
incomplete, R8 technical only. Actual learner use, real assessment,
production security, merge/deploy/publication remain NO-GO without separate
owner approvals.
