# PL-APP-001 pilot-readiness matrix — evidence, not authorization

| Gate | Current evidence | Status / stop condition |
|---|---|---|
| Synthetic fixture integrity | Pinned core 7005d818; registry hashes in fixtures; quarantine test | QA only; educator signoff absent |
| Replay/session | v4 allowlisted restore, CAS save/reset, revision-view, draft/position, adverse + DOM-harness tests | Local only; not authenticated security; browser/device evidence pending |
| Existing app preservation | `qa/pl-app-001/` plus root packaging exclusions (`_config.yml`, `.gitattributes`); separate storage; no SW; no deploy workflow | Verify exact diff independently; future deploy must keep exclusions |
| Content/curriculum | 4 provisional numeric families; educator packet | NO-GO learner use until SG/TH educator approval |
| MCQ | R8 diagnostics only; successor bias NO-GO quarantined | Educational MCQ incomplete |
| E1 TH NT repetition | Carried forward, untouched | Pilot blocker for NT claims |
| E3 client-visible answers | Explicit formative-only label | Secure/real assessment NO-GO |
| Child privacy/safeguarding | Synthetic only, no accounts/tracking/data collection | Any real child data needs owner/legal/safeguarding design |
| Device/offline | No SW; local route only | Physical device + airplane evidence required; no offline claim |
| Accessibility | Labels/focus/aria-live/44px/responsive CSS in code | Browser/screen-reader/device verification pending |
| Operational security | CF014 synthetic only; auth/anchor/custody/revocation unimplemented | Production/issuance NO-GO |
| Rights | Original synthetic fixtures; PL-014 past-paper HOLD unchanged | No past-paper ingestion without licence |
| Teacher/scoring | Manual working rubric; no method marks/diagnosis | Educator/teacher workflow decision required |
| Release | Isolated branches, no deploy/merge | Owner separate preview/pilot/release approvals required |

Stop if: educator rejects objectives/wording; device/offline fails; privacy or
safeguarding scope expands; answers need secrecy; operational issuance is
required; or existing progress/cache/exam isolation cannot be proven.
