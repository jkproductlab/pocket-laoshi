# PL-APP-001 — local QA fixture practice (grouped remediation)

Owner/QA-only isolated prototype. Not learner-facing, pilot, staging,
production, secure exam, curriculum certification or signed issuance.
Owner preview remains on HOLD; no deploy/merge/live use is authorized by
this candidate.

## Run locally

From the repository root of either candidate branch:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/qa/pl-app-001/?qa=pl-app-001`.
Without the localhost/file host and exact query flag the page stays disabled.

## Packaging exclusion (concrete, not just loopback/noindex)

QA assets under `qa/pl-app-001/` are excluded from deployable/public
packaging by repository configuration, verified by `core.test.mjs`:

- Root `_config.yml` excludes `qa/pl-app-001` from Jekyll/GitHub Pages builds.
- Root `.gitattributes` marks `qa/pl-app-001/** export-ignore`, excluding it
  from `git archive` release tarballs.
- No workflow deploys anything (the only workflow runs tests; it contains no
  deploy/pages/artifact-upload step), and the existing service workers never
  cache QA assets.
- The loopback/file + `?qa=pl-app-001` gate and `noindex` remain as
  defence-in-depth only. Any future deploy pipeline must keep these
  exclusions; do not add a deployment that publishes the repository root
  without them.

## Session semantics (v4 payload, one QA slot per edition)

Storage key `pocket-laoshi-qa-pl-app-001-v3:<edition>` is retained so there
is exactly one QA slot; the payload is now sessionVersion 4. A v3 payload in
the slot is explicitly migrated on resume only if it is an exact allowlisted
numeric selection, otherwise it is left untouched for reset/explicit replace.
There is no v2 or real-data migration path in the app (v2 migration exists in
core for synthetic test data only).

- Practice sessions are explicit mode `practice`, numeric fixture items only,
  pinned edition/fixture, allowlisted family (first 8) or mixed (4+4)
  selection. Restore rejects anything else, including R8/subset payloads.
- SG R8 diagnostics are mode `diagnostic`: never serialized, saved, restored,
  or entered into revision/practice progress. TH has no diagnostics. The
  failed successor MCQ remains quarantined/absent.
- Starting new practice over a saved session (or unsaved in-tab changes)
  requires explicit replace confirmation; cancelling preserves the saved
  session. Reset likewise confirms, is compare-and-swap against the exact
  snapshot read when the prompt opened, and is verified by readback — a
  failed reset is reported as failure, never success.
- Save/reset are exact-snapshot compare-and-swap: stale tabs, deleted
  storage, and equal-revision different sessions are recoverable conflicts
  with explicit recovery choices (retry / load saved / replace mine), never
  silent overwrites or recreations. Readback mismatch is reported untouched.
- Revision is a view/filter over the same session: original attempts and
  item identities are preserved; new attempts append to the same history.
  Unattempted questions are distinct from submitted-blank, are not revision
  items, and can be continued deterministically from results.
- Position (screen/view/index/revision queue) and per-item drafts are saved,
  so pause/reload resumes exactly, including landing on results when the
  saved screen was results. Drafts are synthetic-QA-only; working is
  manual-review only (submitted working stored as digest + status, no
  automated method marks or diagnosis). Draft save state is always labelled.
- `revision` always equals total attempts; restore/migration reject any
  other value including `Number.MAX_SAFE_INTEGER`.
- TH interface toggles Thai/English; questions/hints/solutions remain Thai
  and are labelled as such under English chrome. All result, remediation and
  status text is localized.

No service worker is registered by the QA page and no existing Pocket LaoShi
route, bank, exam, storage key or cache is read or written.

## Fixture boundary

Build-time synthetic items were generated from pinned PL-CORE-001 tested core
`7005d818b735564596b974e22587c7209961565f` (freeze record `16f6527f...`).
Regeneration check: see `generate-fixtures.mjs` (byte-identical diff against
the pinned core adapter is the pass condition). Answers/hints/solutions are
client-visible for formative QA only.

## Tests

```sh
node --test qa/pl-app-001/core.test.mjs qa/pl-app-001/app.dom.test.mjs
```

`app.dom.test.mjs` is a deterministic DOM harness, not browser/device
evidence. See REPORT.md, EDUCATOR-PACKET.md, PILOT-READINESS.md and
OWNER-ACCEPTANCE.md. Exact candidate commits are recorded externally in the
Handoff Register/report because a commit cannot contain its own SHA.
