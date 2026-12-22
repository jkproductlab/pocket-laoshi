# PL-APP-001 — local QA fixture practice

Owner/QA-only isolated prototype. Not learner-facing, pilot, staging,
production, secure exam, curriculum certification or signed issuance.

## Run locally

From the repository root of either candidate branch:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/qa/pl-app-001/?qa=pl-app-001`.
Without the localhost/file host and exact query flag the page stays disabled.
No service worker is registered and no existing Pocket LaoShi route, bank,
exam, storage key or cache is read or written. QA progress uses only
`pocket-laoshi-qa-pl-app-001-v3:<edition>`.

## Fixture boundary

Build-time synthetic items were generated from pinned PL-CORE-001 tested core
`7005d818b735564596b974e22587c7209961565f` (freeze record `16f6527f...`).
Answers/hints/solutions are client-visible for formative QA only. The failed
successor MCQ remains quarantined/absent. SG R8 items appear only under the
explicit technical-diagnostics button; TH has no R8 diagnostics.

## Tests

```sh
node --test qa/pl-app-001/core.test.mjs
```

See REPORT.md, EDUCATOR-PACKET.md, PILOT-READINESS.md and
OWNER-ACCEPTANCE.md. Exact candidate commits are recorded externally in the
Handoff Register/report because a commit cannot contain its own SHA.
