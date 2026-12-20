# PL-CF-002A — experimental rank selection

Based on frozen CF-001 c73986aa68fe07901b49b98cfd012175ea9a5b49. No changes to
CF-001 generator, original banks, app, caches, CI or runtime. No publication.

Reproduce:
```sh
node content-factory/build.mjs cf002 > /tmp/cf002-source.json
python3 content-factory/validate.py /tmp/cf002-source.json
node content-factory/select.mjs cf002 > /tmp/cf002-selection.json
python3 content-factory/validate-selection.py /tmp/cf002-source.json /tmp/cf002-selection.json
node --test tests/*.test.mjs tests/pl027-a1.mjs tests/pl027-a2a.mjs tests/pl027-a2b.mjs tests/pl027-a3.mjs
```
Repeat source and selection with seed alternate. For this bounded family the
maximum mathematical-rank-balanced subset is 36/76 (nine per rank), also nine
per answer letter. Original rank counts [3,16,20,37]; possible ranks' capacities
[9,16,21,48]. Bipartite matching attains the upper bound imposed by the nine
families capable of rank zero; no invented options, no duplicates, all omitted
MCQs logged. Forty not selected remain numeric candidates. This is a family-level
sample selection, not a guarantee for arbitrary short practice sets. Balance
does not prove plausible distractors; original conditional QA warnings persist.

Separate upcoming educator gate: review misconception labels, actual selected
options, magnitude, representative solutions, difficulty, objective and language.
Record educator identity/qualification, scope, disposition, and actual minutes;
AI review is preparatory only. Only after educator disposition and Mica's
independent QA should a second bounded objective be implemented. Proposed
geometry measurement word problems (existing curriculum mapping and source
anchors to be confirmed); numeric-first, exact-unit oracle, distinct context and
units, same coverage/exclusion and provenance conventions. No broad generation.

Release-package design gate: explicit strict versioned schemas for family, item,
manifest, exclusions and selection; reject unknown fields and unregistered
objective/template revisions and validate canonical serialization; bind package
hash, approved registry snapshot, generator/validator revisions and approvals to
separately verified signature from authorized build signer. Verification before
ingestion; key rotation/revocation and rollback planning. No signing/ingestion
implemented here. Build artifacts include answers and are private; distribution
requires separate threat model, sanitized prompts and protected marking (offline
assessment limitations must be explicit). No claim of runtime answer protection.
