---
id: 20261208-offer-real-updates-between-practice-sess-b9c6
contractId: 20261208-offer-real-updates-between-practice-sess-b9c6
patchId: af9757287bbf5d8c53427743abfefe4d6e5533b8
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: removed-route-recovery-is-proven-and-actionable
    summary: Prove the failed route asset and a live recovery target. Keep recovery
      scoped to the failed route.
    counterexample: Load A uncontrolled with A active, serve B without A's entry but
      retain a More chunk that executes and throws TypeError. The original error
      is swallowed, and leaving More for Today still offers Reload into A. A
      route chunk missing while the entry returns 200 is missed, and an entry
      503 with a different controller is treated as removal.
  - family: release-offer-and-reload-bind-to-the-actual-worker
    summary: Keep a verified serving release reachable and recheck the tapped worker
      at navigation.
    counterexample: Tap waiting B, let C become the controller before this window
      processes B's queued activated event, then deliver that event. The window
      reloads onto C. A silent installed waiter also masks an already verified
      and usable active B.
  - family: practice-reload-preserves-recoverable-inputs
    summary: Keep the window when a recoverable notes editor has words only in
      memory, including when its local recovery copy fails.
    counterexample: On Item Detail or Lesson Notes, with a genuine update ready,
      refuse only the note-draft localStorage write. Type new text and take
      Reload before the quiet timer. IndexedDB still holds the old note, the
      recovery copy is absent, and windowHold is unsaved false.
  - family: archive-current-means-durably-current
    summary: Tie Restore's status and preview to the durable graph, including
      acknowledgement by another write while Settings is open.
    counterexample: Refresh a graph with a hidden resource, refuse Restore, repair
      storage and save a theme on the same Settings screen. The save durably
      lifts the suppression. Refresh shows Already current alongside the stale
      Restore Not saved alert and Try again.
  - family: archive-result-keeps-published-detail-reachable
    summary: Keep the last successfully fetched commit, hash and diagnostics
      together until a new successful fetch replaces them.
    counterexample: Refresh successfully, then fail a subsequent Refresh on the same
      screen. Technical details still shows the last fetch time but drops that
      fetch's published commit, hash and file-by-file notes.
createdAt: 2026-12-09T00:05:14.246Z
sealedAt: 2026-12-09T00:18:20.927Z
---

# Review: Offer real updates between practice sessions and simplify Setar archive Refresh

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261208-offer-real-updates-between-practice-sess-b9c6
- **Issue:** https://github.com/ethan-ghoreishi/practice-compass/issues/66
- **Risk tier:** normal — a feature or bug — full checks plus a sealed fresh-eyes review
- **Diff patch-id:** `af9757287bbf5d8c53427743abfefe4d6e5533b8`
- **Computed by:** prismatica 0.13.0 · build sha256:20755b1b381377fd · installed package, not registry-verified

## The plan the owner approved

Verbatim. `assumptions` and `possibleConflicts` are the Planner's advisory
reading — check them against the diff rather than accepting them.

````yaml
# Approved intent: Offer real updates between practice sessions and simplify Setar archive Refresh

The owner imported this plan and confirmed the change. Its approved meaning is
recorded here verbatim; the transport snapshot is deliberately omitted.

- **Kind:** existing-flow
- **Risk tier:** normal
- **Builder:** claude

## What the owner asked for

This is the wording the owner and the planning agent settled on together, taken
from the plan itself — not a description reconstructed afterwards.

> Known issues and priorities:
> - Since yesterday, “A new version is ready” appears repeatedly, even after reloading. Investigate the underlying cause and ensure updates are reliable, effortless and do not interrupt practice or endanger saved data.
> - Setar archive Refresh remains somewhat verbose and confusing despite the previous improvements. Assess whether further simplification would deliver meaningful value.
> - Identify other material functional, reliability, usability, performance or architectural defects, including AI-generated logic errors and unnecessary complexity.
> Practice Compass is a personal, single-user application. Prioritise genuine everyday value, effortless interaction, data integrity and long-term maintainability. Apply a proportionate security model: address realistic threats to my data, credentials, NAS or connected services, but avoid speculative security hardening and enterprise-grade complexity.
> 
> Exercise full autonomy. Challenge existing assumptions and choose the narrowest effective solutions. Give the builder equivalent freedom over implementation. Prefer deletion, consolidation and reuse over additional mechanisms.
> 
> Learn from the previous prolonged builder-reviewer cycles:
> - Resolve material architectural uncertainties during planning.
> - Define clear, realistic and testable acceptance boundaries around complete behaviour families rather than individual symptoms.
> - Require shared-cause fixes and proportionate verification across affected consumers.
> - Reuse valid evidence and avoid reopening settled functionality without demonstrated cause.
> - Distinguish release-blocking defects from acceptable limitations and optional improvements.
> Preserve existing data, scheduling intelligence and established functionality. Do not compromise genuine data safety to simplify implementation or verification.
> 
> Determine the optimal scope and tier based on repository evidence, rather than assuming a large lane is necessary.
> 
> Installed Mac app. I clicked on the Reload button that appeared on the app

## Why

One normal lane. The update defect is reproducible with the published app and belongs in the existing update path. The secondary archive change is worthwhile because even a successful everyday check currently asks the musician what to do next. PR #65 already settled archive reconciliation, storage and scheduling behaviour. Keep those decisions and the passing 30 November deploy run 46538947034 as baseline evidence. Claude chooses the smallest implementation that passes the behavioural checks. Release blockers are a false or lost genuine offer, surprise reload, interruption or loss of practice, and an archive result that masks an outstanding choice or failed save. Exact wording, placement, and WebKit’s internal reinstall trigger are outside the release gate.

## Today

On 8 December the installed Mac app displayed Reload on Today while Settings showed the live build 2026-11-30·c1b85b3. The deployed and locally cached shell named assets/index-DaQOht5_.js, and the stored worker’s SHA-256 matched Pages. During that launch native WebKit loaded the active registration and installed another waiting worker. No Pages deployment followed 30 November. On the controlled path appUpdate.ts classifies every other worker object as newer. With the public production files, changing only a worker comment reproduced the false offer in Chromium and WebKit. The uncontrolled path reads the current network URL for every candidate and counts unreadable or nonmatching text as newer. A superseded tap leaves a controllerchange listener armed. The ordinary offer is hidden only for the literal /close, although going Back from Close keeps its draft in memory. Separately, the build stamp includes co-located tests. On the connected Mac, a current archive with advisory diagnostics displayed an Already current status, an Already current primary button, Cancel and instructions for Apply. Technical details also uses local acceptedAt as the time the index last changed.

## Instead

A normal update is offered only when a different deployable app release is ready and the musician can safely take it. A single deliberate tap applies it in that window. The current release stays quiet on subsequent loads and checks. A routine archive check ends with a clear result, any action needed in Compass, and any work belonging in Setar classes on the Mac. Detail and deliberate choices remain available on demand.

## Advisory — the planning agent's reading, not established fact

The two lists below are the planning agent's interpretation. Deterministic code
checked that this plan is complete, in scope, correctly bound, and correctly
tiered; it did not and cannot check whether this reading of the app is right.
Verify them against the code.

**Assumptions**

- Native WebKit installed a waiting worker behind a page already on the published release. Its reason for that installation, and the first trigger on 7 December, are unknown. The app must handle that legitimate lifecycle state regardless of its cause.
- Before dependent changes, exercise the comparison on the existing production host fixture: start on V2, serve its V3 worker-only variant, then a genuinely different app. Use known build outputs and visible Settings stamps as the oracle. A candidate-specific release ID carried by the built worker is one viable design. A fetch of the shared sw.js URL describes whatever the host serves now. Reconsider any design that conflates two simultaneously available builds, stalls a genuine successor behind a same-release worker, or requires a pre-fix worker to answer a new protocol.
- Configured Vitest includes real Chromium and WebKit. The installed Mac observation and the two-engine reproduction serve different purposes. Retain a short sanitised reproduction and its limits beside the changed checks or in existing documentation. After deployment verify the original Dock app across reopen and foreground as a field check. No live deployment or personal practice data is required to seal.

**Possible conflicts**

- Suppressing every offer while a session exists can strand a musician when the active or close route itself was removed. Keep explicit recovery available where it is needed, and protect recoverable practice and any usable draft. Cold-start schema refusal and the stale-data window warning have distinct purposes. Use the same route matching as the router, including supported equivalent spellings. A literal /close check misses /close/.
- An unchanged archive index can still have a selectable difference, a restored suppression, a stale answer, or a previously failed local save. Decide from existing preview and durability facts. A failed write must remain visibly retryable after leaving and returning to Settings. A routine check alone must never apply a choice.

## The complete approved plan

```json
{
  "format": "prismatica/start@1",
  "request": "Known issues and priorities:\n- Since yesterday, “A new version is ready” appears repeatedly, even after reloading. Investigate the underlying cause and ensure updates are reliable, effortless and do not interrupt practice or endanger saved data.\n- Setar archive Refresh remains somewhat verbose and confusing despite the previous improvements. Assess whether further simplification would deliver meaningful value.\n- Identify other material functional, reliability, usability, performance or architectural defects, including AI-generated logic errors and unnecessary complexity.\nPractice Compass is a personal, single-user application. Prioritise genuine everyday value, effortless interaction, data integrity and long-term maintainability. Apply a proportionate security model: address realistic threats to my data, credentials, NAS or connected services, but avoid speculative security hardening and enterprise-grade complexity.\n\nExercise full autonomy. Challenge existing assumptions and choose the narrowest effective solutions. Give the builder equivalent freedom over implementation. Prefer deletion, consolidation and reuse over additional mechanisms.\n\nLearn from the previous prolonged builder-reviewer cycles:\n- Resolve material architectural uncertainties during planning.\n- Define clear, realistic and testable acceptance boundaries around complete behaviour families rather than individual symptoms.\n- Require shared-cause fixes and proportionate verification across affected consumers.\n- Reuse valid evidence and avoid reopening settled functionality without demonstrated cause.\n- Distinguish release-blocking defects from acceptable limitations and optional improvements.\nPreserve existing data, scheduling intelligence and established functionality. Do not compromise genuine data safety to simplify implementation or verification.\n\nDetermine the optimal scope and tier based on repository evidence, rather than assuming a large lane is necessary.\n\nInstalled Mac app. I clicked on the Reload button that appeared on the app",
  "builder": "claude",
  "summary": "Offer real updates between practice sessions and simplify Setar archive Refresh",
  "rationale": "One normal lane. The update defect is reproducible with the published app and belongs in the existing update path. The secondary archive change is worthwhile because even a successful everyday check currently asks the musician what to do next. PR #65 already settled archive reconciliation, storage and scheduling behaviour. Keep those decisions and the passing 30 November deploy run 46538947034 as baseline evidence. Claude chooses the smallest implementation that passes the behavioural checks. Release blockers are a false or lost genuine offer, surprise reload, interruption or loss of practice, and an archive result that masks an outstanding choice or failed save. Exact wording, placement, and WebKit’s internal reinstall trigger are outside the release gate.",
  "kind": "existing-flow",
  "flowId": "install-the-app-and-keep-it-current",
  "currentBehaviour": "On 8 December the installed Mac app displayed Reload on Today while Settings showed the live build 2026-11-30·c1b85b3. The deployed and locally cached shell named assets/index-DaQOht5_.js, and the stored worker’s SHA-256 matched Pages. During that launch native WebKit loaded the active registration and installed another waiting worker. No Pages deployment followed 30 November. On the controlled path appUpdate.ts classifies every other worker object as newer. With the public production files, changing only a worker comment reproduced the false offer in Chromium and WebKit. The uncontrolled path reads the current network URL for every candidate and counts unreadable or nonmatching text as newer. A superseded tap leaves a controllerchange listener armed. The ordinary offer is hidden only for the literal /close, although going Back from Close keeps its draft in memory. Separately, the build stamp includes co-located tests. On the connected Mac, a current archive with advisory diagnostics displayed an Already current status, an Already current primary button, Cancel and instructions for Apply. Technical details also uses local acceptedAt as the time the index last changed.",
  "desiredBehaviour": "A normal update is offered only when a different deployable app release is ready and the musician can safely take it. A single deliberate tap applies it in that window. The current release stays quiet on subsequent loads and checks. A routine archive check ends with a clear result, any action needed in Compass, and any work belonging in Setar classes on the Mac. Detail and deliberate choices remain available on demand.",
  "mustNotChange": [
    "Keep the app origin, scope, start URL and offline precache compatible with the shipped install. Preserve practice, schedules, attachments, device settings and credentials, plus existing storage, sync, backup and stale-writer protections.",
    "Archive Refresh reads the published index. Reconciliation, stale-premise refusal, unanswered choices, standing differences, Restore, field ownership and durable write/retry keep their present semantics. Musical declarations stay with the Mac operator."
  ],
  "assumptions": [
    "Native WebKit installed a waiting worker behind a page already on the published release. Its reason for that installation, and the first trigger on 7 December, are unknown. The app must handle that legitimate lifecycle state regardless of its cause.",
    "Before dependent changes, exercise the comparison on the existing production host fixture: start on V2, serve its V3 worker-only variant, then a genuinely different app. Use known build outputs and visible Settings stamps as the oracle. A candidate-specific release ID carried by the built worker is one viable design. A fetch of the shared sw.js URL describes whatever the host serves now. Reconsider any design that conflates two simultaneously available builds, stalls a genuine successor behind a same-release worker, or requires a pre-fix worker to answer a new protocol.",
    "Configured Vitest includes real Chromium and WebKit. The installed Mac observation and the two-engine reproduction serve different purposes. Retain a short sanitised reproduction and its limits beside the changed checks or in existing documentation. After deployment verify the original Dock app across reopen and foreground as a field check. No live deployment or personal practice data is required to seal."
  ],
  "possibleConflicts": [
    "Suppressing every offer while a session exists can strand a musician when the active or close route itself was removed. Keep explicit recovery available where it is needed, and protect recoverable practice and any usable draft. Cold-start schema refusal and the stale-data window warning have distinct purposes. Use the same route matching as the router, including supported equivalent spellings. A literal /close check misses /close/.",
    "An unchanged archive index can still have a selectable difference, a restored suppression, a stale answer, or a previously failed local save. Decide from existing preview and durability facts. A failed write must remain visibly retryable after leaving and returning to Settings. A routine check alone must never apply a choice."
  ],
  "scope": {
    "allow": [
      "src/components/appUpdate.ts",
      "src/components/appUpdate.test.ts",
      "src/components/appUpdateWorker.ts",
      "src/components/Layout.tsx",
      "src/main.tsx",
      "src/App.tsx",
      "src/pages/Today.tsx",
      "src/pages/ActiveBlock.tsx",
      "src/pages/CloseBlock.tsx",
      "src/pages/RoutineRunner.tsx",
      "src/pages/SessionPlan.tsx",
      "src/components/closeDraft.ts",
      "src/sw.ts",
      "public/app-update-worker.js",
      "public/sw.js",
      "vite.config.ts",
      "scripts/app-version.mjs",
      "src/vite-env.d.ts",
      "src/components/ArchiveRefresh.tsx",
      "src/domain/recordings.ts",
      "src/domain/recordings.test.ts",
      "src/store/useStore.ts",
      "src/store/archiveIndex.test.ts",
      "src/components/direction.test.ts",
      "tests/app-update.browser.test.ts",
      "tests/app-update-practice.browser.test.ts",
      "tests/app-version.test.ts",
      "tests/setarArchive.browser.test.ts",
      "tests/setar-review-ui.browser.test.ts",
      "tests/setar-lifecycle.browser.test.ts",
      "tests/setar-practice.browser.test.ts",
      "tests/setar-practice-inbound.browser.test.ts",
      "tests/practiceBrowser.ts",
      "docs/setar-archive.md",
      "README.md",
      "tests/fixtures/setar-review-ui.json"
    ],
    "forbid": [
      "src/store/idb.ts",
      "src/store/backup.ts",
      "src/store/syncEngine.ts",
      "src/store/githubSync.ts",
      "src/domain/sourceReconcile.ts",
      "src/domain/scheduling.ts",
      "src/domain/scoring.ts",
      ".github/workflows/**"
    ]
  },
  "exclusions": [
    "Scope paths give implementation latitude. In useStore.ts only expose existing practice/preview or failed-save facts read-only if necessary. No change to persistence, write authority, save/retry semantics, schema, NAS operator/publisher or credential handling. If inspection demonstrates such a change is needed, report the specific dependency for re-framing.",
    "Defer a Settings redesign, archive maintenance dashboard, telemetry, forced updates, cache resets, reinstall procedures and unrelated performance or dependency work. Reuse the existing tests of settled behaviour. The configured Check runs as normal."
  ],
  "acceptance": [
    {
      "description": "Release identity. Use the production host in both engines: controlled V2 → worker with the same app payload → genuinely different release. Keep the first transition quiet across reload, reopen and repeated checks, then discover the genuine change. Also exercise first/uncontrolled launch, unknown or failed identity (including offline/non-OK), candidate supersession, and late results in the cheapest suitable harness. Unknown is retryable. Include a genuine asset-only change as a positive control if the proposed identity could miss it. Check what code the page can actually run, independently of the detector.",
      "test": "a replacement worker for the running release stays quiet and the next real release is offered"
    },
    {
      "description": "Tap ownership. Extend the existing controller test with a waiting worker becoming redundant after a tap, followed by an unrelated controller change, then a fresh authorised tap. The expired attempt produces zero navigations, the fresh one at most one. A stale response, a double tap, an offline identity check or another window cannot leave a latent reload or make a valid retry impossible.",
      "test": "the update offer follows the live registration and only the tapping window reloads"
    },
    {
      "description": "Real upgrade and compatibility. Reuse the production two-window journey for the shipped worker contract → new release, actual activation, one navigation in the tapping window, quiet foreground/reconnect, offline reopen and a genuinely removed route. A runtime error or simple network failure on the current release must still surface as itself. Cover a pre-fix page/worker transition without teaching the old worker the new protocol. Keep existing cold-start refusal and regular route-error evidence. A known synthetic record, its review date and device setting survive; verify attachment bytes on the supported Chromium route and retain state-only WebKit coverage.",
      "test": "a published update installs on the first reload in both engines without loops or surprise reloads"
    },
    {
      "description": "Practice owns the window. Through normal screens, offer a real update during an ordinary or plan block, a routine, paused/away practice and an unsaved close. Type an observation, go Back from Close, return and save it. Hold and fail a completion acknowledgement, then retry. Include the plan between blocks and the routine completion screen, where the running object may already be cleared. While practice, its recoverable draft or an unresolved completion needs the window, routine update UI does not intrude and a delayed prior tap cannot navigate it away. At the safe break the genuine offer is reachable. Prove the expected minutes, text, row count and review decision after reload using a seeded case. Reuse existing session proofs rather than re-testing the scheduling algorithm.",
      "test": "unfinished practice and pending completion survive an update arriving in the same window"
    },
    {
      "description": "Build provenance. Extend the existing stamp test with independently named co-located src tests, root tests and governance-only commits, plus a real shipped module or asset. The test and record commits hold the stamp steady and the shipped change advances it in a full checkout. Commit 21c420b is a real test-only example. Keep the existing byte-identical build checks and supported explicit override/shallow-checkout behaviour.",
      "test": "the build stamp names the last commit that changed what ships"
    },
    {
      "description": "Archive result. On a current, durably saved graph with ordinary diagnostics, Refresh gives one result, identifies each relevant class and gives a shared Mac instruction once, and requires no Apply/Already current/Cancel decision. Keep technical and previously hidden details available. Label fetched/accepted facts truthfully, including idle and done states. A new published change, an unanswered question or a deliberately selected standing field still leads to the appropriate preview and explicit Apply. Extend the existing synthetic phone/desktop journey and update its sibling selectors only where the UI genuinely changed. Assert record/revision stability on a no-op, then the exact chosen change after Apply.",
      "test": "setar archive journey works on phone and desktop in Chromium and WebKit"
    },
    {
      "description": "Archive failure is a different result from an up-to-date archive. Drive the existing failed-save condition through the user-facing Refresh route, leave and return, then use a clear retry action. The unchanged hash must not claim success while only memory holds the change. Prove the old durable copy before retry and one correct change after acknowledgement and reload. Preserve cancellation, partial answers and the existing store refusal/rollback tests.",
      "test": "archive Refresh keeps a failed local save retryable when the published index is unchanged"
    }
  ],
  "risk": {
    "touchesAuth": false,
    "touchesPayments": false,
    "touchesSavedData": false,
    "copyOnly": false,
    "rationale": "Product code changes release detection, reload eligibility and the archive presentation. Persisted records, the data model, write paths and credentials stay under existing owners. The danger is losing work through navigation or hiding an existing retry. Explicitly verify both in synthetic profiles. A storage or reconciliation change would need a new risk assessment."
  },
  "delta": {
    "step": 3,
    "today": "The musician can be offered the build already on the Mac and can see Reload while playing or holding a close draft.",
    "instead": "Check in the background. Offer a proven release change at a safe break, with one Reload for this window. Keep a deliberate way forward when the current route cannot load.",
    "keep": [
      "Offline launch and practice, existing install and scope, hourly, foreground and reconnect discovery, and an explicit per-window reload."
    ],
    "assumptions": [],
    "showMe": "With a current app open, replace its worker with one serving the identical release, then publish a different release while practising. Finish the practice, take the new version once, and reopen offline with the same saved work."
  },
  "desiredRules": [],
  "docsDelta": [
    "docs/setar-archive.md"
  ]
}
```
````

## The Delta this change was framed from

# Check in the background. Offer a proven release change at a safe break, with one Reload for this window. Keep a deliberate way forward when the current route cannot load.

_approved · about "install-the-app-and-keep-it-current" step 3_

## Today

The musician can be offered the build already on the Mac and can see Reload while playing or holding a close draft.

## Instead

Check in the background. Offer a proven release change at a safe break, with one Reload for this window. Keep a deliberate way forward when the current route cannot load.

## Keep

- Offline launch and practice, existing install and scope, hourly, foreground and reconnect discovery, and an explicit per-window reload.

## New assumptions

_none_

## Show me

With a current app open, replace its worker with one serving the identical release, then publish a different release while practising. Finish the practice, take the new version once, and reopen offline with the same saved work.



## Findings from the previous review

```json
[
  {
    "family": "practice-reload-preserves-recoverable-inputs",
    "summary": "Keep the window while practice has recoverable input, including when a different lazy route needs recovery. A delayed tap must use the same protection.",
    "counterexample": "Type an observation in Close, choose Back, then leave for an unvisited More after its chunk is removed. Once the current practice write has landed, the More recovery exception lets Reload navigate even though closeDraft.ts still holds the only copy of the observation. A delayed tap armed at an earlier break takes the same path if it lands here. The normal banner also permits Reload on Today while a recovered teacher question has new text waiting for its autosave."
  },
  {
    "family": "archive-current-means-durably-current",
    "summary": "Refresh and Restore outcomes must follow the durable archive state through pending writes, rejection, remount, retry and later acknowledgement.",
    "counterexample": "Hold Apply in IndexedDB, leave Settings, return and Refresh the same index. It says Already current with the old durable copy, and remains there when the abandoned screen's write rejects. A later whole-state save can land the new graph while the next Settings mount still says Not saved. A refused Restore of a hidden file also permits Already current while the durable copy still hides it."
  },
  {
    "family": "release-offer-and-reload-bind-to-the-actual-worker",
    "summary": "Compare the worker's own release with the running page and keep the advertised worker's identity through the tap.",
    "counterexample": "A page runs A while B becomes active before A wires its registration, or takes control before A starts its entry module. B is permanently tagged current and never asked. If B was offered and the next waiting worker is A before the UI updates, the old tap sends SKIP_WAITING to that unasked A."
  },
  {
    "family": "removed-route-recovery-is-proven-and-actionable",
    "summary": "Only confirmed removed code should become a recovery offer, and the offer must act on a release that can serve that route using the router's own path matching.",
    "counterexample": "An old More module throws while the host serves a different index. App.tsx drops the original error because routeCodeMissing only compares entries, then Reload can run with old A still the sole active worker. Recovery shows for router path /close/ at #close/ but the tap does nothing, and /routine/new does not match the single RoutineEdit recovery key."
  },
  {
    "family": "archive-result-keeps-published-detail-reachable",
    "summary": "The same fetched archive result keeps its published commit and underlying diagnostics inspectable after Apply and save retry.",
    "counterexample": "Apply an index with file diagnostics. The completed result still names affected classes, but Technical details drops the published commit and all file-by-file notes because it only reads preview.plan. A successful save-only retry discards the plan as well."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.
Review the whole current patch, including behaviour outside those findings.

## Files in this diff

- README.md
- docs/setar-archive.md
- scripts/app-version.mjs
- src/App.tsx
- src/components/ArchiveRefresh.tsx
- src/components/Layout.tsx
- src/components/appUpdate.test.ts
- src/components/appUpdate.ts
- src/components/closeDraft.ts
- src/domain/recordings.test.ts
- src/domain/recordings.ts
- src/main.tsx
- src/pages/RoutineRunner.tsx
- src/store/useStore.ts
- src/sw.ts
- tests/app-update-practice.browser.test.ts
- tests/app-update.browser.test.ts
- tests/app-version.test.ts
- tests/practiceBrowser.ts
- tests/setar-lifecycle.browser.test.ts
- tests/setar-practice-inbound.browser.test.ts
- tests/setar-practice.browser.test.ts
- tests/setar-review-ui.browser.test.ts
- tests/setarArchive.browser.test.ts
- vite.config.ts

## Check against the contract

- [ ] **ac-1** — Release identity. Use the production host in both engines: controlled V2 → worker with the same app payload → genuinely different release. Keep the first transition quiet across reload, reopen and repeated checks, then discover the genuine change. Also exercise first/uncontrolled launch, unknown or failed identity (including offline/non-OK), candidate supersession, and late results in the cheapest suitable harness. Unknown is retryable. Include a genuine asset-only change as a positive control if the proposed identity could miss it. Check what code the page can actually run, independently of the detector. _(proof: a replacement worker for the running release stays quiet and the next real release is offered)_
- [ ] **ac-2** — Tap ownership. Extend the existing controller test with a waiting worker becoming redundant after a tap, followed by an unrelated controller change, then a fresh authorised tap. The expired attempt produces zero navigations, the fresh one at most one. A stale response, a double tap, an offline identity check or another window cannot leave a latent reload or make a valid retry impossible. _(proof: the update offer follows the live registration and only the tapping window reloads)_
- [ ] **ac-3** — Real upgrade and compatibility. Reuse the production two-window journey for the shipped worker contract → new release, actual activation, one navigation in the tapping window, quiet foreground/reconnect, offline reopen and a genuinely removed route. A runtime error or simple network failure on the current release must still surface as itself. Cover a pre-fix page/worker transition without teaching the old worker the new protocol. Keep existing cold-start refusal and regular route-error evidence. A known synthetic record, its review date and device setting survive; verify attachment bytes on the supported Chromium route and retain state-only WebKit coverage. _(proof: a published update installs on the first reload in both engines without loops or surprise reloads)_
- [ ] **ac-4** — Practice owns the window. Through normal screens, offer a real update during an ordinary or plan block, a routine, paused/away practice and an unsaved close. Type an observation, go Back from Close, return and save it. Hold and fail a completion acknowledgement, then retry. Include the plan between blocks and the routine completion screen, where the running object may already be cleared. While practice, its recoverable draft or an unresolved completion needs the window, routine update UI does not intrude and a delayed prior tap cannot navigate it away. At the safe break the genuine offer is reachable. Prove the expected minutes, text, row count and review decision after reload using a seeded case. Reuse existing session proofs rather than re-testing the scheduling algorithm. _(proof: unfinished practice and pending completion survive an update arriving in the same window)_
- [ ] **ac-5** — Build provenance. Extend the existing stamp test with independently named co-located src tests, root tests and governance-only commits, plus a real shipped module or asset. The test and record commits hold the stamp steady and the shipped change advances it in a full checkout. Commit 21c420b is a real test-only example. Keep the existing byte-identical build checks and supported explicit override/shallow-checkout behaviour. _(proof: the build stamp names the last commit that changed what ships)_
- [ ] **ac-6** — Archive result. On a current, durably saved graph with ordinary diagnostics, Refresh gives one result, identifies each relevant class and gives a shared Mac instruction once, and requires no Apply/Already current/Cancel decision. Keep technical and previously hidden details available. Label fetched/accepted facts truthfully, including idle and done states. A new published change, an unanswered question or a deliberately selected standing field still leads to the appropriate preview and explicit Apply. Extend the existing synthetic phone/desktop journey and update its sibling selectors only where the UI genuinely changed. Assert record/revision stability on a no-op, then the exact chosen change after Apply. _(proof: setar archive journey works on phone and desktop in Chromium and WebKit)_
- [ ] **ac-7** — Archive failure is a different result from an up-to-date archive. Drive the existing failed-save condition through the user-facing Refresh route, leave and return, then use a clear retry action. The unchanged hash must not claim success while only memory holds the change. Prove the old durable copy before retry and one correct change after acknowledgement and reload. Preserve cancellation, partial answers and the existing store refusal/rollback tests. _(proof: archive Refresh keeps a failed local save retryable when the published index is unchanged)_

## Flow impact — detected vs reported

**Detected from the diff:**

- **adjust-how-scheduling-works** — touched via src/store/useStore.ts
- **back-up-and-restore** — touched via src/store/useStore.ts
- **capture-a-practice-item** — touched via src/store/useStore.ts
- **clear-a-due-review** — touched via src/store/useStore.ts
- **install-the-app-and-keep-it-current** — touched via src/components/Layout.tsx, vite.config.ts
- **log-a-class** — touched via src/components/ArchiveRefresh.tsx, src/domain/recordings.ts, src/store/useStore.ts
- **point-this-device-at-the-nas** — touched via src/domain/recordings.ts
- **practise-todays-recommendation** — touched via src/store/useStore.ts
- **prepare-for-the-next-class** — touched via src/pages/RoutineRunner.tsx
- **run-a-session-plan** — touched via src/store/useStore.ts
- **sync-devices-via-github** — touched via src/App.tsx
- **work-a-pathway-stage** — touched via src/pages/RoutineRunner.tsx, src/store/useStore.ts

**Possibly affected (shares a mechanic with a detected flow):**

- **browse-my-repertoire** — shares entity "PracticeItem" with "adjust-how-scheduling-works"
- **see-practice-patterns** — shares entity "PracticeItem" with "adjust-how-scheduling-works"

**What the agent reported:**

## adjust-how-scheduling-works — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## back-up-and-restore — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## capture-a-practice-item — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## clear-a-due-review — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## install-the-app-and-keep-it-current — mechanics-updated

Mapped implementation touched: touchpoint(s) src/components/Layout.tsx, vite.config.ts matched changed file(s) src/components/Layout.tsx, vite.config.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## log-a-class — mechanics-updated

Mapped implementation touched: touchpoint(s) src/components/ArchiveRefresh.tsx, src/domain/recordings.ts, src/store/useStore.ts matched changed file(s) src/components/ArchiveRefresh.tsx, src/domain/recordings.ts, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## point-this-device-at-the-nas — mechanics-updated

Mapped implementation touched: touchpoint(s) src/domain/recordings.ts matched changed file(s) src/domain/recordings.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## practise-todays-recommendation — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## prepare-for-the-next-class — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/RoutineRunner.tsx matched changed file(s) src/pages/RoutineRunner.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## run-a-session-plan — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## work-a-pathway-stage — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/RoutineRunner.tsx, src/store/useStore.ts matched changed file(s) src/pages/RoutineRunner.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## browse-my-repertoire — unchanged

No repertoire screen, search or item model changed; the change touches update offering and the Settings archive Refresh only.

## see-practice-patterns — unchanged

Insights and practice totals are untouched; no PracticeItem or block field or derivation changed.

## sync-devices-via-github — unchanged

Sync engine, GitHub transport and Settings sync controls are unchanged; the store only exposes read-only write-landing and archive-save facts, with no persistence or credential change.


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### adjust-how-scheduling-works — Works now

Touchpoints: src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/scheduling.ts, src/domain/plan.ts, src/domain/types.ts, src/store/useStore.ts

Evidence: 4 steps: 4 manually verified

### back-up-and-restore — Works now

Touchpoints: src/store/backup.ts, src/store/idb.ts, src/domain/io.ts, src/pages/Settings.tsx, src/store/useStore.ts

Evidence: 5 steps: 5 manually verified

### capture-a-practice-item — Works now

Touchpoints: src/components/QuickAdd.tsx, src/components/ItemForm.tsx, src/components/itemKinds.ts, src/pages/NewItem.tsx, src/pages/ItemDetail.tsx, src/store/useStore.ts, src/domain/factories.ts

Evidence: 4 steps: 4 manually verified

### clear-a-due-review — Works now

Touchpoints: src/pages/Today.tsx, src/store/useStore.ts, src/domain/scheduling.ts, src/domain/selectors.ts

Evidence: 4 steps: 4 manually verified

### install-the-app-and-keep-it-current — Works now (update proposed)

Proposed step changes:
  The musician Installs the app from its web address.
    Shows: It opens like an app, full screen, with the navigation bar reaching the bottom of the phone.
    Changes: The app's files are cached on the device; practice data stays in the device's own database.
  The musician Practises with no network at all.
    Shows: Everything works — recommendations, blocks, reviews, notes.
    Changes: Nothing is special-cased for being offline; only syncing and opening NAS files need a network.
− Practice Compass Registers its worker once per page and checks for a new build every hour, whenever the app returns to the foreground and on reconnect.
−   Shows: A calm 'A new version is ready.' banner with a Reload button only when this window runs older code than the newest build found — never for the first install of the build it already runs, never an automatic reload, and not while a close is unsaved (it appears right after Save or Discard). A route whose code an update removed shows the banner in its place.
−   Changes: Nothing until the musician chooses to reload. A push that changes no file the build reads publishes byte-identical files, so no banner appears.
− The musician Taps Reload when it suits them.
−   Shows: This window — only this one — restarts once on the newest build found; Settings shows that build's stamp (the last commit that changed what ships). Other open windows keep their offer until their own tap.
−   Changes: Nothing in the practice data — an update replaces code, never data.
+ Practice Compass Registers its worker once per page and checks for a new build every hour, whenever the app returns to the foreground and on reconnect; each worker it finds is asked which release (build stamp) it carries.
+   Shows: A calm 'A new version is ready.' banner with a Reload button only when a worker ready to serve this window carries a different release from the one this window runs — never for the first install of the build it already runs, never for a re-installed worker of the same release, never for a worker that cannot say (asked again at the next check), never an automatic reload. It waits while practice holds the window — a running or paused block, a close, a session plan between blocks, a routine and its completion screen — and while a write has not landed; it appears at the next safe break. A route whose code an update removed shows the banner in its place.
+   Changes: Nothing until the musician chooses to reload. A push that changes no file the build reads (co-located tests included) publishes byte-identical files under the same stamp, so no banner appears.
+ The musician Taps Reload when it suits them.
+   Shows: This window — only this one — restarts once on the newest build found; Settings shows that build's stamp (the last commit that changed what ships). Other open windows keep their offer until their own tap. A tap whose worker was superseded, or which takes effect only after practice has begun again, reloads nothing; the next tap at a break does.
+   Changes: Nothing in the practice data — an update replaces code, never data.

Touchpoints: src/components/Layout.tsx, src/pages/Settings.tsx, vite.config.ts

Evidence: 4 steps: 4 manually verified

### log-a-class — Works now

Touchpoints: src/pages/Lessons.tsx, src/components/Attachments.tsx, src/domain/setarClasses.ts, src/components/ArchiveRefresh.tsx, src/components/LessonReconcile.tsx, src/domain/recordings.ts, src/domain/sourceReconcile.ts, src/domain/lessonReconcile.ts, src/domain/files.ts, src/domain/selectors.ts, src/store/useStore.ts

Evidence: 7 steps: 7 manually verified

### point-this-device-at-the-nas — Works now

Touchpoints: src/pages/Settings.tsx, src/pages/Lessons.tsx, src/domain/recordings.ts, src/store/backup.ts

Evidence: 3 steps: 3 manually verified

### practise-todays-recommendation — Works now

Touchpoints: src/pages/Today.tsx, src/pages/StartBlock.tsx, src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts, src/domain/recommend.ts, src/domain/scoring.ts, src/domain/scheduling.ts, src/domain/blocks.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/domain/practiceSessionModel.ts, src/components/ItemNotes.tsx, src/store/notesDrafts.ts, src/components/practiceCue.ts, src/components/metronome.ts, src/components/TeacherQuestionCapture.tsx

Evidence: 7 steps: 7 manually verified

### prepare-for-the-next-class — Works now

Touchpoints: src/pages/TeacherReport.tsx, src/components/ClassQuestions.tsx, src/domain/questions.ts, src/domain/report.ts, src/pages/Lessons.tsx, src/pages/CloseBlock.tsx, src/components/TeacherQuestionCapture.tsx, src/pages/ActiveBlock.tsx, src/pages/RoutineRunner.tsx, src/domain/lessonAgenda.ts

Evidence: 4 steps: 4 manually verified

### run-a-session-plan — Works now

Touchpoints: src/pages/SessionPlan.tsx, src/pages/Today.tsx, src/pages/ActiveBlock.tsx, src/domain/plan.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/store/useStore.ts, src/domain/lessonAgenda.ts, src/components/ui.tsx, src/components/metronome.ts

Evidence: 6 steps: 6 manually verified

### sync-devices-via-github — Works now

Touchpoints: src/store/syncEngine.ts, src/store/githubSync.ts, src/store/gitRemote.ts, src/domain/sync.ts, src/domain/canonical.ts, src/store/revision.ts, src/pages/Settings.tsx, src/App.tsx

Evidence: 6 steps: 6 manually verified

### work-a-pathway-stage — Works now

Touchpoints: src/pages/PathwayDetail.tsx, src/pages/StageDetail.tsx, src/pages/RoutineRunner.tsx, src/domain/pathways.ts, src/domain/pathwaySeed.ts, src/domain/routines.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/store/useStore.ts, src/pages/Repertoire.tsx, src/components/metronome.ts, src/components/TeacherQuestionCapture.tsx

Evidence: 5 steps: 5 manually verified

## Also look for

- Anything outside the contract's scope or non-goals.
- Silent failures, swallowed errors, missing edge cases.
- Secrets, unsafe defaults, and anything risky for the tier.

## The builder's family proof plan

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Close each family in this round

Independently probe the user-visible result on this patch. For subtle work,
derive a sibling case the builder's test could miss, including after a redesign.
A bound Check tells you which configured checks passed. Judge the current
behaviour even when the builder and the earlier reviewer agree.
Missing or inadequate material evidence is a finding.
Accept equivalent usable evidence from any committed location.

A counterexample is one instance of an invariant. For every finding: name the
invariant it breaks (its family), sweep the repository for every instance of
that invariant — each consumer, sibling function and caller, not only this
diff — and list every instance you found plus the consumers you checked and
found clean. One round that names the whole family saves a round per instance.

## How to finish

Review only — change no files, run no fixes, write no records. Verify builder
claims and earlier findings on the current patch.

End your reply with exactly `SAFE TO SEAL` or `DO NOT SEAL` on its own
final line, and say why. That is a recommendation to the owner, who records
the outcome — sealing is never the reviewer's to do.

If your verdict is `DO NOT SEAL`, your session is repository-read-only and cannot write the findings file itself — the owner does, from what you print. These are THREE separate copy actions, never one shell script: the JSON is DATA and must never be pasted at a normal shell prompt. Do not reconstruct or alter the path, the contract id or either command below — both commands come verbatim from Prismatica; you supply only the structured findings JSON, and it must parse as strict JSON before you present it here. End your reply with exactly these three steps, in this order, each its own fenced code block:

**1. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
cat > '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261208-offer-real-updates-between-practice-sess-b9c6/findings.json'
```

**2. Paste this data, then press Ctrl-D** — one fenced `json` code block containing ONE valid, compact JSON array, with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Strict JSON only: no literal newline inside a quoted string — escape multi-line finding text — and keep the array on one logical line so no viewer's word-wrap can be mistaken for a real line break.

**3. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
prismatica seal '20261208-offer-real-updates-between-practice-sess-b9c6' --request-changes --findings '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261208-offer-real-updates-between-practice-sess-b9c6/findings.json'
```

You remain `--sandbox read-only` throughout: no `--add-dir`, no workspace-write, no heredoc, no shell interpolation, and no other findings transport. The findings file is `/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261208-offer-real-updates-between-practice-sess-b9c6/findings.json`. Never put any of your findings inside either command: they are data the owner pastes, not shell text.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
