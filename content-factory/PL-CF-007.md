# PL-CF-007 — exact answer equivalence and measurement conversion
Owner-approved isolated experimental continuation, frozen base CF006 f005b8570babb9ca418055ab661bb68ee7528702. No merge, runtime integration, release, pilot, live signing keys, deployment, publication or curriculum claim.

## Reusable evaluator
`evaluateExactAnswer(expected,input,mode)` returns correct / incorrect / invalid. Trusted canonical decimal key and explicit mode decimal-only (default) or decimal-or-fraction; invalid key/mode throws, never coerces. BigInt cross-multiplication only, bounded input 64 chars, integer parts and fraction numerator/denominator 18 digits each, decimal scale <=12; denominator positive; no mixed numbers, plus sign, exponent, unit suffix, commas, Unicode, internal whitespace, leading-zero integer parts or expressions. Outer ASCII spaces accepted, learner trailing fractional zeroes and negative zero equivalent to zero; stored keys remain canonical. Fraction syntax permitted only when explicit. No tolerance or rounding, locale parsing, units equivalence, grading UI, network or learner data. Mode is a trusted caller policy, not bound to signed question metadata in this experiment. Caller must verify complete package separately before using supplied answers, never use a public-only verification as correctness. Test-only evaluation returns categorical results, not expected answers; real access control and offline secrecy are still open.

## New families
| Provisional family | Domain / accepted | Excluded | 3dp answers | Distinct answers | Context variant counts |
|---|---:|---:|---:|---:|---|
| ml to L | 50/50 | 0 | 40 | 50 | 18 direct / 21 measuring container / 11 water sample |
| m to km | 50/50 | 0 | 35 | 50 | 16 direct / 18 walking route / 16 route segment |

Two measurement conversion families, fixed unit per family, exactly 100 new candidates (all noninteger; 75 three-decimal-place), 2,775 total across eleven experimental families. All 100 unique answers within their respective family, not a claim of uniqueness across families or pedagogical coverage. Deterministic hash-selected context rather than answer-residue template assignment. Conversion still a single divide-by-1000 operation each; no curriculum/anchor equivalence or difficulty claims. Older mean wording/repetition and formatter edge findings remain frozen, not resolved. No new pedagogical or production approval.

## Reproduce
- node content-factory/p6-conversion-demo.mjs /tmp/cf007-source
- python content-factory/validate-p6-conversion.py /tmp/cf007-source
- python content-factory/validate-exact-answer.py: 11,362 independent Fraction oracle comparisons passed.
- node --test tests/*.mjs: 504/504 (workflow glob 500/500). All 2,775 canonical keys fit evaluator. Hosted CI not run.
- Earlier batch/decimal demo and Python oracles, original fraction/geometry v2 demo: all eleven signed v2 packages verified with ephemeral keys. All nine old canonical ledger/source pins unchanged. Explicit conversion-ledger dispatch, static registry only; old registry manifests must remain with frozen generation.
- New public/private bytes 7105/7822 and 7140/8018; policy/manifest bytes 466/647 and 466/646; visited nodes 255/255 for each; longest stems 77 and 74. No diagrams. Strict public allowlist unchanged; complete verifier rejects re-signed wrong private answer.

## One grouped independent QA
Verify all changed files, frozen CF006 and old pins, exact decimal and fraction policy including boundary, coercion, leading/trailing zero, negative zero, Unicode, slash denominator zero, signed values, arbitrary precision near safe-integer boundary, whitespace and unit policy. Independently compare rational values and all 100 conversion stems, contexts, hints/solutions/answers, 75 3dp and variant distribution. Confirm all eleven packages, re-signed tamper and old registry rejection, public-only signer trust limitation and public verifier import boundary; no expected key or evaluator wired to app. Report grouped results, elapsed effort, remaining risk (including old CF006 issues) and next highest-value reusable capability. Preserve educator, MCQ, offline secrecy/access control, production signing/registry/replay/clock, hosted CI, device and PL027 release gates.
