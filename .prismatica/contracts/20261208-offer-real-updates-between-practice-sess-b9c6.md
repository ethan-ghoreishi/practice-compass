---
id: 20261208-offer-real-updates-between-practice-sess-b9c6
title: Offer real updates between practice sessions and simplify Setar archive Refresh
issue: https://github.com/ethan-ghoreishi/practice-compass/issues/66
intent: 20261208-offer-real-updates-between-practice-sess-b9c6
tier: normal
stage: review
baseline:
  commit: ebb7f57d95e0ae603ab94ac8fbfe849a27b1daca
  branch: main
branch: change/20261208-offer-real-updates-between-practice-sess-b9c6
worktree: /Users/Ehsan/workspace/active/practice-compass-lanes/20261208-offer-real-updates-between-practice-sess-b9c6
builder: codex
planHash: 75a1a6529beddb606b1f9a0203e907bd09d134fedaa6d16558aa7117917cd038
allowedPaths:
  - src/components/appUpdate.ts
  - src/components/appUpdate.test.ts
  - src/components/appUpdateWorker.ts
  - src/components/Layout.tsx
  - src/main.tsx
  - src/App.tsx
  - src/pages/Today.tsx
  - src/pages/ActiveBlock.tsx
  - src/pages/CloseBlock.tsx
  - src/pages/RoutineRunner.tsx
  - src/pages/SessionPlan.tsx
  - src/components/closeDraft.ts
  - src/sw.ts
  - public/app-update-worker.js
  - public/sw.js
  - vite.config.ts
  - scripts/app-version.mjs
  - src/vite-env.d.ts
  - src/components/ArchiveRefresh.tsx
  - src/domain/recordings.ts
  - src/domain/recordings.test.ts
  - src/store/useStore.ts
  - src/store/archiveIndex.test.ts
  - src/components/direction.test.ts
  - tests/app-update.browser.test.ts
  - tests/app-update-practice.browser.test.ts
  - tests/app-version.test.ts
  - tests/setarArchive.browser.test.ts
  - tests/setar-review-ui.browser.test.ts
  - tests/setar-lifecycle.browser.test.ts
  - tests/setar-practice.browser.test.ts
  - tests/setar-practice-inbound.browser.test.ts
  - tests/practiceBrowser.ts
  - docs/setar-archive.md
  - README.md
  - tests/fixtures/setar-review-ui.json
  - src/components/ItemNotes.tsx
forbiddenPaths:
  - src/store/idb.ts
  - src/store/backup.ts
  - src/store/syncEngine.ts
  - src/store/githubSync.ts
  - src/domain/sourceReconcile.ts
  - src/domain/scheduling.ts
  - src/domain/scoring.ts
  - .github/workflows/**
nonGoals:
  - Keep the app origin, scope, start URL and offline precache compatible with
    the shipped install. Preserve practice, schedules, attachments, device
    settings and credentials, plus existing storage, sync, backup and
    stale-writer protections.
  - Archive Refresh reads the published index. Reconciliation, stale-premise
    refusal, unanswered choices, standing differences, Restore, field ownership
    and durable write/retry keep their present semantics. Musical declarations
    stay with the Mac operator.
  - Scope paths give implementation latitude. In useStore.ts only expose
    existing practice/preview or failed-save facts read-only if necessary. No
    change to persistence, write authority, save/retry semantics, schema, NAS
    operator/publisher or credential handling. If inspection demonstrates such a
    change is needed, report the specific dependency for re-framing.
  - Defer a Settings redesign, archive maintenance dashboard, telemetry, forced
    updates, cache resets, reinstall procedures and unrelated performance or
    dependency work. Reuse the existing tests of settled behaviour. The
    configured Check runs as normal.
acceptanceChecks:
  - id: ac-1
    description: "Release identity. Use the production host in both engines:
      controlled V2 → worker with the same app payload → genuinely different
      release. Keep the first transition quiet across reload, reopen and
      repeated checks, then discover the genuine change. Also exercise
      first/uncontrolled launch, unknown or failed identity (including
      offline/non-OK), candidate supersession, and late results in the cheapest
      suitable harness. Unknown is retryable. Include a genuine asset-only
      change as a positive control if the proposed identity could miss it. Check
      what code the page can actually run, independently of the detector."
    test: a replacement worker for the running release stays quiet and the next real
      release is offered
  - id: ac-2
    description: Tap ownership. Extend the existing controller test with a waiting
      worker becoming redundant after a tap, followed by an unrelated controller
      change, then a fresh authorised tap. The expired attempt produces zero
      navigations, the fresh one at most one. A stale response, a double tap, an
      offline identity check or another window cannot leave a latent reload or
      make a valid retry impossible.
    test: the update offer follows the live registration and only the tapping window
      reloads
  - id: ac-3
    description: Real upgrade and compatibility. Reuse the production two-window
      journey for the shipped worker contract → new release, actual activation,
      one navigation in the tapping window, quiet foreground/reconnect, offline
      reopen and a genuinely removed route. A runtime error or simple network
      failure on the current release must still surface as itself. Cover a
      pre-fix page/worker transition without teaching the old worker the new
      protocol. Keep existing cold-start refusal and regular route-error
      evidence. A known synthetic record, its review date and device setting
      survive; verify attachment bytes on the supported Chromium route and
      retain state-only WebKit coverage.
    test: a published update installs on the first reload in both engines without
      loops or surprise reloads
  - id: ac-4
    description: Practice owns the window. Through normal screens, offer a real
      update during an ordinary or plan block, a routine, paused/away practice
      and an unsaved close. Type an observation, go Back from Close, return and
      save it. Hold and fail a completion acknowledgement, then retry. Include
      the plan between blocks and the routine completion screen, where the
      running object may already be cleared. While practice, its recoverable
      draft or an unresolved completion needs the window, routine update UI does
      not intrude and a delayed prior tap cannot navigate it away. At the safe
      break the genuine offer is reachable. Prove the expected minutes, text,
      row count and review decision after reload using a seeded case. Reuse
      existing session proofs rather than re-testing the scheduling algorithm.
    test: unfinished practice and pending completion survive an update arriving in
      the same window
  - id: ac-5
    description: Build provenance. Extend the existing stamp test with independently
      named co-located src tests, root tests and governance-only commits, plus a
      real shipped module or asset. The test and record commits hold the stamp
      steady and the shipped change advances it in a full checkout. Commit
      21c420b is a real test-only example. Keep the existing byte-identical
      build checks and supported explicit override/shallow-checkout behaviour.
    test: the build stamp names the last commit that changed what ships
  - id: ac-6
    description: Archive result. On a current, durably saved graph with ordinary
      diagnostics, Refresh gives one result, identifies each relevant class and
      gives a shared Mac instruction once, and requires no Apply/Already
      current/Cancel decision. Keep technical and previously hidden details
      available. Label fetched/accepted facts truthfully, including idle and
      done states. A new published change, an unanswered question or a
      deliberately selected standing field still leads to the appropriate
      preview and explicit Apply. Extend the existing synthetic phone/desktop
      journey and update its sibling selectors only where the UI genuinely
      changed. Assert record/revision stability on a no-op, then the exact
      chosen change after Apply.
    test: setar archive journey works on phone and desktop in Chromium and WebKit
  - id: ac-7
    description: Archive failure is a different result from an up-to-date archive.
      Drive the existing failed-save condition through the user-facing Refresh
      route, leave and return, then use a clear retry action. The unchanged hash
      must not claim success while only memory holds the change. Prove the old
      durable copy before retry and one correct change after acknowledgement and
      reload. Preserve cancellation, partial answers and the existing store
      refusal/rollback tests.
    test: archive Refresh keeps a failed local save retryable when the published
      index is unchanged
docsDelta:
  - docs/setar-archive.md
createdAt: 2026-12-08T21:17:07.932Z
amendments:
  - at: 2026-12-09T00:24:49.283Z
    reason: Expose failed recovery-copy acknowledgement from the shared notes editor
      to the update hold
    description: "allow: +src/components/ItemNotes.tsx"
---

# Offer real updates between practice sessions and simplify Setar archive Refresh

- **Issue:** https://github.com/ethan-ghoreishi/practice-compass/issues/66
- **Risk tier:** normal — a feature or bug — full checks plus a sealed fresh-eyes review
- **Baseline:** ebb7f57d95e0ae603ab94ac8fbfe849a27b1daca on main _(never re-baselined)_
- **Intent:** 20261208-offer-real-updates-between-practice-sess-b9c6

## You may only change

- src/components/appUpdate.ts
- src/components/appUpdate.test.ts
- src/components/appUpdateWorker.ts
- src/components/Layout.tsx
- src/main.tsx
- src/App.tsx
- src/pages/Today.tsx
- src/pages/ActiveBlock.tsx
- src/pages/CloseBlock.tsx
- src/pages/RoutineRunner.tsx
- src/pages/SessionPlan.tsx
- src/components/closeDraft.ts
- src/sw.ts
- public/app-update-worker.js
- public/sw.js
- vite.config.ts
- scripts/app-version.mjs
- src/vite-env.d.ts
- src/components/ArchiveRefresh.tsx
- src/domain/recordings.ts
- src/domain/recordings.test.ts
- src/store/useStore.ts
- src/store/archiveIndex.test.ts
- src/components/direction.test.ts
- tests/app-update.browser.test.ts
- tests/app-update-practice.browser.test.ts
- tests/app-version.test.ts
- tests/setarArchive.browser.test.ts
- tests/setar-review-ui.browser.test.ts
- tests/setar-lifecycle.browser.test.ts
- tests/setar-practice.browser.test.ts
- tests/setar-practice-inbound.browser.test.ts
- tests/practiceBrowser.ts
- docs/setar-archive.md
- README.md
- tests/fixtures/setar-review-ui.json
- src/components/ItemNotes.tsx

## Never touch

- src/store/idb.ts
- src/store/backup.ts
- src/store/syncEngine.ts
- src/store/githubSync.ts
- src/domain/sourceReconcile.ts
- src/domain/scheduling.ts
- src/domain/scoring.ts
- .github/workflows/**

## Non-goals

- Keep the app origin, scope, start URL and offline precache compatible with the shipped install. Preserve practice, schedules, attachments, device settings and credentials, plus existing storage, sync, backup and stale-writer protections.
- Archive Refresh reads the published index. Reconciliation, stale-premise refusal, unanswered choices, standing differences, Restore, field ownership and durable write/retry keep their present semantics. Musical declarations stay with the Mac operator.
- Scope paths give implementation latitude. In useStore.ts only expose existing practice/preview or failed-save facts read-only if necessary. No change to persistence, write authority, save/retry semantics, schema, NAS operator/publisher or credential handling. If inspection demonstrates such a change is needed, report the specific dependency for re-framing.
- Defer a Settings redesign, archive maintenance dashboard, telemetry, forced updates, cache resets, reinstall procedures and unrelated performance or dependency work. Reuse the existing tests of settled behaviour. The configured Check runs as normal.

## Acceptance checks (definition of done)

- [ ] **ac-1** — Release identity. Use the production host in both engines: controlled V2 → worker with the same app payload → genuinely different release. Keep the first transition quiet across reload, reopen and repeated checks, then discover the genuine change. Also exercise first/uncontrolled launch, unknown or failed identity (including offline/non-OK), candidate supersession, and late results in the cheapest suitable harness. Unknown is retryable. Include a genuine asset-only change as a positive control if the proposed identity could miss it. Check what code the page can actually run, independently of the detector. _(proof: a replacement worker for the running release stays quiet and the next real release is offered)_
- [ ] **ac-2** — Tap ownership. Extend the existing controller test with a waiting worker becoming redundant after a tap, followed by an unrelated controller change, then a fresh authorised tap. The expired attempt produces zero navigations, the fresh one at most one. A stale response, a double tap, an offline identity check or another window cannot leave a latent reload or make a valid retry impossible. _(proof: the update offer follows the live registration and only the tapping window reloads)_
- [ ] **ac-3** — Real upgrade and compatibility. Reuse the production two-window journey for the shipped worker contract → new release, actual activation, one navigation in the tapping window, quiet foreground/reconnect, offline reopen and a genuinely removed route. A runtime error or simple network failure on the current release must still surface as itself. Cover a pre-fix page/worker transition without teaching the old worker the new protocol. Keep existing cold-start refusal and regular route-error evidence. A known synthetic record, its review date and device setting survive; verify attachment bytes on the supported Chromium route and retain state-only WebKit coverage. _(proof: a published update installs on the first reload in both engines without loops or surprise reloads)_
- [ ] **ac-4** — Practice owns the window. Through normal screens, offer a real update during an ordinary or plan block, a routine, paused/away practice and an unsaved close. Type an observation, go Back from Close, return and save it. Hold and fail a completion acknowledgement, then retry. Include the plan between blocks and the routine completion screen, where the running object may already be cleared. While practice, its recoverable draft or an unresolved completion needs the window, routine update UI does not intrude and a delayed prior tap cannot navigate it away. At the safe break the genuine offer is reachable. Prove the expected minutes, text, row count and review decision after reload using a seeded case. Reuse existing session proofs rather than re-testing the scheduling algorithm. _(proof: unfinished practice and pending completion survive an update arriving in the same window)_
- [ ] **ac-5** — Build provenance. Extend the existing stamp test with independently named co-located src tests, root tests and governance-only commits, plus a real shipped module or asset. The test and record commits hold the stamp steady and the shipped change advances it in a full checkout. Commit 21c420b is a real test-only example. Keep the existing byte-identical build checks and supported explicit override/shallow-checkout behaviour. _(proof: the build stamp names the last commit that changed what ships)_
- [ ] **ac-6** — Archive result. On a current, durably saved graph with ordinary diagnostics, Refresh gives one result, identifies each relevant class and gives a shared Mac instruction once, and requires no Apply/Already current/Cancel decision. Keep technical and previously hidden details available. Label fetched/accepted facts truthfully, including idle and done states. A new published change, an unanswered question or a deliberately selected standing field still leads to the appropriate preview and explicit Apply. Extend the existing synthetic phone/desktop journey and update its sibling selectors only where the UI genuinely changed. Assert record/revision stability on a no-op, then the exact chosen change after Apply. _(proof: setar archive journey works on phone and desktop in Chromium and WebKit)_
- [ ] **ac-7** — Archive failure is a different result from an up-to-date archive. Drive the existing failed-save condition through the user-facing Refresh route, leave and return, then use a clear retry action. The unchanged hash must not claim success while only memory holds the change. Prove the old durable copy before retry and one correct change after acknowledgement and reload. Preserve cancellation, partial answers and the existing store refusal/rollback tests. _(proof: archive Refresh keeps a failed local save retryable when the published index is unchanged)_

## Docs to update

- docs/setar-archive.md

## Amendments

- 2026-12-09T00:24:49.283Z — Expose failed recovery-copy acknowledgement from the shared notes editor to the update hold: allow: +src/components/ItemNotes.tsx

