# PL-CF-006 — exact decimal / inverse-operation experiment

Owner approved experimental CF005 closure and CF006 direction, 20 Dec 2026. Base frozen CF005 de05397e266faf57d0e7cd921c1f476e7c375b0e. This is an isolated content-factory experiment, not app integration or curriculum approval.

## Scope and results
CF001 already exported some decimal fraction-division answers; the new reusable exact rational-to-decimal formatter generalises this capability, without JS noninteger JSON numbers, floating-point arithmetic, or rounding. Supports safe-integer numerator/positive denominator; exact terminating decimal up to 12 places; null otherwise. Canonical decimal strings prohibit exponent, plus sign, leading/trailing zeroes (except zero integer part), negative zero and whitespace. No learner answer matcher or UI changes. All artifacts retain v2 envelope and public/private separation. Explicit registry kind dispatch replaces seed/unit dispatch; each family still requires pinned reconstruction, item allowlist, ledger hash and independent oracle.

| Family (provisional; not validated curriculum) | Domain | Accepted | Excluded | Noninteger answers | Distinct answers |
|---|---:|---:|---:|---:|---:|
| Mean of unsorted measurements (three or four values) | 128 | 81 | 47 | 48 | 36 |
| Missing measurement from mean (two stem contexts) | 128 | 84 | 44 | 53 | 56 |
| Total | 256 | 165 | 91 | 101 | — |

Mean exclusions are nonterminating decimals; inverse exclusions are nonpositive missing lengths. Both use centimetres. No draft-bank anchor equivalence claim for these new operations; provisional objectives only. Distinct answer ratios 44% and 67%, better than old mean (16/155), but repetitive templates, overlapping mathematical structures, no difficulty calibration, and remaining patterned answers. Old family content remains untouched, not yet rebalanced. No extrapolated time savings. Total 2,675 candidates across nine family definitions (not nine unique objectives or launch-ready skills).

## Reproduction
- node content-factory/p6-decimal-demo.mjs /tmp/cf006-source
- python content-factory/validate-p6-decimal.py /tmp/cf006-source
- node content-factory/p6-batch-demo.mjs /tmp/cf006-old
- python content-factory/validate-p6-batch.py /tmp/cf006-old
- node content-factory/package-v2-demo.mjs
- node --test tests/*.mjs (500/500 local); workflow glob tests/*.test.mjs 496/496. Hosted CI not run.
- Old five source/ledger pins unchanged; older two pins unchanged; all nine signed packages verified with ephemeral keys.
- New public/private bytes: 14114/12976 and 17191/16208. Policy/manifest 463/644, 462/643; visited nodes 410/410, 425/425; longest stems 88,130; no diagrams.
- Existing CF005 mean exclusion reason remains frozen; independent oracle now outputs separate 239 nonascending-only / 115 noninteger-only / 213 both. CF005 Python anchor IDs explicitly pinned. No new learner-visible ID policy; IDs remain internal-only by requirement. Other previous findings remain open.
- Registry hash changes even for unchanged families (kind metadata and new entries); previous manifests must use their frozen registry. No migration, live keys, persistent monotonic state, trust lifecycle or semantically trustworthy public-only validation. No direct app, bank, cache, CI workflow or runtime change.

## Grouped independent QA
Recompute full 256-domain oracle using independent arithmetic, check exact format and stem semantics, verify 165 answers incl 101 fractional, 91 exclusions, all nine packages and re-signed tamper cases (private noncanonical decimal, changed stem, public answer/hint, manifest/ledger pins). Verify each old source/ledger pin and frozen branch; inspect explicit dispatch, anchor IDs and exclusion breakdown, measure repeated answer/context patterns and all v2 caps, check public import graph and no new runtime imports. Assess next reusable direction, without accepting curriculum or learner readiness. Educator, PL027, device, production trust, MCQ cue, offline grading/access control, hosted CI and release gates remain open.
