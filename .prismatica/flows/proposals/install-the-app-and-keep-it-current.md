---
id: install-the-app-and-keep-it-current
proposalType: update
reason: The offer now follows each worker's own release, and practice or an
  unsaved write holds the window (not only an unsaved close); a delayed earlier
  tap never reloads practice begun since.
proposedBy: agent
createdAt: 2026-12-08T22:08:04.546Z
status: works
presentation:
  title: Install the app and keep it current
  journey: Your data
  order: 14
truth:
  goal: Run the app installed on each device, practise with no network at all, and
    take new versions without ever reinstalling.
  startsWhen: The musician opens the app's web address on a device and installs it
    to the home screen or dock.
  needs: []
  steps:
    - actor: The musician
      action: Installs the app from its web address.
      shows: It opens like an app, full screen, with the navigation bar reaching the
        bottom of the phone.
      changes: The app's files are cached on the device; practice data stays in the
        device's own database.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-30T23:39:30.772Z
        commit: a67d270949b4f109763cc6516c0d5659e04a18d1
    - actor: The musician
      action: Practises with no network at all.
      shows: Everything works — recommendations, blocks, reviews, notes.
      changes: Nothing is special-cased for being offline; only syncing and opening
        NAS files need a network.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-30T23:39:30.772Z
        commit: a67d270949b4f109763cc6516c0d5659e04a18d1
    - actor: Practice Compass
      action: Registers its worker once per page and checks for a new build every
        hour, whenever the app returns to the foreground and on reconnect; each
        worker it finds is asked which release (build stamp) it carries.
      shows: A calm 'A new version is ready.' banner with a Reload button only when a
        worker ready to serve this window carries a different release from the
        one this window runs — never for the first install of the build it
        already runs, never for a re-installed worker of the same release, never
        for a worker that cannot say (asked again at the next check), never an
        automatic reload. It waits while practice holds the window — a running
        or paused block, a close, a session plan between blocks, a routine and
        its completion screen — and while a write has not landed; it appears at
        the next safe break. A route whose code an update removed shows the
        banner in its place.
      changes: Nothing until the musician chooses to reload. A push that changes no
        file the build reads (co-located tests included) publishes
        byte-identical files under the same stamp, so no banner appears.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-08T22:00:00.000Z
    - actor: The musician
      action: Taps Reload when it suits them.
      shows: This window — only this one — restarts once on the newest build found;
        Settings shows that build's stamp (the last commit that changed what
        ships). Other open windows keep their offer until their own tap. A tap
        whose worker was superseded, or which takes effect only after practice
        has begun again, reloads nothing; the next tap at a break does.
      changes: Nothing in the practice data — an update replaces code, never data.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-08T22:00:00.000Z
  endsWith: Both devices run the current version, neither needed reinstalling, and
    neither needs a network to practise.
  variations:
    - name: Offline when a check is due
      differs: The check simply does nothing and tries again later — no error, no
        interruption.
      status: works
    - name: Not now
      differs: Ignoring the banner keeps the current version running for as long as
        the musician likes; the offer comes back.
      status: works
    - name: A failure in the current release
      differs: A route that fails to load on the release the window already runs (its
        own bug, or a network refusal) surfaces as that error — never as an
        update offer or a reload.
      status: works
  rules:
    - Reinstalling is never the update path.
    - An update never interrupts practice — a block, a plan, a routine or its
      completion, or a save still landing — and the reload is always the
      musician's choice.
    - Every core flow works with no network.
  involves:
    - The musician
mechanics:
  touchpoints:
    - src/components/Layout.tsx
    - src/components/appUpdate.ts
    - src/sw.ts
    - src/main.tsx
    - src/pages/Settings.tsx
    - vite.config.ts
    - scripts/app-version.mjs
  routes:
    - /settings
  components:
    - Layout
    - Settings
  entities: []
  tests:
    - file: src/components/appUpdate.test.ts
      steps:
        - 3
        - 4
    - file: tests/app-update.browser.test.ts
      steps:
        - 3
        - 4
    - file: tests/app-update-practice.browser.test.ts
      steps:
        - 3
        - 4
---

# Proposed update: Install the app and keep it current

_Proposed by agent · Works now_

**Reason:** The offer now follows each worker's own release, and practice or an unsaved write holds the window (not only an unsaved close); a delayed earlier tap never reloads practice begun since.

## Goal

Run the app installed on each device, practise with no network at all, and take new versions without ever reinstalling.

## Starts when

The musician opens the app's web address on a device and installs it to the home screen or dock.

## Needs first

_nothing extra required_

## Steps

1. **The musician** Installs the app from its web address.
   - Shows: It opens like an app, full screen, with the navigation bar reaching the bottom of the phone.
   - Changes: The app's files are cached on the device; practice data stays in the device's own database.

2. **The musician** Practises with no network at all.
   - Shows: Everything works — recommendations, blocks, reviews, notes.
   - Changes: Nothing is special-cased for being offline; only syncing and opening NAS files need a network.

3. **Practice Compass** Registers its worker once per page and checks for a new build every hour, whenever the app returns to the foreground and on reconnect; each worker it finds is asked which release (build stamp) it carries.
   - Shows: A calm 'A new version is ready.' banner with a Reload button only when a worker ready to serve this window carries a different release from the one this window runs — never for the first install of the build it already runs, never for a re-installed worker of the same release, never for a worker that cannot say (asked again at the next check), never an automatic reload. It waits while practice holds the window — a running or paused block, a close, a session plan between blocks, a routine and its completion screen — and while a write has not landed; it appears at the next safe break. A route whose code an update removed shows the banner in its place.
   - Changes: Nothing until the musician chooses to reload. A push that changes no file the build reads (co-located tests included) publishes byte-identical files under the same stamp, so no banner appears.

4. **The musician** Taps Reload when it suits them.
   - Shows: This window — only this one — restarts once on the newest build found; Settings shows that build's stamp (the last commit that changed what ships). Other open windows keep their offer until their own tap. A tap whose worker was superseded, or which takes effect only after practice has begun again, reloads nothing; the next tap at a break does.
   - Changes: Nothing in the practice data — an update replaces code, never data.

## Ends with

Both devices run the current version, neither needed reinstalling, and neither needs a network to practise.

## Variations

- **Offline when a check is due** — The check simply does nothing and tries again later — no error, no interruption. _(Works now)_
- **Not now** — Ignoring the banner keeps the current version running for as long as the musician likes; the offer comes back. _(Works now)_
- **A failure in the current release** — A route that fails to load on the release the window already runs (its own bug, or a network refusal) surfaces as that error — never as an update offer or a reload. _(Works now)_

## Rules

- Reinstalling is never the update path.
- An update never interrupts practice — a block, a plan, a routine or its completion, or a save still landing — and the reload is always the musician's choice.
- Every core flow works with no network.

## Involves

- The musician

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, truth.involves, mechanics.routes, mechanics.components, mechanics.entities

**Removes from the current Flow (deliberately — approving drops these):**
- truth.rules: An update never interrupts a running block — the reload is always the musician's choice.

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=49146b8dbcbd5f44 truth.goal=fc46acf9c13019c2 truth.startsWhen=451b7cf6efa1397a truth.needs=4f53cda18c2baa0c truth.steps=ea515c0f70f4bd6e truth.endsWith=56ac18860f42ae71 truth.variations=e568c9c21373edfe truth.rules=bc02157a546a1545 truth.involves=310ec7dc0b099c37 mechanics.touchpoints=0b78dbabd8a8ac0a mechanics.routes=e83df46ca29f5a8f mechanics.components=3a48e8064e9a85ae mechanics.entities=4f53cda18c2baa0c mechanics.tests=4f53cda18c2baa0c -->
