# PL-CF-002B — isolated geometry portability trial
Owner revised educator-review timing: professional approval is required before
launch/content certification, not before bounded experimental development.
No production, pilot, merge, ingestion, or alteration of frozen content.
Existing CF-002A rank warnings and all PL-027 gates remain open.

Reproduce:
```sh
node content-factory/build-geometry.mjs > /tmp/cf002b.json
python3 content-factory/validate-geometry.py /tmp/cf002b.json
node --test tests/*.test.mjs tests/pl027-a1.mjs tests/pl027-a2a.mjs tests/pl027-a2b.mjs tests/pl027-a3.mjs
```
SG P6 L-shaped composite area, nine original GEO-028–036 anchors, numeric-first.
Nine paired outer dimensions from the anchors, 11 cut widths × 11 cut heights
(including equality and out-of-bound cases). 1,089 combinations, 881 valid,
208 explicitly excluded because the cut is not strictly contained in both
dimensions. Width/height orientation specified to avoid ambiguous stems.
Integer square-centimetre keys, complete worked solutions and polygon data.
Independent Python oracle decomposes into two rectangles and checks shoelace
area; checks all declared domain points, units, stems, solutions, polygon,
and original anchor metadata. No rendered diagram or learner test yet.
No MCQs generated. Single stem family, no claim of 881 objectives or curricular
breadth. Experimental IDs distinct from frozen bank, no runtime loader.

Reusable bounded-family ledger enforces unique parameter tuples and item IDs,
one disposition per input and hash. Geometry and an adapter to the frozen
fraction family both use it (the adapter test reproduces all 297 original
fraction candidates byte-for-byte in the same order, and 664 exclusions);
original fraction generator/format untouched. Geometry has no option shuffle;
seed is only report metadata, not additional variation. This is a reusable
pattern demonstration, not strict release schema, signed manifest, or answer
protection. All such package and runtime gates remain open.

QA: reproduce exact commit and compare additions with frozen 002A, measure
automation runtime and active human review time, validate and tamper with
recomputed hash (wrong key/unit, polygon, omitted/excess input, duplicate
identity, incorrect exclusion). Independently assess prompt ambiguity and
representative boundary diagrams, not curriculum certification. Maintain
educator backlog for all families; record provenance and defer actual
qualified educator validation to pre-launch.
