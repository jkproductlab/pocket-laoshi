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
  (numeric), plus the frozen R8 diagnostic (local-only, in-memory, never
  saved, never in revision). Quarantined successor `sg-p6-na2-mcq-core` is
  rejected. Variation beyond the two topics: seven sub-variant buckets
  (percentage plain/SGD × increase/decrease; algebra evaluate/solve/word)
  with seeded round-robin rotation over a 48+48-item pool; same seed replays
  the exact stable item identities, a different seed rotates the selection.
- `sg/preview/pl-app-002-fixtures.mjs` — generated fixture pool (see
  `generate-fixtures.mjs` here for byte-identical regeneration from the
  pinned core adapter). Synthetic/formative only; answers client-visible.
- `sg/preview/pl-app-002.mjs` — QA section injected into the existing app
  flow (Learn-tab entry button, existing header/nav/styles). Deterministic
  feedback/hints, revision view, pause/resume/reset in one QA-namespaced
  storage slot with exact-snapshot CAS; no learner history/session/practice/
  revision/mission/points/ink key is read or written, and there is no
  migration or regrading of learner data. Existing banks, routing, working
  pad, voice tutor, missions and points are untouched (`preview.mjs`
  unmodified).
- `sg/preview/index.html` — QA CSS (existing tokens, 44px targets,
  ≤480px single-column options) + module script tag only.
- `sg/preview/sw.js` — cache `r47`, precache extended 31 → 34 assets so the
  QA mode also works offline; existing offline behaviour preserved.
  (`pwa.mjs` diagnostics still look for the older `r38` cache name — known
  pre-existing cosmetic drift, left untouched.)
- `tests/pl-app-002-sg.test.mjs` — integration tests incl. a labelled
  fake-DOM harness (not browser/device evidence) and CSS width checks.
- `tests/sg-pwa.test.mjs` — precache count/revision updated 31→34, r46→r47.
- `_config.yml` — `qa/pl-app-002` excluded from any Pages build, like
  `qa/pl-app-001`.

## Limits

DOM harness + CSS text checks are not browser, device, screen-reader or
offline-render evidence. Hosted CI not run. Educator/curriculum review,
pilot and release gates unchanged.
