# CF014.4 — Experimental security checkpoint closure

Date: 2026-12-22 SGT. Owner authorized review and consolidation. This is a documentation-only closure of the isolated synthetic proof, NOT a production security approval.

## Immutable checkpoint and scope
- Frozen academic base: d27d38cc2d9032bbc28d9f4c64b405ba85f1126f (CF011 R8).
- CF014.1 threat model: cfd37b7897503d3721283da689ff8d4ff03b19b3.
- CF014.2 approval/issuance proof: a204361c7fe086096e3abbb893e4a6831492aaf9 (conditional experimental QA).
- CF014.3 trust-policy proof and independently tested freeze: 6665cd35b4dd1c3d259e0479e9db740fd35110d5.
- Branch dev/pl-cf-014-security. GitHub compare confirmed ten additive files versus R8, zero modified/removed, and no divergence. Mica independently reported 190/190 exact blob SHAs at CF014.3 and no runtime imports of the trust-policy proof. This closure document does not change the frozen code or extend its QA to a new runtime.
- Preserve the above SHA as the tested baseline; successor work must be separately scoped/approved and independently reviewed. No merge, production deployment, runtime activation, pilot, live credentials, learner data, learner-facing publication or curriculum/security certification.

## QA disposition
Source: Mica-App CF014.3 independent report, reviewed from owner's attached Report.md and reconciled with Notion PL-CF-014 (2026-12-22). Exact tested SHA above. Conditional GO for isolated synthetic only, not production.
- Security fixtures 21/21 (10 preceding, 11 policy).
- Numeric CF009 regression 510/510; R8 MCQ regression 17/17.
- Independent additional probes 34/34, including deliberately reproduced limitations. A pass for a limitation probe does NOT mean the limitation is resolved.
- 0 blockers, 0 major, 4 warnings, 3 minor. Hosted CI not observed. No real infrastructure, device/UI, learner data or production security tested.

## Findings and disposition
| ID | Residual finding | Disposition / future acceptance gate |
|---|---|---|
| W1 | Caller supplies trusted anchor, clock, root and expected approval; simultaneous rollback cannot be detected locally. | OPEN, blocks real issuance. Authenticate independent latest checkpoint and trusted clock; durable monotonic state; stale, unavailable, fork, rollback and recovery tests. |
| W2 | Revocation reinstatement and root rotation lack continuity rules; no revocation publication, key custody or recovery. | OPEN, blocks real issuance. Approved cumulative revocation/reinstatement policy, role-separated custody and audited rotation/recovery; continuity tests and authenticated distribution. |
| W3 | Direct synthetic functions bypass opt-in policy gate; in-memory reservation not durable or globally unique. | OPEN, blocks real issuance. One enforced issuance/verification path, one durable authoritative transactional store, atomic unique issuance/seed reservations and external checkpoint; concurrency, cross-instance, bypass and burn-on-failure tests. |
| W4 | Hosted CI not observed; test credentials, clock and lifetime bounds are illustrative. | OPEN, blocks release assurance. Exact-head CI with least privilege, recorded evidence, operational freshness limits defined and reviewed. |
| m1 | Expiry and premature approval share one error message. | Documented; separate reason codes before operational observability acceptance. |
| m2 | Empty signed allowlist is valid and denies all issuance/verification. | Documented safe deny-all semantics; no fallback permitted. |
| m3 | 64-entry list cap and 32 KiB policy envelope cap are synthetic engineering limits. | Documented; production limits require explicit sizing/availability assessment. |

No warnings are waived by this closeout. Actual CF009/R8 registry identities are not certified by synthetic compatibility fixtures. An attacker controlling both caller trust inputs and root can be trusted by the proof; these are explicit model boundaries, not proven protections. Production key custody, independent approval, educator review and release authorization remain separate mandatory gates.

## Next workstream recommendation (not an implementation approval)
Return to CF013 educational quality on a separate successor branch from frozen R8. Confirm exact stem, percentages, ranges and generator behavior before adopting Hana's misconception taxonomy. Predefine a bounded diagnostic-distractor experiment, fresh holdout and option-only bias gates (per percentage stratum), private misconception metadata, and educator rubric. Do not modify the frozen R8 or CF014 checkpoint. Keep SG/TH curriculum boundaries and no learner use until independent academic/security approval.
