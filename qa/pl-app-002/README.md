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
- `th/preview/sw.js` — cache `laoshi-preview-th-v2-20261222-r44`, precaches
  the three PL-APP-002 modules (36 → 39 assets) so QA mode works offline
  like the rest of the preview; `tests/thai-pwa.test.mjs` updated to match.
- `_config.yml` / `.gitattributes` — `qa/pl-app-002` packaging exclusion
  added alongside the retained `qa/pl-app-001` exclusion.

## Isolation (no collision with learner data)

- Only storage written: `pocket-laoshi-qa-pl-app-002-th-v1@<path>` (one QA
  slot, CAS) and ink under
  `pocket-laoshi-qa-pl-app-002-th-ink-v1@<normalized-preview-path>/<itemId>`
  via a namespace-enforcing storage shim for the pad. Ink is scoped by
  normalized preview path + session version + item identity (the item id
  carries its family version): another preview deployment on the same
  origin never sees, shares or resets this preview's QA ink, and reset
  deletes only the current namespace. Learner ink
  (`pocket-laoshi-ink-v1@...`) is never read, written or deleted.
  Pre-correction unscoped QA ink keys are orphaned: never read, migrated
  or deleted by this code.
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

## Correction (22 Dec 2026, on candidate `0602bff9`)

- **Pause exact-resume lock:** while paused, prev/next, check, hint, draft
  input, voice, pad editing and revision navigation are disabled and
  handler-guarded; resume returns to the same index/view/draft/feedback
  (feedback is re-derived deterministically from the latest attempt after
  reload/resume). Back, explicit replace and reset remain available as
  deliberate exits from a paused set. A paused results/revision view has
  an explicit Resume (unpause) button; revision jump stays locked until
  then. Revision resume restores the exact saved index, view, revision
  list order, drafts, hints, attempts and paused flag.
- **Replace/reset CAS:** any existing QA payload, valid or invalid, needs
  an explicit replace confirmation (invalid payloads are never silently
  overwritten or migrated; a storage read failure is reported as
  unavailable, not treated as absent). Replace commits locally only after
  the exact-snapshot CAS save succeeds; a cross-tab conflict or storage
  failure keeps the previous set/setup/draft/feedback/pause and offers
  Load saved (conflict, visible in every QA view) or retry (storage).
  Reset CAS-deletes the session first, then only this namespace's ink; a
  conflict/storage failure deletes nothing, and an ink-deletion failure
  keeps Reset available to retry ink only. Replace keeps this namespace's
  per-item ink; reset clears it. A cross-tab `storage` event never
  auto-replaces an in-session set: it surfaces the conflict and offers
  Load saved, preserving draft/feedback/pause/voice/focus/screen; in
  setup it refreshes resume/reset availability in place.
- **Screen ownership:** while QA is entered it is the only visible
  section. Legacy async init/recovery/language re-renders still update
  legacy state/DOM but never unhide a legacy section, steal focus, bind
  learner ink or checkpoint practice over QA (`preview.mjs` `show()`
  defers to QA; a QA `MutationObserver` re-hides any legacy section
  another path unhides, without re-rendering QA, so handlers/draft/
  feedback/pause/voice are not duplicated or reset). Entry is idempotent
  and cancels legacy speech (shared synth); exit stops QA voice, unbinds
  the QA pad and restores the legacy section visible at entry with focus.
  Language change inside QA re-renders QA chrome in place (voice stops;
  focus/draft/feedback/pause preserved); outside QA it only relabels the
  entry. Confirm dialogs focus Cancel first and return focus on cancel.
- **Browser evidence pending (explicit):** no live browser/device/
  screen-reader/offline check has been run for this correction. The DOM
  harness (including its fake `MutationObserver`/storage-event dispatch)
  and CSS/static checks are labelled harness evidence only and are not a
  substitute. Hosted CI not run; no workflow added/edited.
