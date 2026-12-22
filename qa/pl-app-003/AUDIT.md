# PL-APP-003 audit — existing 96 numeric fixtures

Base candidate 91f27e629dbff7822bfedea012d13e9c0212d8ed; pinned engine
7005d818b735564596b974e22587c7209961565f (immutable, not mutated).
Method: every stem parsed and answer recomputed independently
(`qa/pl-app-003/audit.mjs`); stored answers/solutions not trusted.
Steps = conceptual operations (percentage: find change/multiplier then
apply; evaluate: multiply then add; solve/word: undo add/subtract then divide).

## Counts
Total: 96; correct on independent recomputation:
96/96; incorrect/unparsed: 0.
Distinct stems: 96; distinct item IDs:
96; duplicate stems: 0;
duplicate IDs: 0.

| Family | n |
|---|---|
| p6-percentage-change | 48 |
| sg-p6-algebra-core | 48 |

| Subtopic | n |
|---|---|
| percentage-increase | 12 |
| percentage-decrease | 12 |
| percentage-increase-sgd | 12 |
| percentage-decrease-sgd | 12 |
| algebra-evaluate | 16 |
| algebra-solve | 16 |
| algebra-word | 16 |

| Tier label | n |
|---|---|
| unlabelled | 96 |

No fixture carries a difficulty/tier label — calibration cannot be read
off the existing pool; PL-APP-003 adds internal Basic/Standard/PSLE
Challenge labels in its separate synthetic pool only.

## Ranges, answers, steps
| Subtopic | n | operand range | answer range | distinct answers | steps |
|---|---|---|---|---|---|
| percentage-increase | 12 | 5-340 | 105-442 | 12 | 2 |
| percentage-decrease | 12 | 5-380 | 77-342 | 11 | 2 |
| percentage-increase-sgd | 12 | 5-420 | 189-546 | 12 | 2 |
| percentage-decrease-sgd | 12 | 5-460 | 121-414 | 11 | 2 |
| algebra-evaluate | 16 | 1-9 | 7-69 | 16 | 2 |
| algebra-solve | 16 | 1-51 | 4-12 | 9 | 2 |
| algebra-word | 16 | 2-79 | 6-15 | 10 | 2 |

## Objective mapping
- percentage-increase: provisional.sg-p6-na2.percentage-change / apply % increase to find new amount
- percentage-decrease: provisional.sg-p6-na2.percentage-change / apply % decrease to find new amount
- percentage-increase-sgd: provisional.sg-p6-na2.percentage-change / apply % increase in SGD context
- percentage-decrease-sgd: provisional.sg-p6-na2.percentage-change / apply % decrease in SGD context
- algebra-evaluate: provisional.sg-p6.algebra-core / substitution into ax+b
- algebra-solve: provisional.sg-p6.algebra-core / solve ax+b=c or ax-b=c
- algebra-word: provisional.sg-p6.algebra-core / reverse multiply-then-add word problem

## Gaps found (addressed by the calibrated pool, legacy pool unchanged)
- No find-the-whole given part + percentage.
- Percentage items always ask for the new amount: never the percentage
  increase/decrease itself, and never the increase/decrease amount alone.
- No simplification of linear expressions; substitution is single-variable
  ax+b with x in 3-8 only; equations are ax±b=c with small operands only.
- No unknown-interpretation in context (what the letter counts).
- Operand scales are narrow (percentage bases 100-460; algebra answers
  4-69): no thousands-scale contextual items, no tier spread.
- Contexts repeat verbatim (bicycle/bag) across all SGD items.
