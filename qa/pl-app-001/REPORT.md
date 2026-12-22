# PL-APP-001 implementation report (not independent QA)

## Candidates / bases

- SG branch `dev/pl-app-001-sg`, base PL-027 A8
  `e089c57e8d10bdd77624c183beb6fc66918ed633`.
- TH branch `dev/pl-app-001-th`, base V035.3.2 TH
  `5483c9114f4c5bffdaa729af5bbccee58b854042`.
- Shared fixture source PL-CORE-001 tested core
  `7005d818b735564596b974e22587c7209961565f`; documentation freeze
  `16f6527fbd4f15519798ac3816824359104d6626`.
- Exact candidate SHAs: recorded externally in Register/delivery report.
- Diff boundary: new files only under `qa/pl-app-001/`; no existing app,
  bank, exam, cache, storage, workflow or frozen file modified.

## Delivered

1. Successor session v3 fixes both replay warnings: type/length before blank
   classification (>256 spaces invalid and round-trips), and a 262,144-char
   aggregate serialized budget checked before mutation and at serialization.
   Rejected mutations are atomic. Explicit v2 migration recomputes valid data
   and rejects oversized/ambiguous history rather than truncating it.
2. Local gated QA practice for SG percentage-change + algebra and TH money +
   time: family/mixed selection, 8 questions, correct/incorrect/blank/invalid,
   hint, solution, retry, revision queue, pause/save/reload/resume/reset.
3. Separate QA storage namespace, quota/conflict recoverable snapshot, no
   service worker/fetch/account/tracking/external API.
4. SG R8 technical diagnostics only; failed successor quarantined/absent.
5. Educator packet, pilot-readiness matrix and owner acceptance checklist.

## Limits

Self-tests are not independent review. Browser/device/offline, educator,
hosted CI, operational security and pilot gates remain separate and are not
claimed passed. Actual learner use, real assessment, production security and
commercial readiness remain NO-GO.
