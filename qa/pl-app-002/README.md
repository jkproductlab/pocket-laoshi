# PL-APP-002 TH — numeric QA practice inside TH preview

James-approved 22 Dec 2026. Isolated branch `dev/pl-app-002-th` from
PL-APP-001 TH successor `688520bd430a70f9d1c4c4f25c24349c4a460e28`
(base `5483c911`). No merge/deploy/staging/workflow/new repo/spend/real data.

## What changed

- `th/preview/pl-app-002-pool.mjs` — generated full eligible TH pool from
  pinned PL-CORE-001 `7005d818` (adapter v2): `th-p3-money` v1 ×200 +
  `th-p3-time-core` v2 ×200, numeric, th-TH. Regenerate byte-identically
  with `qa/pl-app-002/generate-pool.mjs` + `PL_CORE_ADAPTER` (see header).
- `th/preview/pl-app-002-core.mjs` — versioned adapter
  (`pl-app-002-th-numeric` v1) + pure session core: pool validation against
  the pin, seeded deterministic rotation over the full 400-item pool
  (mixed money/time interleave or family-only, 4–40 items), stable
  session/item identity, replay-from-seed validation, deterministic
  marking (Arabic/Thai digits, commas, optional บาท/นาที unit;
  blank vs invalid), Thai-first feedback/hints, revision view over the
  same session, pause/resume, drafts, exact-snapshot CAS save/reset.
- `th/preview/pl-app-002.mjs` + `th/preview/index.html` — QA entry in the
  existing Learn page and a QA section in the same app flow/design,
  following `#language` routing (Thai-first; stems are Thai). Reuses the
  working pad and voice tutor. Existing banks, MCQ flow, NT route, nav,
  progress, mission/points/revision and language behaviour are untouched.
- `th/preview/sw.js` — cache `laoshi-preview-th-v2-20261222-r43`, precaches
  the three PL-APP-002 modules (36 → 39 assets) so QA mode works offline
  like the rest of the preview; `tests/thai-pwa.test.mjs` updated to match.
- `_config.yml` / `.gitattributes` — `qa/pl-app-002` packaging exclusion
  added alongside the retained `qa/pl-app-001` exclusion.

## Isolation (no collision with learner data)

- Only storage written: `pocket-laoshi-qa-pl-app-002-th-v1@<path>` (one QA
  slot, CAS) and ink under `pocket-laoshi-qa-pl-app-002-th-ink@` via a
  prefix-enforcing storage shim for the pad.
- Learner history/progress/revision/mission/points/practice/journal keys
  are never read or written; no migration or regrading of existing data;
  foreign/tampered QA payloads are rejected, not migrated.
- Answers are client-visible: formative QA only, never a secure exam,
  issuance, or learner record. The QA entry is visible in the development
  preview Learn page and labelled synthetic/QA-only.

## Tests

- `node --test qa/pl-app-002/core.test.mjs qa/pl-app-002/app.dom.test.mjs`
  — integration + labelled DOM harness (not browser/device evidence).
- Baselines unchanged in count: TH `tests/*.test.mjs`, PL-APP-001 QA,
  core/CF009/CF014 in the pinned core tree. See `REPORT.md`.
