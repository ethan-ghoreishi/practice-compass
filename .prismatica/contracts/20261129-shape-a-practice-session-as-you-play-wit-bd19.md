---
id: 20261129-shape-a-practice-session-as-you-play-wit-bd19
title: Shape a practice session as you play, with simpler feedback and class material
issue: https://github.com/ethan-ghoreishi/practice-compass/issues/64
intent: 20261129-shape-a-practice-session-as-you-play-wit-bd19
tier: heavy
stage: review
baseline:
  commit: 4c7f61068ee76d83e6991f5a772575f47af95f60
  branch: main
branch: change/20261129-shape-a-practice-session-as-you-play-wit-bd19
worktree: /Users/Ehsan/workspace/active/practice-compass-lanes/20261129-shape-a-practice-session-as-you-play-wit-bd19
builder: claude
planHash: a52103818cd0ee20962e92a50069961eda13cb632993bb64ea79fa79c5672ff1
allowedPaths:
  - src/pages/SessionPlan.tsx
  - src/pages/RoutineRunner.tsx
  - src/pages/ActiveBlock.tsx
  - src/pages/CloseBlock.tsx
  - src/pages/ItemDetail.tsx
  - src/pages/NewItem.tsx
  - src/pages/StartBlock.tsx
  - src/pages/Lessons.tsx
  - src/pages/Today.tsx
  - src/pages/Settings.tsx
  - src/pages/Materials.tsx
  - src/pages/Repertoire.tsx
  - src/components/ArchiveRefresh.tsx
  - src/components/Attachments.tsx
  - src/components/ItemForm.tsx
  - src/components/ItemMaterial.tsx
  - src/components/ItemNotes.tsx
  - src/components/ReferenceEditor.tsx
  - src/components/LessonReconcile.tsx
  - src/components/QuickAdd.tsx
  - src/components/RoutineDuration.tsx
  - src/components/SchedulingExplanation.tsx
  - src/components/ui.tsx
  - src/domain/plan.ts
  - src/domain/plan.test.ts
  - src/domain/routines.ts
  - src/domain/routines.test.ts
  - src/domain/practiceSession.ts
  - src/domain/practiceSession.test.ts
  - src/domain/practiceSessionModel.ts
  - src/domain/practiceSignal.ts
  - src/domain/practiceSignal.test.ts
  - src/domain/blocks.ts
  - src/domain/blocks.test.ts
  - src/domain/scheduling.ts
  - src/domain/scheduling.test.ts
  - src/domain/scoring.ts
  - src/domain/scoring.test.ts
  - src/domain/defaults.ts
  - src/domain/itemFiles.ts
  - src/domain/itemFiles.test.ts
  - src/domain/recordings.ts
  - src/domain/recordings.test.ts
  - src/domain/sourceArchive.ts
  - src/domain/sourceReconcile.ts
  - src/domain/sourceReconcile.test.ts
  - src/domain/lessonReconcile.ts
  - src/domain/types.ts
  - src/domain/io.ts
  - src/domain/io.test.ts
  - src/domain/mediaRoots.ts
  - src/domain/mediaRoots.test.ts
  - src/store/useStore.ts
  - src/store/sessionHelpers.ts
  - src/store/idb.ts
  - src/store/backup.ts
  - src/store/syncEngine.ts
  - src/store/syncEngine.test.ts
  - src/store/githubSync.ts
  - src/store/archiveIndex.ts
  - src/store/archiveIndex.test.ts
  - src/store/attachments.ts
  - tests/live-practice-families.test.ts
  - tests/practice-session-families.test.ts
  - tests/live-practice.browser.test.ts
  - tests/practice-session.browser.test.ts
  - tests/practice-session-inbound.browser.test.ts
  - tests/practice-information.browser.test.ts
  - tests/practice-information-layout.browser.test.ts
  - tests/practice-information-inbound.browser.test.ts
  - tests/review-ownership.browser.test.ts
  - tests/post-practice.browser.test.ts
  - tests/setar-lifecycle.test.ts
  - tests/setar-lifecycle.browser.test.ts
  - tests/setar-review-ui.browser.test.ts
  - tests/setar-maintenance.test.ts
  - tests/setarArchive.browser.test.ts
  - tests/setarInbound.browser.test.ts
  - tests/ui-conformance.browser.test.ts
  - tests/practice-cues.browser.test.ts
  - tests/daily-practice.browser.test.ts
  - tests/ui-refresh-store.test.ts
  - tests/owned-writes.test.ts
  - src/App.tsx
  - src/components/format.ts
  - src/components/itemFormValues.ts
  - src/components/closeDraft.ts
  - src/components/practiceCue.ts
  - src/components/metronome.ts
  - src/components/format.test.ts
  - src/components/itemFormValues.test.ts
  - src/components/closeDraft.test.ts
  - src/components/practiceCue.test.ts
  - src/components/direction.test.ts
  - src/components/pressedState.test.ts
  - src/components/SessionTime.tsx
  - src/domain/setarClasses.ts
  - src/domain/scanSetarClasses.test.ts
  - tests/fixtures/practice-session-expectations.json
  - tests/fixtures/setar-lifecycle-expected.json
  - scripts/setar-operator.mjs
  - scripts/setar-operator.applescript
  - scripts/setar-operator.sh
  - scripts/setar-operator.swift
  - src/styles/global.css
  - src/styles/contrast.test.ts
  - scripts/scan-setar-classes.mjs
  - scripts/setar-archive-maintenance.mjs
  - package.json
  - package-lock.json
  - AGENTS.md
  - DECISIONS.md
  - docs/practice-session-model.md
  - docs/setar-lesson-lifecycle.md
  - docs/setar-archive.md
  - docs/nas-topology.md
  - docs/setar-practice-reliability.md
  - docs/scheduling-evidence.md
  - docs/product-spec.md
  - src/components/options.ts
  - tests/fixtures/practice-session-v16.json
  - tests/fixtures/setar-review-ui.json
  - src/components/ClassQuestions.tsx
  - src/components/InstallHint.tsx
  - src/components/ItemCard.tsx
  - src/components/Layout.tsx
  - src/components/LessonAgenda.tsx
  - src/components/LessonNotes.tsx
  - src/components/MusicalTermField.tsx
  - src/components/ReferenceChoices.tsx
  - src/components/SetarSetupReview.tsx
  - src/components/TeacherQuestionCapture.tsx
  - src/components/appUpdate.test.ts
  - src/components/appUpdate.ts
  - src/components/icons.tsx
  - src/components/itemFields.ts
  - src/components/itemKinds.test.ts
  - src/components/itemKinds.ts
  - src/components/screenAwake.test.ts
  - src/components/screenAwake.ts
  - src/components/useDecisionNow.ts
  - src/components/useScreenAwake.ts
  - src/components/useViewportGuard.ts
  - src/components/viewport.test.ts
  - src/components/viewport.ts
  - src/domain/canonical.ts
  - src/domain/courseSeed.test.ts
  - src/domain/courseSeed.ts
  - src/domain/factories.ts
  - src/domain/farsi.test.ts
  - src/domain/farsi.ts
  - src/domain/files.test.ts
  - src/domain/files.ts
  - src/domain/index.ts
  - src/domain/insights.test.ts
  - src/domain/insights.ts
  - src/domain/khonyagarCourse.test.ts
  - src/domain/labels.ts
  - src/domain/lessonAgenda.test.ts
  - src/domain/lessonAgenda.ts
  - src/domain/migrations.test.ts
  - src/domain/migrations.ts
  - src/domain/musicTerms.test.ts
  - src/domain/musicTerms.ts
  - src/domain/pathwaySeed.ts
  - src/domain/pathways.test.ts
  - src/domain/pathways.ts
  - src/domain/persian.test.ts
  - src/domain/persian.ts
  - src/domain/practiceInformation.test.ts
  - src/domain/practiceInformation.ts
  - src/domain/questions.test.ts
  - src/domain/questions.ts
  - src/domain/recommend.test.ts
  - src/domain/recommend.ts
  - src/domain/referenceCatalog.test.ts
  - src/domain/referenceCatalog.ts
  - src/domain/repertoire.test.ts
  - src/domain/repertoire.ts
  - src/domain/report.test.ts
  - src/domain/report.ts
  - src/domain/seed.ts
  - src/domain/seedMigration.test.ts
  - src/domain/selectors.test.ts
  - src/domain/selectors.ts
  - src/domain/setarClasses.test.ts
  - src/domain/setarSetup.test.ts
  - src/domain/setarSetup.ts
  - src/domain/studySources.test.ts
  - src/domain/studySources.ts
  - src/domain/sync.test.ts
  - src/domain/sync.ts
  - src/domain/util.ts
  - src/main.tsx
  - src/pages/Insights.tsx
  - src/pages/More.tsx
  - src/pages/MusicTerms.tsx
  - src/pages/PathwayDetail.tsx
  - src/pages/RoutineEdit.tsx
  - src/pages/StageDetail.tsx
  - src/pages/TeacherReport.tsx
  - src/store/gitRemote.ts
  - src/store/lookups.ts
  - src/store/notesDrafts.ts
  - src/store/revision.test.ts
  - src/store/revision.ts
  - src/vite-env.d.ts
  - tests/agent-context.test.ts
  - tests/app-update.browser.test.ts
  - tests/app-version.test.ts
  - tests/ci-browser-setup.test.ts
  - tests/fixtures/live-practice-expectations.json
  - tests/fixtures/practice-decisions-v11.json
  - tests/fixtures/practice-decisions-v12.json
  - tests/fixtures/practice-information-v12.json
  - tests/fixtures/practice-information-v13.json
  - tests/fixtures/repertoire-current-v15.json
  - tests/fixtures/repertoire-family-expectations.json
  - tests/fixtures/repertoire-legacy-v14.json
  - tests/fixtures/setar-archive.json
  - tests/fixtures/setar-legacy-v13.json
  - tests/fixtures/setar-lifecycle-owner.json
  - tests/fixtures/setar-lifecycle-source.json
  - tests/fixtures/setar-practice-owner-v15.json
  - tests/fixtures/setar-practice-owner-v16.json
  - tests/fixtures/setar-practice-setup-expectations.json
  - tests/fixtures/setar-practice-source-expectations.json
  - tests/fixtures/setar-practice-source-v1.json
  - tests/fixtures/ui-refresh.json
  - tests/journey-harness.browser.test.ts
  - tests/journey-waits.test.ts
  - tests/lesson-agenda.browser.test.ts
  - tests/lessonNotes.browser.test.ts
  - tests/musical-term-suggestions.browser.test.ts
  - tests/practiceBrowser.ts
  - tests/repertoire-experience.browser.test.ts
  - tests/repertoire-families.test.ts
  - tests/repertoire-inbound.browser.test.ts
  - tests/repertoire-viewport.browser.test.ts
  - tests/setar-practice-inbound.browser.test.ts
  - tests/setar-practice-proof.test.ts
  - tests/setar-practice-relations.test.ts
  - tests/setar-practice-source.test.ts
  - tests/setar-practice.browser.test.ts
  - tests/ui-date-refresh.browser.test.ts
  - tests/ui-guidance.test.ts
  - vite.config.ts
  - index.html
  - scripts/publish-setar-index.mjs
  - scripts/run-setar-index.sh
  - docs/repertoire-experience.md
  - tests/session-ownership.browser.test.ts
  - tests/snapshot-integrity.browser.test.ts
  - tests/setar-operator.test.ts
  - src/store/snapshotInstall.ts
  - src/domain/sessionTime.ts
forbiddenPaths:
  - src/domain/courseData.ts
  - src/domain/khonyagarData.ts
  - .github/workflows/**
nonGoals:
  - One item, mode, focus, result and next action. One practice clock. Routine
    Finish aggregates bound elapsed by item; Skip logs nothing; no routine
    feedback advances a review.
  - Existing schedule decisions for equivalent inputs, legacy unknowns,
    manual/unknown provenance, fixed cadence, due-only eligible whole checks,
    local day rollover, deferred retries and class commitments. No inferred
    result/readiness or target minutes presented as played.
  - Device-local session recovery, review history, working notes, attachment
    ownership, private settings, backup compatibility and independent NAS media
    bytes. No whole snapshot on archive refresh.
  - Registry and rename log remain declarations. Index is descriptive, personal
    takes excluded; automatic class media stays scoped. The app remains
    offline-first and keeps its CSP. Never copy actual credentials, private
    archive roots, owner backups or live screenshots into issues, examples or
    commits.
  - No broad restyle, schema redesign, historical reclassification, rehearsal
    model merger, second catalogue, in-browser NAS writer, inbox/poller, new
    backend, additional publisher, custom auth, credential copied to the app or
    generic command runner. No routine sound or CI overhaul.
  - No destructive mirroring, bulk renames, writes via web/Drive alias, changes
    to unrelated services or permissions expansion. Never use the production
    archive as a fixture. Rehearse modifications on a synthetic isolated
    archive; deploy only owned operator artifacts after path/ACL verification,
    retained rollback and hash verification. Do not settle real musical
    questions on the owner’s behalf.
  - Current first-party product sources and tests are listed so a real cross-app
    issue can be repaired in its actual owner. Optional filenames are
    implementation latitude. Production data, generated catalogues, governance,
    unrelated infrastructure and workflow permissions stay outside the repair
    surface. For an evidenced issue outside it, report the exact necessary scope
    change.
  - "Desired rule (not yet truth): r-quick-start"
  - "Desired rule (not yet truth): r-practice-completes-reviews"
  - "Desired rule (not yet truth): r-explainable-scheduling"
  - "Desired rule (not yet truth): r-no-silent-data-loss"
  - "Desired rule (not yet truth): r-large-files-stay-on-nas"
  - "Desired rule (not yet truth): r-direction-aware-text"
  - "Desired rule (not yet truth): r-local-first-offline"
  - "Desired rule (not yet truth): r-secrets-stay-on-device"
  - "Desired rule (not yet truth): r-one-instrument-per-session"
acceptanceChecks:
  - id: ac-1
    description: Owns preview allocation only. In a 60-minute 25/20/15 plan grant
      both successive removals to the same 25-minute row → 60, zero unused.
      Check automatic spread still capped, explicit optional-role grant,
      cancel/repeat, total, preview order and unchanged class omission consent.
      Preserve routine preview allocation via its existing companion cases.
    test: preview time choices preserve identity order capacity and unused remainders
  - id: ac-2
    description: Owns plan execution, attribution and elapsed arithmetic. Through
      normal Begin vs ordinary item start of the same piece, verify only the
      former advances the exact occurrence. Reorder between blocks and during
      pause/close, attempt stale skip or move, close, discard or end, then
      reload. Compare pointer/order, clock, saved records and class start guard.
      Two actual minutes completed plus three of five active plus four pending →
      five spent, six left. At seven of five → nine spent, four left. Edited
      saved minutes, off-plan time and ambiguous legacy origin never become
      exact measured time.
    test: session plan reordering preserves segment identity allocation and
      execution order
  - id: ac-3
    description: Owns routine preview/live order, clock and record identity. Reorder
      two future occurrences across changing boundaries, including repeated
      bindings of unequal durations, an unbound occurrence and a removed row.
      Check paused/reloaded order, next cue, zero remaining at end, Move on/Skip
      and per-item aggregate at Finish, unchanged template and review rows.
    test: routine controls distinguish skipped time from partial practice across run
      transitions
  - id: ac-4
    description: Owns rendered run controls only. Reach pending reorder on
      phone/touch and keyboard, retain sensible focus, show one compact
      spent/remaining line in plan and routine without leaving practice. A
      simple observed pause/continue journey verifies the UI uses the right run.
      Domain/store anchors own boundary arithmetic and records.
    test: live practice tools preserve clocks notes records and mobile controls
  - id: ac-5
    description: Owns feedback task and displayed controls. Title-only start;
      ordinary focused close by result and Save. Whole-item and deliberate
      no-result are reachable. Readiness, priority, difficulty, default focus
      and return intent can be changed intentionally in the right home; closing
      a disclosure alone schedules nothing. Back retains only this block’s
      draft.
    test: clarified practice choices preserve existing defaults and decision inputs
  - id: ac-6
    description: "Owns musical evidence parity against prior hand-written fixtures:
      focused stable vs whole eligible due, same-day second check, same/worse/no
      result. Compare block, review row, date, SR and explicit-only readiness.
      Routine feedback preserves its distinct meaning."
    test: scoped evidence separates focused progress from whole item retention and
      readiness
  - id: ac-7
    description: Owns review date authority and preview/save agreement.
      Protected/unknown/manual/fixed dates, typed/cleared versus type-only
      override, ownership transfer, local day rollover; a separate class
      opportunity alongside a retained date only when they differ. Verify after
      reopen.
    test: review ownership controls distinguish explicit transfer from ordinary item
      edits
  - id: ac-8
    description: Portable operator boundary, distinct from GUI deployment. Real
      selection/preview/apply adapter + existing maintenance + isolated
      publisher. Exact name, ambiguous candidate, new with/without explicit
      roster, named correction, cancel/stale, untrusted punctuation,
      pending/unknown→retry, duplicate request. Inspect declaration bytes, media
      preservation, resulting scope and publication evidence. Existing
      maintenance tests own filesystem recovery internals. Builder’s separate
      native rehearsal owns the installed UI and actual SSH path. Before owner
      handoff the separate native proof must include real host-verified SSH from
      the installed Mac entry to a disposable restricted NAS destination, plus
      read-only checks of the actual production hand-off. If staged publishing
      uses a substitute, label it. If disconnected after publication, recognise
      success on reopen; if still pending, retry publication only.
    test: the operator submits only the confirmed archive decision and reports its
      publication state
  - id: ac-9
    description: Owns Refresh preview/Apply. One class with a shared diagnostic
      cause has one understandable group; answer/clear/cancel affect only staged
      app choices. Fresh vs reviewed metadata, retained owner values, durable
      save/refusal, no repeat unchanged prompt, diagnostics on demand. No NAS
      declaration from Refresh.
    test: answered archive questions stay visible and apply only the final answer
  - id: ac-10
    description: Owns future class identity and use. From planned lesson through
      later Refresh, exact/weak candidates and repeated linking preserve id,
      questions, commitments, notes and origin. Remaining unattributed demo
      stays on the class. Do not rerun every maintenance or picker case here.
    test: setar future class preparation and later media use one lesson across every
      visible consumer
  - id: ac-11
    description: Owns selection and composition. Empty → first link → remove last →
      add again. Pick one same-instrument authored or indexed class resource;
      verify root/path, duplicate selection, sibling isolation, class
      provenance, counts after reload and active/routine display. Save failure,
      missing base, malformed or new credential-bearing URL, legacy
      preservation. No copied media.
    test: an empty practice item can use a direct link or one chosen class file
  - id: ac-12
    description: "Owns local durable writes and coherent export. Real Chromium
      IndexedDB: distinguish old-only bytes and same-id unequal bytes. Exercise
      refusal when practice starts or an edit lands, overlapping file mutation
      and export, competing installs and a stale second window. Inject storage
      abort/quota at the durable boundary, close/reopen before commit and after
      commit before acknowledgement; inspect actual bytes, metadata, unfinished
      work and next export, retry once. Use true independent windows for the
      stale writer. Extend existing inbound tests as wiring evidence for import,
      restore, recovery, pull/Keep remote and state-only WebKit; avoid repeating
      the failure matrix at each door."
    test: a refused or interrupted snapshot install preserves the matching database
      and attachment bytes
  - id: ac-13
    description: Owns transport only. With the existing fake Git and two synthetic
      device snapshots, verify actual fetched bytes after push/pull and on the
      losing archive branch. Same id and equal metadata with differing bytes
      cannot result in false in-sync, stale SHA reuse or false success; preserve
      both copies or visibly refuse before any loss. An interrupted publication
      never advances the success book. Reuse normal immutable/legacy cases
      already in syncEngine tests.
    test: sync and conflict archives preserve attachment content across snapshot
      replacement
  - id: ac-14
    description: Owns whole-app layout and accessibility. Existing route sweep plus
      direction/contrast companions cover phone/desktop, both themes, mixed text
      and touch floor. Target keyboard-only open/choose/cancel, focus return,
      truthful feedback and screen-reader name/state on newly changed controls.
      Record concrete audit dispositions, compatible dependency remediation or
      applicability and measured performance findings in the existing evidence;
      no UI test asserts advisory safety.
    test: every route reflows, names its controls and meets the touch floor
  - id: ac-15
    description: Owns bounded sound regression only. Existing cue and metronome test
      remains the portable baseline. Extend only for a demonstrated cause or
      misleading recovery action. Record the investigation outcome; simulated
      beats cannot establish long-idle physical audibility.
    test: metronome scheduling and cue priority survive sound lifecycle changes
  - id: ac-16
    description: "Owner judges the short prepared journey: direct remaining time,
      move an upcoming item, find a class file and close ordinary practice
      without administering the scheduler. On the Mac recognise the archive
      question/choice; a staged example suffices. Technical deployment,
      authentication, publication and durability are builder evidence. Optional
      idle-audio observation is not a pass condition."
    test: manual:OWNER
docsDelta:
  - AGENTS.md
  - DECISIONS.md
  - docs/practice-session-model.md
  - docs/setar-lesson-lifecycle.md
  - docs/setar-archive.md
  - docs/scheduling-evidence.md
  - docs/nas-topology.md
createdAt: 2026-11-29T04:03:07.947Z
amendments: []
---

# Shape a practice session as you play, with simpler feedback and class material

- **Issue:** https://github.com/ethan-ghoreishi/practice-compass/issues/64
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Baseline:** 4c7f61068ee76d83e6991f5a772575f47af95f60 on main _(never re-baselined)_
- **Intent:** 20261129-shape-a-practice-session-as-you-play-wit-bd19

## You may only change

- src/pages/SessionPlan.tsx
- src/pages/RoutineRunner.tsx
- src/pages/ActiveBlock.tsx
- src/pages/CloseBlock.tsx
- src/pages/ItemDetail.tsx
- src/pages/NewItem.tsx
- src/pages/StartBlock.tsx
- src/pages/Lessons.tsx
- src/pages/Today.tsx
- src/pages/Settings.tsx
- src/pages/Materials.tsx
- src/pages/Repertoire.tsx
- src/components/ArchiveRefresh.tsx
- src/components/Attachments.tsx
- src/components/ItemForm.tsx
- src/components/ItemMaterial.tsx
- src/components/ItemNotes.tsx
- src/components/ReferenceEditor.tsx
- src/components/LessonReconcile.tsx
- src/components/QuickAdd.tsx
- src/components/RoutineDuration.tsx
- src/components/SchedulingExplanation.tsx
- src/components/ui.tsx
- src/domain/plan.ts
- src/domain/plan.test.ts
- src/domain/routines.ts
- src/domain/routines.test.ts
- src/domain/practiceSession.ts
- src/domain/practiceSession.test.ts
- src/domain/practiceSessionModel.ts
- src/domain/practiceSignal.ts
- src/domain/practiceSignal.test.ts
- src/domain/blocks.ts
- src/domain/blocks.test.ts
- src/domain/scheduling.ts
- src/domain/scheduling.test.ts
- src/domain/scoring.ts
- src/domain/scoring.test.ts
- src/domain/defaults.ts
- src/domain/itemFiles.ts
- src/domain/itemFiles.test.ts
- src/domain/recordings.ts
- src/domain/recordings.test.ts
- src/domain/sourceArchive.ts
- src/domain/sourceReconcile.ts
- src/domain/sourceReconcile.test.ts
- src/domain/lessonReconcile.ts
- src/domain/types.ts
- src/domain/io.ts
- src/domain/io.test.ts
- src/domain/mediaRoots.ts
- src/domain/mediaRoots.test.ts
- src/store/useStore.ts
- src/store/sessionHelpers.ts
- src/store/idb.ts
- src/store/backup.ts
- src/store/syncEngine.ts
- src/store/syncEngine.test.ts
- src/store/githubSync.ts
- src/store/archiveIndex.ts
- src/store/archiveIndex.test.ts
- src/store/attachments.ts
- tests/live-practice-families.test.ts
- tests/practice-session-families.test.ts
- tests/live-practice.browser.test.ts
- tests/practice-session.browser.test.ts
- tests/practice-session-inbound.browser.test.ts
- tests/practice-information.browser.test.ts
- tests/practice-information-layout.browser.test.ts
- tests/practice-information-inbound.browser.test.ts
- tests/review-ownership.browser.test.ts
- tests/post-practice.browser.test.ts
- tests/setar-lifecycle.test.ts
- tests/setar-lifecycle.browser.test.ts
- tests/setar-review-ui.browser.test.ts
- tests/setar-maintenance.test.ts
- tests/setarArchive.browser.test.ts
- tests/setarInbound.browser.test.ts
- tests/ui-conformance.browser.test.ts
- tests/practice-cues.browser.test.ts
- tests/daily-practice.browser.test.ts
- tests/ui-refresh-store.test.ts
- tests/owned-writes.test.ts
- src/App.tsx
- src/components/format.ts
- src/components/itemFormValues.ts
- src/components/closeDraft.ts
- src/components/practiceCue.ts
- src/components/metronome.ts
- src/components/format.test.ts
- src/components/itemFormValues.test.ts
- src/components/closeDraft.test.ts
- src/components/practiceCue.test.ts
- src/components/direction.test.ts
- src/components/pressedState.test.ts
- src/components/SessionTime.tsx
- src/domain/setarClasses.ts
- src/domain/scanSetarClasses.test.ts
- tests/fixtures/practice-session-expectations.json
- tests/fixtures/setar-lifecycle-expected.json
- scripts/setar-operator.mjs
- scripts/setar-operator.applescript
- scripts/setar-operator.sh
- scripts/setar-operator.swift
- src/styles/global.css
- src/styles/contrast.test.ts
- scripts/scan-setar-classes.mjs
- scripts/setar-archive-maintenance.mjs
- package.json
- package-lock.json
- AGENTS.md
- DECISIONS.md
- docs/practice-session-model.md
- docs/setar-lesson-lifecycle.md
- docs/setar-archive.md
- docs/nas-topology.md
- docs/setar-practice-reliability.md
- docs/scheduling-evidence.md
- docs/product-spec.md
- src/components/options.ts
- tests/fixtures/practice-session-v16.json
- tests/fixtures/setar-review-ui.json
- src/components/ClassQuestions.tsx
- src/components/InstallHint.tsx
- src/components/ItemCard.tsx
- src/components/Layout.tsx
- src/components/LessonAgenda.tsx
- src/components/LessonNotes.tsx
- src/components/MusicalTermField.tsx
- src/components/ReferenceChoices.tsx
- src/components/SetarSetupReview.tsx
- src/components/TeacherQuestionCapture.tsx
- src/components/appUpdate.test.ts
- src/components/appUpdate.ts
- src/components/icons.tsx
- src/components/itemFields.ts
- src/components/itemKinds.test.ts
- src/components/itemKinds.ts
- src/components/screenAwake.test.ts
- src/components/screenAwake.ts
- src/components/useDecisionNow.ts
- src/components/useScreenAwake.ts
- src/components/useViewportGuard.ts
- src/components/viewport.test.ts
- src/components/viewport.ts
- src/domain/canonical.ts
- src/domain/courseSeed.test.ts
- src/domain/courseSeed.ts
- src/domain/factories.ts
- src/domain/farsi.test.ts
- src/domain/farsi.ts
- src/domain/files.test.ts
- src/domain/files.ts
- src/domain/index.ts
- src/domain/insights.test.ts
- src/domain/insights.ts
- src/domain/khonyagarCourse.test.ts
- src/domain/labels.ts
- src/domain/lessonAgenda.test.ts
- src/domain/lessonAgenda.ts
- src/domain/migrations.test.ts
- src/domain/migrations.ts
- src/domain/musicTerms.test.ts
- src/domain/musicTerms.ts
- src/domain/pathwaySeed.ts
- src/domain/pathways.test.ts
- src/domain/pathways.ts
- src/domain/persian.test.ts
- src/domain/persian.ts
- src/domain/practiceInformation.test.ts
- src/domain/practiceInformation.ts
- src/domain/questions.test.ts
- src/domain/questions.ts
- src/domain/recommend.test.ts
- src/domain/recommend.ts
- src/domain/referenceCatalog.test.ts
- src/domain/referenceCatalog.ts
- src/domain/repertoire.test.ts
- src/domain/repertoire.ts
- src/domain/report.test.ts
- src/domain/report.ts
- src/domain/seed.ts
- src/domain/seedMigration.test.ts
- src/domain/selectors.test.ts
- src/domain/selectors.ts
- src/domain/setarClasses.test.ts
- src/domain/setarSetup.test.ts
- src/domain/setarSetup.ts
- src/domain/studySources.test.ts
- src/domain/studySources.ts
- src/domain/sync.test.ts
- src/domain/sync.ts
- src/domain/util.ts
- src/main.tsx
- src/pages/Insights.tsx
- src/pages/More.tsx
- src/pages/MusicTerms.tsx
- src/pages/PathwayDetail.tsx
- src/pages/RoutineEdit.tsx
- src/pages/StageDetail.tsx
- src/pages/TeacherReport.tsx
- src/store/gitRemote.ts
- src/store/lookups.ts
- src/store/notesDrafts.ts
- src/store/revision.test.ts
- src/store/revision.ts
- src/vite-env.d.ts
- tests/agent-context.test.ts
- tests/app-update.browser.test.ts
- tests/app-version.test.ts
- tests/ci-browser-setup.test.ts
- tests/fixtures/live-practice-expectations.json
- tests/fixtures/practice-decisions-v11.json
- tests/fixtures/practice-decisions-v12.json
- tests/fixtures/practice-information-v12.json
- tests/fixtures/practice-information-v13.json
- tests/fixtures/repertoire-current-v15.json
- tests/fixtures/repertoire-family-expectations.json
- tests/fixtures/repertoire-legacy-v14.json
- tests/fixtures/setar-archive.json
- tests/fixtures/setar-legacy-v13.json
- tests/fixtures/setar-lifecycle-owner.json
- tests/fixtures/setar-lifecycle-source.json
- tests/fixtures/setar-practice-owner-v15.json
- tests/fixtures/setar-practice-owner-v16.json
- tests/fixtures/setar-practice-setup-expectations.json
- tests/fixtures/setar-practice-source-expectations.json
- tests/fixtures/setar-practice-source-v1.json
- tests/fixtures/ui-refresh.json
- tests/journey-harness.browser.test.ts
- tests/journey-waits.test.ts
- tests/lesson-agenda.browser.test.ts
- tests/lessonNotes.browser.test.ts
- tests/musical-term-suggestions.browser.test.ts
- tests/practiceBrowser.ts
- tests/repertoire-experience.browser.test.ts
- tests/repertoire-families.test.ts
- tests/repertoire-inbound.browser.test.ts
- tests/repertoire-viewport.browser.test.ts
- tests/setar-practice-inbound.browser.test.ts
- tests/setar-practice-proof.test.ts
- tests/setar-practice-relations.test.ts
- tests/setar-practice-source.test.ts
- tests/setar-practice.browser.test.ts
- tests/ui-date-refresh.browser.test.ts
- tests/ui-guidance.test.ts
- vite.config.ts
- index.html
- scripts/publish-setar-index.mjs
- scripts/run-setar-index.sh
- docs/repertoire-experience.md
- tests/session-ownership.browser.test.ts
- tests/snapshot-integrity.browser.test.ts
- tests/setar-operator.test.ts
- src/store/snapshotInstall.ts
- src/domain/sessionTime.ts

## Never touch

- src/domain/courseData.ts
- src/domain/khonyagarData.ts
- .github/workflows/**

## Non-goals

- One item, mode, focus, result and next action. One practice clock. Routine Finish aggregates bound elapsed by item; Skip logs nothing; no routine feedback advances a review.
- Existing schedule decisions for equivalent inputs, legacy unknowns, manual/unknown provenance, fixed cadence, due-only eligible whole checks, local day rollover, deferred retries and class commitments. No inferred result/readiness or target minutes presented as played.
- Device-local session recovery, review history, working notes, attachment ownership, private settings, backup compatibility and independent NAS media bytes. No whole snapshot on archive refresh.
- Registry and rename log remain declarations. Index is descriptive, personal takes excluded; automatic class media stays scoped. The app remains offline-first and keeps its CSP. Never copy actual credentials, private archive roots, owner backups or live screenshots into issues, examples or commits.
- No broad restyle, schema redesign, historical reclassification, rehearsal model merger, second catalogue, in-browser NAS writer, inbox/poller, new backend, additional publisher, custom auth, credential copied to the app or generic command runner. No routine sound or CI overhaul.
- No destructive mirroring, bulk renames, writes via web/Drive alias, changes to unrelated services or permissions expansion. Never use the production archive as a fixture. Rehearse modifications on a synthetic isolated archive; deploy only owned operator artifacts after path/ACL verification, retained rollback and hash verification. Do not settle real musical questions on the owner’s behalf.
- Current first-party product sources and tests are listed so a real cross-app issue can be repaired in its actual owner. Optional filenames are implementation latitude. Production data, generated catalogues, governance, unrelated infrastructure and workflow permissions stay outside the repair surface. For an evidenced issue outside it, report the exact necessary scope change.
- Desired rule (not yet truth): r-quick-start
- Desired rule (not yet truth): r-practice-completes-reviews
- Desired rule (not yet truth): r-explainable-scheduling
- Desired rule (not yet truth): r-no-silent-data-loss
- Desired rule (not yet truth): r-large-files-stay-on-nas
- Desired rule (not yet truth): r-direction-aware-text
- Desired rule (not yet truth): r-local-first-offline
- Desired rule (not yet truth): r-secrets-stay-on-device
- Desired rule (not yet truth): r-one-instrument-per-session

## Acceptance checks (definition of done)

- [ ] **ac-1** — Owns preview allocation only. In a 60-minute 25/20/15 plan grant both successive removals to the same 25-minute row → 60, zero unused. Check automatic spread still capped, explicit optional-role grant, cancel/repeat, total, preview order and unchanged class omission consent. Preserve routine preview allocation via its existing companion cases. _(proof: preview time choices preserve identity order capacity and unused remainders)_
- [ ] **ac-2** — Owns plan execution, attribution and elapsed arithmetic. Through normal Begin vs ordinary item start of the same piece, verify only the former advances the exact occurrence. Reorder between blocks and during pause/close, attempt stale skip or move, close, discard or end, then reload. Compare pointer/order, clock, saved records and class start guard. Two actual minutes completed plus three of five active plus four pending → five spent, six left. At seven of five → nine spent, four left. Edited saved minutes, off-plan time and ambiguous legacy origin never become exact measured time. _(proof: session plan reordering preserves segment identity allocation and execution order)_
- [ ] **ac-3** — Owns routine preview/live order, clock and record identity. Reorder two future occurrences across changing boundaries, including repeated bindings of unequal durations, an unbound occurrence and a removed row. Check paused/reloaded order, next cue, zero remaining at end, Move on/Skip and per-item aggregate at Finish, unchanged template and review rows. _(proof: routine controls distinguish skipped time from partial practice across run transitions)_
- [ ] **ac-4** — Owns rendered run controls only. Reach pending reorder on phone/touch and keyboard, retain sensible focus, show one compact spent/remaining line in plan and routine without leaving practice. A simple observed pause/continue journey verifies the UI uses the right run. Domain/store anchors own boundary arithmetic and records. _(proof: live practice tools preserve clocks notes records and mobile controls)_
- [ ] **ac-5** — Owns feedback task and displayed controls. Title-only start; ordinary focused close by result and Save. Whole-item and deliberate no-result are reachable. Readiness, priority, difficulty, default focus and return intent can be changed intentionally in the right home; closing a disclosure alone schedules nothing. Back retains only this block’s draft. _(proof: clarified practice choices preserve existing defaults and decision inputs)_
- [ ] **ac-6** — Owns musical evidence parity against prior hand-written fixtures: focused stable vs whole eligible due, same-day second check, same/worse/no result. Compare block, review row, date, SR and explicit-only readiness. Routine feedback preserves its distinct meaning. _(proof: scoped evidence separates focused progress from whole item retention and readiness)_
- [ ] **ac-7** — Owns review date authority and preview/save agreement. Protected/unknown/manual/fixed dates, typed/cleared versus type-only override, ownership transfer, local day rollover; a separate class opportunity alongside a retained date only when they differ. Verify after reopen. _(proof: review ownership controls distinguish explicit transfer from ordinary item edits)_
- [ ] **ac-8** — Portable operator boundary, distinct from GUI deployment. Real selection/preview/apply adapter + existing maintenance + isolated publisher. Exact name, ambiguous candidate, new with/without explicit roster, named correction, cancel/stale, untrusted punctuation, pending/unknown→retry, duplicate request. Inspect declaration bytes, media preservation, resulting scope and publication evidence. Existing maintenance tests own filesystem recovery internals. Builder’s separate native rehearsal owns the installed UI and actual SSH path. Before owner handoff the separate native proof must include real host-verified SSH from the installed Mac entry to a disposable restricted NAS destination, plus read-only checks of the actual production hand-off. If staged publishing uses a substitute, label it. If disconnected after publication, recognise success on reopen; if still pending, retry publication only. _(proof: the operator submits only the confirmed archive decision and reports its publication state)_
- [ ] **ac-9** — Owns Refresh preview/Apply. One class with a shared diagnostic cause has one understandable group; answer/clear/cancel affect only staged app choices. Fresh vs reviewed metadata, retained owner values, durable save/refusal, no repeat unchanged prompt, diagnostics on demand. No NAS declaration from Refresh. _(proof: answered archive questions stay visible and apply only the final answer)_
- [ ] **ac-10** — Owns future class identity and use. From planned lesson through later Refresh, exact/weak candidates and repeated linking preserve id, questions, commitments, notes and origin. Remaining unattributed demo stays on the class. Do not rerun every maintenance or picker case here. _(proof: setar future class preparation and later media use one lesson across every visible consumer)_
- [ ] **ac-11** — Owns selection and composition. Empty → first link → remove last → add again. Pick one same-instrument authored or indexed class resource; verify root/path, duplicate selection, sibling isolation, class provenance, counts after reload and active/routine display. Save failure, missing base, malformed or new credential-bearing URL, legacy preservation. No copied media. _(proof: an empty practice item can use a direct link or one chosen class file)_
- [ ] **ac-12** — Owns local durable writes and coherent export. Real Chromium IndexedDB: distinguish old-only bytes and same-id unequal bytes. Exercise refusal when practice starts or an edit lands, overlapping file mutation and export, competing installs and a stale second window. Inject storage abort/quota at the durable boundary, close/reopen before commit and after commit before acknowledgement; inspect actual bytes, metadata, unfinished work and next export, retry once. Use true independent windows for the stale writer. Extend existing inbound tests as wiring evidence for import, restore, recovery, pull/Keep remote and state-only WebKit; avoid repeating the failure matrix at each door. _(proof: a refused or interrupted snapshot install preserves the matching database and attachment bytes)_
- [ ] **ac-13** — Owns transport only. With the existing fake Git and two synthetic device snapshots, verify actual fetched bytes after push/pull and on the losing archive branch. Same id and equal metadata with differing bytes cannot result in false in-sync, stale SHA reuse or false success; preserve both copies or visibly refuse before any loss. An interrupted publication never advances the success book. Reuse normal immutable/legacy cases already in syncEngine tests. _(proof: sync and conflict archives preserve attachment content across snapshot replacement)_
- [ ] **ac-14** — Owns whole-app layout and accessibility. Existing route sweep plus direction/contrast companions cover phone/desktop, both themes, mixed text and touch floor. Target keyboard-only open/choose/cancel, focus return, truthful feedback and screen-reader name/state on newly changed controls. Record concrete audit dispositions, compatible dependency remediation or applicability and measured performance findings in the existing evidence; no UI test asserts advisory safety. _(proof: every route reflows, names its controls and meets the touch floor)_
- [ ] **ac-15** — Owns bounded sound regression only. Existing cue and metronome test remains the portable baseline. Extend only for a demonstrated cause or misleading recovery action. Record the investigation outcome; simulated beats cannot establish long-idle physical audibility. _(proof: metronome scheduling and cue priority survive sound lifecycle changes)_
- [ ] **ac-16** — Owner judges the short prepared journey: direct remaining time, move an upcoming item, find a class file and close ordinary practice without administering the scheduler. On the Mac recognise the archive question/choice; a staged example suffices. Technical deployment, authentication, publication and durability are builder evidence. Optional idle-audio observation is not a pass condition. _(proof: manual:OWNER)_

## Docs to update

- AGENTS.md
- DECISIONS.md
- docs/practice-session-model.md
- docs/setar-lesson-lifecycle.md
- docs/setar-archive.md
- docs/scheduling-evidence.md
- docs/nas-topology.md

## Amendments

_none_

