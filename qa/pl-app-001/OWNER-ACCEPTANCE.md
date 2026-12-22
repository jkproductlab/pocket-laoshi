# PL-APP-001 owner acceptance checklist (not yet performed)

Use a local checkout of each exact candidate; do not deploy. These steps are
the SG/TH smoke walkthrough that automated DOM-harness tests do not replace.

- [ ] SG and TH pages stay disabled without `?qa=pl-app-001` and on non-local hosts.
- [ ] Enabled localhost page shows QA/formative/client-visible boundary.
- [ ] Family and mixed practice start 8 questions; starting again over a saved
      session prompts to replace, and Cancel preserves the saved session.
- [ ] Correct, incorrect, submitted-blank, invalid and unattempted are distinct
      in feedback and results; unattempted solutions stay hidden.
- [ ] Hint, solution, retry and revision view work in the same session
      (attempt history grows, never resets); no diagnosis/mastery claim.
- [ ] Pause, reload, resume lands on the exact question/screen with draft
      answer/working restored; all-correct resume lands on results.
- [ ] Two tabs: saving in one, then acting in the stale tab, shows a conflict
      with recovery choices and overwrites nothing. Deleting saved data in
      one tab is not silently recreated by the other.
- [ ] Reset prompts, deletes only the QA session, and resume disappears;
      existing app progress unchanged.
- [ ] SG R8 is diagnostics-only (never saved, never in revision, practice
      resume unchanged afterwards); TH has no R8; quarantined successor absent.
- [ ] 360px, tablet and desktop layouts; keyboard-only completion including
      pause/retry/revision/save-error recovery/reset/results navigation.
- [ ] Thai/English toggle on TH: chrome localizes, Thai question language is
      honestly labelled under English; units SGD/THB/minutes clear.
- [ ] Offline/airplane behaviour recorded honestly (no offline claim expected).
- [ ] Screen reader / physical device checks recorded separately.
