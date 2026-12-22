# PL-APP-002 SG — synthetic QA practice inside the SG preview flow

Owner-approved 22 Dec 2026. Isolated branch `dev/pl-app-002-sg` from the
validated PL-APP-001 SG successor `9995fabceeee3f300ddb25a3e904a21c9a8bde68`
(base `e089c57e`). No merge, deploy, staging, workflow edit or real learner
data. Learner use/pilot/production remain NO-GO without separate approvals
and educator review.

## What changed

- `sg/preview/pl-app-002-adapter.mjs` — versioned adapter (contract
  `pl-app-002-sg-v1`) over the pinned PL-CORE-001 engine (`7005d818`).
  Eligible SG families: `p6-percentage-change`, `sg-p6-algebra-core`
  (numeric only). Quarantined successor `sg-p6-na2-mcq-core` is rejected.
  Variation beyond the two topics: seven sub-variant buckets
  (percentage plain/SGD × increase/decrease; algebra evaluate/solve/word)
  with seeded round-robin rotation over a 48+48-item pool; same seed replays
  the exact stable item identities, a different seed rotates the selection.
  Revision resume is exact: entering revision snapshots the stable queue
  identities, position and per-entry base attempt counts, so a revised item
  becoming correct never shrinks/moves the queue, the all-correct end state
  resumes to results, and restore re-derives the queue to reject tampering.
- `sg/preview/pl-app-002-fixtures.mjs` — generated numeric fixture pool
  (fixtureVersion 2; see `generate-fixtures.mjs` here for byte-identical
  regeneration from the pinned core adapter). Synthetic/formative only;
  answers client-visible. No diagnostic items/data/execution ship in the
  preview bundle or precache.
- `r8-local-harness.mjs` + `r8-fixtures.mjs` + `r8-local.test.mjs` — the
  frozen R8 diagnostic set retained only as a separate local test harness
  under `qa/pl-app-002` (excluded from Pages via `_config.yml`), never
  imported by `sg/preview`, never hosted, never precached. Run explicitly:
  `node --test qa/pl-app-002/r8-local.test.mjs`.
- `sg/preview/pl-app-002.mjs` — QA section injected into the existing app
  flow (Learn-tab entry button, existing header/nav/styles), reusing the
  shared visual working pad (`shared/working-pad-ui.mjs`) and shared voice
  tutor hooks (`shared/voice.mjs`, permission-gated question/hint/solution).
  QA ink uses a path-scoped QA-only pack namespace
  (`qa-pl-app-002-sg-v1`) with explicit confirm/cancel cleanup and
  reset/replace deletion; learner pad/voice/ink are unchanged and working
  is never auto-marked. Replace/reset require explicit confirm/cancel with
  exact-snapshot CAS captured when the confirm is shown; cross-tab changes,
  storage failures and readback mismatches are reported accurately with no
  false success and no silent overwrite/loss (pause/exit stay open when a
  save fails). Screen ownership: while QA is open, legacy async
  boot/recovery and storage-event screen changes are recorded and kept
  hidden, focus is pulled back into QA, mount is idempotent, and exit
  restores the exact latest legacy screen with its drafts untouched;
  draft/hint/feedback/pause/voice state restore exactly on resume.
  No learner history/session/practice/revision/mission/points key is read
  or written, and there is no migration or regrading of learner data
  (`preview.mjs` unmodified).
- `sg/preview/index.html` — QA CSS (existing tokens, 44px targets, working
  pad/voice/confirm styles mirroring the learner surfaces) + module script
  tag only.
- `sg/preview/sw.js` — cache `r48`, precache 34 assets (shared pad/voice
  modules already precached) so the QA mode also works offline; existing
  offline behaviour preserved. (`pwa.mjs` diagnostics still look for the
  older `r38` cache name — known pre-existing cosmetic drift, untouched.)
- `tests/pl-app-002-sg.test.mjs` — integration tests incl. reviewer repros
  (revision resume, confirm/CAS, storage failure, pad/voice, screen
  ownership) in a labelled fake-DOM harness (not browser evidence) and CSS
  width checks.
- `tests/sg-pwa.test.mjs` — precache revision updated r47→r48.
- `_config.yml` — `qa/pl-app-002` excluded from any Pages build, like
  `qa/pl-app-001`.

## Limits

Browser/device/screen-reader/offline-render verification is **pending** —
DOM harness + CSS text checks are not browser evidence. Hosted CI not run.
Educator/curriculum review, pilot and release gates unchanged.
