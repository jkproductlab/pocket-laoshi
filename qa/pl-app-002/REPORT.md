# PL-APP-002 TH — implementation report

Implementation only, for independent review. Exact candidate SHA and full
test evidence are in the owner deliverable report
(`pl-app-002/deliverables/th-report.md` in the workspace, outside the repo).
No merge/deploy/staging/workflow/publication; learner use, pilot and real
assessment remain NO-GO without separate owner approvals. Educator/native
Thai review of money/time objectives remains pending (provisional IDs).

Limitations: DOM harness is not browser/device/screen-reader/offline
evidence; hosted CI not run (no workflow added/triggered by this task);
pool adds ~147 KB to the preview precache; QA entry is visible in the
development preview (labelled synthetic, isolated storage).

Correction 22 Dec 2026 on `0602bff9`: QA ink scoped by normalized preview
path + session version + item (reset deletes only the current namespace;
learner and other-preview ink untouched; pre-correction unscoped QA ink
orphaned, not migrated/deleted); pause locks prev/next and all answering/
navigation surfaces for exact resume, including paused revision with an
explicit unpause; revision resume restores exact index/view/list/draft/
pause/feedback; replace/reset are explicit-confirm + exact-snapshot CAS
(invalid payloads included, cross-tab/storage failures keep the previous
set and offer Load saved/retry, ink-deletion failure keeps Reset for ink
retry); screen ownership defers legacy async/language/recovery unhide,
focus, learner-ink binding and practice checkpoint while QA is entered,
with a QA observer backstop and storage-event conflict notice that never
auto-replaces an in-session set. Cache bumped r43 -> r44 for the changed
modules. Browser/device/screen-reader/offline evidence remains explicitly
pending: the labelled DOM harness is not browser evidence. No merge/
deploy/staging/workflow/publication; learner/pilot/production NO-GO.
