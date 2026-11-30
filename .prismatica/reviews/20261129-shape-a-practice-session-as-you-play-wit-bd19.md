---
id: 20261129-shape-a-practice-session-as-you-play-wit-bd19
contractId: 20261129-shape-a-practice-session-as-you-play-wit-bd19
patchId: 73510d405747166faf631b603ab1c08b015b85d1
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: operator-compatible-release
    summary: Release rollback must select the immediately preceding successfully
      replaced Mac/NAS pair across interrupted switches, failed cleanup, older
      installed launchers and changes to the system clock. Bundle identity and
      matching NAS digests do not establish that a bundle was ever active or
      that it is the prior pair.
    counterexample: scripts/setar-operator.sh:206-216 puts an uninstalled candidate
      under kept before the swap and ignores a failed move to not installed.
      Lines 242-246 swap A into the live path and ignore a failed move of B out
      of kept, then report success. A read-only fault probe made two rollbacks
      report A then B, and made a failed install of C followed by rollback
      activate C. Interruption before either cleanup leaves the same states.
      Lines 224-236 select by filename and still admit the documented
      never-installed 20261130-052709-42826 bundle after newer entries are
      consumed, if its NAS checks pass. A clock reversal can also make a valid
      older entry sort ahead of the immediate predecessor. Exercise these cases
      through the named release rollback test and record what the actual Mac
      switch preserves.
createdAt: 2026-11-30T19:25:15.687Z
sealedAt: 2026-11-30T19:45:51.887Z
---

# Review: Shape a practice session as you play, with simpler feedback and class material

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261129-shape-a-practice-session-as-you-play-wit-bd19
- **Issue:** https://github.com/ethan-ghoreishi/practice-compass/issues/64
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Diff patch-id:** `73510d405747166faf631b603ab1c08b015b85d1`
- **Computed by:** prismatica 0.13.0 · build sha256:20755b1b381377fd · installed package, not registry-verified

## The Delta this change was framed from

# A chosen row can receive the released time. The musician can change the order of unstarted work and see session time while practising.

_approved · about "run-a-session-plan" step 2_

## Today

Giving time to one row stops at the allocator ceiling; order and useful totals are primarily preview or runner controls.

## Instead

A chosen row can receive the released time. The musician can change the order of unstarted work and see session time while practising.

## Keep

- Only genuinely practised blocks enter history. Class coverage, clock ownership and budget remain explicit.

## New assumptions

_none_

## Show me

Remove two rows, give both releases to the same row, start it, reorder the tail while paused, reload and finish in that order.



## Re-review after a rejection — scoped to the rework

The last review of this contract asked for changes. This is NOT the whole plan
restated: it is what changed since the previously reviewed head, the findings
that review recorded, and the paths the rework touched — read any file you need
from the lane. The same Check already bound to this head is not to be rerun
wholesale.

**Approved intent:** `.prismatica/intents/20261129-shape-a-practice-session-as-you-play-wit-bd19.md`

**What changed since the previously reviewed head:**

```diff
diff --git a/docs/nas-topology.md b/docs/nas-topology.md
index d5f758274f5bc35183a51a066b8d631bab47d700..5b97e64b3a03f65cfc6235cc8261353f91ccaec2 100644
--- a/docs/nas-topology.md
+++ b/docs/nas-topology.md
@@ -388,7 +388,10 @@ is kept whole; every release folder stays. Before EVERY change (apply, retry,
 resume, rollback-change) the launcher asks the configured release for its
 `version` and sends nothing unless it is exactly the recorded one.
 `setar-operator.sh rollback` restores the most recent kept app AND its own
-release folder, after checking that release still answers as recorded. A
+release folder, after checking that release still answers as recorded. The app
+it replaces is set aside as `(rolled back …)`, and a candidate whose install
+never switched as `(not installed …)`. Neither is a kept app, so a later
+rollback goes further back and never forward. A
 state folder other than the established one is refused for every journal
 command, so an empty one can never read as "nothing filed" beside a pending
 change. A lost reply to a change is reported as unknown; the next launch
@@ -492,16 +495,37 @@ The installed Mac launcher reached the NAS over host-verified SSH and the existi
 
 A fresh synthetic archive under that parent used a substitute publisher which stored the validated digest and deliberately lost its first reply. Apply filed one registration. Status reported publication unconfirmed. A stale journal token and an extra resume parameter were refused. Reopening the request recognised the published digest, and a duplicate request reported the original confirmation. The original walkthrough still offered its class 42 question.
 
-Rollback restored the prior pair with its original confirmed journal. The first reinstall returned an error. Its diagnostic and the binding immediately after that attempt were not captured, so its precise cause and outcome are unknown. A subsequent install succeeded and the installed launcher matched the lane byte for byte. Its confirmed journal and digest matched the pre-rollback reading. The app cold-launched. This session could not inspect its dialog through desktop automation. The earlier visual rehearsal above and the manual owner walkthrough remain the evidence for recognising the on-screen choice.
+Rollback restored the prior pair with its original confirmed journal. The first reinstall returned an error. Its diagnostic was not captured, but its bundles were: `Setar classes (kept 20261130-052709-42826).app` holds that attempt's freshly built candidate (release `20261130-052709-dd86…`), not the previous app, so the NAS steps passed and only the final `--switch-app` swap failed, leaving the live pair unchanged. The 30 November native test below reproduced that failure and fixed what it left behind. A subsequent install succeeded and the installed launcher matched the lane byte for byte. Its confirmed journal and digest matched the pre-rollback reading. The app cold-launched. This session could not inspect its dialog through desktop automation. The earlier visual rehearsal above and the manual owner walkthrough remain the evidence for recognising the on-screen choice.
 
 A separate Swift controller test compiled the current `run`, `questions`, `confirmAndApply` and receipt functions with scripted answers at `ask` and `op`. It used a temporary Mac support folder and real file operations. An occupied receipt survived a second write. An unwritable receipt stopped after preview. An error after Apply kept the receipt. Switching archive stopped before resume, and returning to the original archive resumed the request without reapplying. Registration with zero unnamed demos reached confirmation directly. With two files in a correction, the observed calls after choosing the first were preview, apply and status. Pending publication stopped the second question.
 
 #### Named native test: a pending receipt survives a failed release handshake
 
-Use a temporary Mac home and an owner-only synthetic NAS archive with its own established state, releases and substitute publisher. Keep the original release, the receipt bytes, the request status and the published digest as the comparison values.
+**Run 2026‑11‑30, 18:48–19:10 UTC, by the builder.** The Mac side used a temporary home in which the Keychain login and the host-verified SSH both worked. The NAS side was a new owner-only family, `pc-operator-rehearsal-20261129/family-native-20261130` (mode 700, no ACL). It held a copy of the synthetic archive with its registry reset to the pre-registration bytes (`c425843c…`), new state and releases folders, and the substitute publisher `publish.sh`. That publisher stores the digest it receives, and a `drop` marker makes it lose its reply once. Every row up to the last three ran launcher `f8bc249f2b70`, as installed from the lane's `scripts/` and as committed in `0459b47`. The last two rows ran the final launcher. Each step was driven through the INSTALLED launcher, with the arguments and stdin the app passes. Substitutes: the GUI dialogs. The receipt was written in `notePending`'s exact format and later removed the way `clearPending` removes it. Each row's values were read after the step, with the journal and request book read directly on the NAS. The comparison values are receipt `4698f7d0bc68`, journal `9ba205f7f897`, request book `1ed5b1e1bb6b` and published digest `29315b2483e2`.
 
-1. Install the bundle. Record a request and preview for a synthetic registration. Have the publisher retain the digest and lose its reply. The request must read as filed but unconfirmed.
-2. Change one module in that disposable release. Resume must refuse before making a change. Try rollback with the receipt present, install with the GUI lock held, install with an unavailable Node and install with different module digests. Each refusal must preserve the installed binding, receipt bytes and request status.
-3. Restore the configured Node path and install from the matching source. The switched bundle must name a fresh verified release. Read the identical receipt and journal before resuming. Resume must recognise the original digest and confirm publication. A second resume of those identifiers must report the already-known outcome.
-
-The named AC8 test exercises the module and journal checks portably. This native test exercises the installed shell, macOS file lock and atomic bundle switch over host-verified SSH.
+| step | observed |
+| --- | --- |
+| install, new state | the first attempt was refused, "The NAS copy of this release does not match these files": the four copies were byte-exact, but the NAS closed the read-back connection (`Connection closed by … port 22`, after about 3 minutes), so nothing was switched. The retry installed release `184843-hRmf` |
+| preview + receipt + apply (register the class 41 name), reply lost | `publish-failed` / `filed-unconfirmed`, `contentHash 29315b24…`; the publisher holds that digest; `status` of the request reports the same |
+| one module in `184843-hRmf` changed, then `resume` | "The NAS release is not the one this Mac app was installed with…"; all comparison values and the binding unchanged |
+| `rollback` with the receipt present | "A change is pending. Repair the installed pair…"; unchanged |
+| `install` while a process holds the app's lock with `flock(2)`, as the app does | "Setar classes is open. Close it before switching releases."; unchanged |
+| `install` with `PC_REMOTE_NODE` naming no Node | "The new NAS release did not answer; the app was not changed."; a new release folder kept, everything else unchanged |
+| `install` from a copy whose scanner differs | the first attempt failed on a dropped copy connection ("Copying scan-setar-classes.mjs to the NAS failed…"). The retry refused with "Use the four NAS modules from the installed release to recover this change. The app and recovery note were kept."; unchanged |
+| `install` from the matching source with the live app made unswappable (`chflags uchg`) | "The installed app could not be switched…"; binding unchanged; the candidate is now `Setar classes (not installed …).app` (see below) |
+| `install` from the matching source | switched to a fresh release, `190703-0rOT`; the previous app kept with `hRmf`; receipt, journal and request book identical to the comparison values |
+| `resume` with the receipt's identifiers | `resumed: recognised`, `publication: confirmed` at `29315b24…`; the publisher's stored digest unchanged and its drop marker not re-armed |
+| the same `resume` again | `resumed: already-known`, `state: confirmed` |
+| receipt cleared, `rollback` while `hRmf`'s module is still changed | "The kept app's NAS release no longer answers as recorded; nothing was changed." |
+| that module restored, `rollback` | restored the `hRmf` pair; the `not installed` candidate was not considered |
+| `rollback` again | **went forward** to `0rOT`: the swap had left the pair it replaced at the newest kept path |
+| with the final launcher (`0d76199e7167`): `rollback` | restored `hRmf`; the replaced `0rOT` app is now `Setar classes (rolled back …).app` |
+| `rollback` again | "There is no kept Setar classes app to put back."; nothing changed |
+
+**What it found.** `rollback` takes the newest `kept` path, and two things could put a pair there that was never the prior one. A failed install swap left its never-installed candidate there; that is the 30 November reinstall failure above, still on disk. A rollback's own swap left the pair it had just replaced there, so a second rollback went forward again. That has been true since `7c6a4bc` replaced the earlier `(rolled back …)` rename with the atomic swap. `install` now renames a candidate that never switched to `(not installed …)`, and `rollback` renames the replaced pair to `(rolled back …)`. Both renames were observed above, along with the rollbacks that followed. The NAS also twice closed an SSH connection after a stall of about three minutes, and both times the launcher refused safely, before any switch.
+
+**Recovered earlier attempt.** `family-y45oldps` (16:58–17:17, 30 November) and the Mac home `$TMPDIR/bd19-operator-home-lz6iria1` hold an earlier, unrecorded attempt at this test. It has a changed scanner in its first release, a different-digest release and three matching ones, and its journal is `published`. Its receipt was never cleared, and nothing it observed was recorded, so the run above is the evidence.
+
+**Not covered.** The owner-walkthrough app in the real home still runs the launcher installed at 05:32 on 30 November. Reinstalling it from the lane needs the owner's go-ahead. The real GUI dialogs were not driven here; the Swift controller test above covers the receipt logic. Production was not touched.
+
+Portable proof: "a pending recovery note survives every refused release switch before any connection" (`tests/setar-operator.test.ts`) runs the four pending-note gates of the shell, plus a control that reaches the NAS step. It needs macOS's `lockf` and `plutil`, so it runs in the Mac Check and is skipped on ubuntu CI.
diff --git a/docs/practice-session-model.md b/docs/practice-session-model.md
index 2f55e04a93fb723638fea808ad446db139fff334..7089f5bd5eede8441b3ec7a639d3caeb29fdc793 100644
--- a/docs/practice-session-model.md
+++ b/docs/practice-session-model.md
@@ -508,4 +508,4 @@ The Check also exposed a distinction in the class-file family. Choosing a class
 | --- | --- | --- |
 | `sync-retry-is-bounded` | The engine test stopped at one moved outcome. It never waited for Settings to finish. | “sync stops on a failed save, bounds moving copies and honours the next request” injects a real IndexedDB quota failure. Sync makes zero GitHub calls and export recovers the durable copy. After a successful edit, the test counts remote head reads for persistent movement, a settled retry and a new online request during the last comparison. |
 | `rollback-route-after-storage-upgrade` | AC14 restored the backup before upgrading the origin. | “session model inbound doors preserve live practice and fail before replacing data” cold-loads the previous build on the upgraded origin, then restores the pre-upgrade export on that Mac in a fresh profile. It compares all restored records and file bytes and reads back the original upgraded profile. |
-| `operator-compatible-release` | AC8 proved request recovery through a healthy release. The earlier native rehearsal switched releases with no pending receipt. | AC8 checks the four-module handshake and reads the same request through a restored release. The pending-release rehearsal in `docs/nas-topology.md` exercises the installed shell, the receipt and the pair switch over SSH. |
+| `operator-compatible-release` | AC8 proved request recovery through a healthy release. The earlier native rehearsal switched releases with no pending receipt. Its procedure was then committed with no recorded run, and no test ran the shell's pending-note gates. | AC8 checks the four-module handshake and reads the same request through a restored release. “a pending recovery note survives every refused release switch before any connection” runs the shell's lock, destination, release-record and rollback gates in the Mac Check (skipped on ubuntu CI). The 30 November native run in `docs/nas-topology.md` records what was observed over SSH. It also found two ways a pair that was never the prior one could end up at the newest kept path `rollback` chooses: a failed install swap, and a rollback's own swap. Both are fixed and the fixes observed. |
diff --git a/scripts/setar-operator.sh b/scripts/setar-operator.sh
index b74beddc4f6860b069cb48981ffdbf07629b468f..e0ceebd2501f4176c2c09b603323456d67b0c620 100755
--- a/scripts/setar-operator.sh
+++ b/scripts/setar-operator.sh
@@ -5,7 +5,7 @@
 #   setar-operator.sh apply|retry|resume|rollback-change     a change: checked against this release first
 #   setar-operator.sh check      read the configuration and say whether it is complete (no connection)
 #   setar-operator.sh install    install a NAS release and "Setar classes.app" TOGETHER (the ones replaced are kept)
-#   setar-operator.sh rollback   put the most recent kept app AND its NAS release back (the current ones are kept)
+#   setar-operator.sh rollback   put the most recent kept app AND its NAS release back (the current app is set aside as "rolled back")
 #
 # Nothing is ever deleted: every replaced app is renamed aside with its time,
 # and every NAS release stays in its own folder.
@@ -210,7 +210,11 @@ PLIST
       mv "$candidate" "$kept"
       candidate="$kept"
     fi
-    "$candidate/Contents/MacOS/Setar classes" --switch-app "$candidate" "$app" || refuse "The installed app could not be switched. Its previous release is still active."
+    # A candidate that never switched is not a pair to roll back to: move it off the kept name.
+    "$candidate/Contents/MacOS/Setar classes" --switch-app "$candidate" "$app" || {
+      [ "$candidate" != "$kept" ] || mv "$kept" "$apps/Setar classes (not installed $stamp-$$).app" || :
+      refuse "The installed app could not be switched. Its previous release is still active."
+    }
     printf '{"installed":"%s","release":"%s"}\n' "$app" "$rel"
     ;;
   rollback)
@@ -237,6 +241,8 @@ PLIST
     fi
     switcher="$app/Contents/MacOS/Setar classes"
     "$switcher" --switch-app "$kept" "$app" || refuse "The installed app could not be switched. Its previous release is still active."
+    # The pair just replaced is newer, not a prior one: off the kept name, so the next rollback goes further back.
+    [ ! -e "$kept" ] || mv "$kept" "$apps/Setar classes (rolled back $stamp-$$).app" || :
     printf '{"restored":"%s","release":"%s"}\n' "$app" "$prev"
     ;;
   *) refuse "Use outstanding, preview, status, version, apply, retry, resume, rollback-change, check, install or rollback." ;;
diff --git a/tests/setar-operator.test.ts b/tests/setar-operator.test.ts
index f2c3050bb2d5df2a25b71ecafb9759e01fcdea5f..3d2909e6744dbb61a57613a95358ef2565e7f4fb 100644
--- a/tests/setar-operator.test.ts
+++ b/tests/setar-operator.test.ts
@@ -407,4 +407,80 @@ describe('the Mac launcher', () => {
       expect(await sh(cmd, unpublished)).toEqual({ refused: true, error: 'The operator configuration lacks PC_REMOTE_PUBLISH, so a change could never be published; nothing was sent.' });
     }
   });
+
+  // The pending-note gates use macOS's own lockf and plutil, so ubuntu CI skips
+  // this case; the Check on the owner's Mac runs it. The installed shell over
+  // SSH is the native rehearsal in docs/nas-topology.md.
+  it.runIf(process.platform === 'darwin')('a pending recovery note survives every refused release switch before any connection', async () => {
+    const home = mkdtempSync(join(tmpdir(), 'setar-launcher-home-'));
+    const support = join(home, 'Library', 'Application Support', 'PracticeCompass');
+    mkdirSync(support, { recursive: true });
+    const launcher = join(process.cwd(), 'scripts', 'setar-operator.sh');
+    const conf = join(support, 'setar-operator.conf');
+    // nas.invalid never resolves: a gate that let a case through ends in the NAS step's own refusal instead.
+    writeFileSync(
+      conf,
+      [
+        'PC_NAS_HOST=nas.invalid',
+        'PC_NAS_ACCOUNT=operator',
+        'PC_KEYCHAIN_ACCOUNT=Operator',
+        'PC_REMOTE_NODE=/opt/node/bin/node',
+        'PC_REMOTE_DIR=/home/operator/setar-releases/one',
+        'PC_REMOTE_RELEASES=/home/operator/setar-releases',
+        'PC_ARCHIVE_ROOT=/archive/setar-classes',
+        'PC_STATE_DIR=/home/operator/setar-state',
+        'PC_REMOTE_PUBLISH=sudo -n -u indexer /bin/sh /runtime/run-setar-index.sh',
+        '',
+      ].join('\n'),
+    );
+    const sh = (cmd: string) =>
+      run('sh', [launcher, cmd], { encoding: 'utf8', env: { ...process.env, HOME: home, PC_OPERATOR_CONF: conf } }).then(
+        (r) => JSON.parse(r.stdout.trim().split('\n').pop()!),
+        (e: { stdout: string }) => JSON.parse(e.stdout.trim().split('\n').pop()!),
+      );
+    const { destination } = await sh('destination');
+    const note = join(support, 'setar-operator-pending.json');
+    const writeNote = (target: string) => writeFileSync(note, JSON.stringify({ previewId: 'preview-1', requestId: 'request-1', destination: target }));
+    const apps = join(home, 'Applications');
+    const untouched = () => [readFileSync(note, 'utf8'), readFileSync(conf, 'utf8'), readdirSync(home).includes('Applications') ? readdirSync(apps).sort() : null];
+
+    // THE APP IS OPEN: its flock(2) on the shared lock refuses install AND rollback.
+    writeNote(destination);
+    const before = untouched();
+    const holder = execFile('perl', ['-MFcntl=:flock', '-e', 'open F,">>",shift; flock F,LOCK_EX or die; $|=1; print "held\\n"; sleep 30', join(support, 'setar-operator.lock')]);
+    await new Promise((ready) => holder.stdout!.once('data', ready));
+    try {
+      for (const cmd of ['install', 'rollback']) {
+        expect(await sh(cmd)).toEqual({ refused: true, error: 'Setar classes is open. Close it before switching releases.' });
+      }
+    } finally {
+      holder.kill();
+      await new Promise((done) => holder.once('exit', done));
+    }
+    expect(untouched()).toEqual(before);
+
+    // A NOTE FROM ANOTHER ARCHIVE CONNECTION: only its original connection may recover it.
+    writeNote('a-different-connection');
+    const elsewhere = untouched();
+    expect(await sh('install')).toEqual({ refused: true, error: 'Restore the pending change\'s original archive connection and use its matching installer. The recovery note was kept.' });
+    expect(untouched()).toEqual(elsewhere);
+
+    // THIS CONNECTION, BUT NO INSTALLED RELEASE RECORD to compare the new release with.
+    writeNote(destination);
+    const unbound = untouched();
+    expect(await sh('install')).toEqual({ refused: true, error: 'The installed release record is needed to recover the pending change.' });
+    // Rollback never moves the pair while a change is pending.
+    expect(await sh('rollback')).toEqual({ refused: true, error: 'A change is pending. Repair the installed pair with its matching installer and reopen Setar classes before rolling back.' });
+    expect(untouched()).toEqual(unbound);
+
+    // CONTROL: with its release record present the same note passes every gate and
+    // reaches the NAS, which does not resolve; the app and the note stay as they were.
+    const resources = join(apps, 'Setar classes.app', 'Contents', 'Resources');
+    mkdirSync(resources, { recursive: true });
+    writeFileSync(join(resources, 'release.json'), '{"modules":{}}\n');
+    writeFileSync(join(resources, '..', 'Info.plist'), '<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>local.practice-compass.setar-classes</string></dict></plist>');
+    const bound = untouched();
+    expect(await sh('install')).toEqual({ refused: true, error: 'Could not create a new release in the owner-only NAS releases folder. The installed app is unchanged.' });
+    expect(untouched()).toEqual(bound);
+  });
 });
```

**Paths the rework touched:**

- `docs/nas-topology.md`
- `docs/practice-session-model.md`
- `scripts/setar-operator.sh`
- `tests/setar-operator.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
0459b47 operator-compatible-release: prove the pending-note gates and record the native run

A macOS test now drives the launcher's install and rollback gates with a pending
note: app lock held via flock, another archive connection, no installed release
record, rollback while pending, and a control that reaches the NAS step. The
native run against a disposable NAS family records observed values per step.
It showed that a failed app swap left the never-installed candidate at the
newest kept path, where rollback would pick it. install now moves it to a
"not installed" name, and the run shows rollback restoring the true prior pair.
The 30 November "first reinstall" error is explained from its leftover bundles.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

7902aa0 operator-compatible-release: a rollback never moves forward to the pair it replaced

Since the atomic swap replaced the "(rolled back …)" rename, a rollback left
the pair it had just replaced at the newest kept path, so a second rollback
went forward. That pair is now set aside as "(rolled back …)". The native run
shows a rollback restoring the prior pair, then "There is no kept Setar classes
app to put back". The doc names the launcher each row ran.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

3adab6b Record passing Check for the operator-compatible-release rework

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

**Findings from the previous review:**

```json
[
  {
    "family": "operator-compatible-release",
    "summary": "The pending-request recovery route through `setar-operator.sh install` is now coded, but nothing proves it. No portable test runs any pending-note branch of the shell, and the named native test is a procedure with no recorded run, yet the rework table says it exercises the installed shell over SSH.",
    "counterexample": "tests/setar-operator.test.ts 'the Mac launcher' runs only check/no-release/no-publisher. The new refusals in install (sh:148-153: GUI lock held via lockf, note destination ≠ configured destination, missing installed release.json) and rollback's pending-note refusal (sh:218-219) all happen before any ssh call with $HOME overridable, and none is exercised. The AC8 addition only re-hashes .mjs modules in place. docs/nas-topology.md:499 'Named native test: a pending receipt survives a failed release handshake' lists steps with 'must' but no date, 'measured' or observed result, unlike every other rehearsal section. docs/practice-session-model.md:511 claims it 'exercises the installed shell, the receipt and the pair switch over SSH'. The same installer's earlier 'first reinstall returned an error' remains unexplained (nas-topology.md:495). At heavy tier the one recovery route for an outstanding request therefore rests on an unverified builder claim."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.

## Check against the contract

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

## Flow impact — detected vs reported

**Detected from the diff:**

- **adjust-how-scheduling-works** — touched via src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/scheduling.ts, src/domain/plan.ts, src/domain/types.ts, src/store/useStore.ts
- **back-up-and-restore** — touched via src/store/backup.ts, src/store/idb.ts, src/domain/io.ts, src/pages/Settings.tsx, src/store/useStore.ts
- **browse-my-repertoire** — touched via src/pages/ItemDetail.tsx
- **capture-a-practice-item** — touched via src/components/ItemForm.tsx, src/pages/ItemDetail.tsx, src/store/useStore.ts
- **clear-a-due-review** — touched via src/store/useStore.ts, src/domain/scheduling.ts
- **install-the-app-and-keep-it-current** — touched via src/components/Layout.tsx, src/pages/Settings.tsx
- **log-a-class** — touched via src/pages/Lessons.tsx, src/components/Attachments.tsx, src/components/ArchiveRefresh.tsx, src/domain/recordings.ts, src/domain/sourceReconcile.ts, src/domain/lessonReconcile.ts, src/store/useStore.ts
- **point-this-device-at-the-nas** — touched via src/pages/Settings.tsx, src/pages/Lessons.tsx, src/domain/recordings.ts, src/store/backup.ts
- **practise-todays-recommendation** — touched via src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts, src/domain/scheduling.ts, src/domain/practiceSessionModel.ts
- **prepare-for-the-next-class** — touched via src/pages/Lessons.tsx, src/pages/CloseBlock.tsx, src/pages/ActiveBlock.tsx, src/pages/RoutineRunner.tsx
- **run-a-session-plan** — touched via src/pages/SessionPlan.tsx, src/pages/ActiveBlock.tsx, src/domain/plan.ts, src/store/useStore.ts, src/components/ui.tsx
- **see-practice-patterns** — touched via src/domain/io.ts
- **sync-devices-via-github** — touched via src/store/syncEngine.ts, src/store/githubSync.ts, src/pages/Settings.tsx
- **work-a-pathway-stage** — touched via src/pages/RoutineRunner.tsx, src/domain/routines.ts, src/store/useStore.ts

**Possibly affected (shares a mechanic with a detected flow):**

_none_

**What the agent reported:**

## adjust-how-scheduling-works — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/plan.ts, src/store/useStore.ts matched changed file(s) src/domain/plan.ts, src/pages/CloseBlock.tsx, src/pages/Settings.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## browse-my-repertoire — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/ItemDetail.tsx matched changed file(s) src/pages/ItemDetail.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## clear-a-due-review — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## install-the-app-and-keep-it-current — mechanics-updated

Mapped implementation touched: touchpoint(s) src/components/Layout.tsx, src/pages/Settings.tsx matched changed file(s) src/components/Layout.tsx, src/pages/Settings.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## point-this-device-at-the-nas — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/Settings.tsx, src/pages/Lessons.tsx, src/domain/recordings.ts, src/store/backup.ts matched changed file(s) src/domain/recordings.ts, src/pages/Lessons.tsx, src/pages/Settings.tsx, src/store/backup.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## practise-todays-recommendation — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts, src/domain/practiceSessionModel.ts matched changed file(s) src/domain/practiceSessionModel.ts, src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## prepare-for-the-next-class — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/Lessons.tsx, src/pages/CloseBlock.tsx, src/pages/ActiveBlock.tsx, src/pages/RoutineRunner.tsx matched changed file(s) src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/pages/Lessons.tsx, src/pages/RoutineRunner.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## work-a-pathway-stage — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/RoutineRunner.tsx, src/domain/routines.ts, src/store/useStore.ts matched changed file(s) src/domain/routines.ts, src/pages/RoutineRunner.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## see-practice-patterns — unchanged

Insights read blocks and items exactly as before; this change adds no field to PracticeItem's history and changes no count, total or insight (practiceTotals, generateInsights untouched).

## capture-a-practice-item — truth-proposed

Mapped implementation touched, and the one stale step (the form's ending) is proposed in this lane: recurring preferences behind one optional entry; title-only creation and every default unchanged (ac-5).

## back-up-and-restore — truth-proposed

Mapped implementation touched, and two truth changes are proposed in this lane: step 4 (files and data install in ONE transaction after the last check, memory only after commit; bytes contradicting their record's size are refused) and a new 'Incomplete copy' variation (an export or pre-sync archive lacking a file says so and is never offered as restorable) — ac-12.

## run-a-session-plan — truth-proposed

Explicit grants, live reorder, durable credit and elapsed time change what the runner shows.

Steps: 2, 3, 5, 6

## log-a-class — truth-proposed

Class-level decisions and a chosen class file have visible scope and provenance.

Steps: 3, 7

## sync-devices-via-github — truth-proposed

Restore depends on a complete archive and a conflict choice belongs to the copies shown.

Steps: 4, 5


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### adjust-how-scheduling-works — Works now

Touchpoints: src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/scheduling.ts, src/domain/plan.ts, src/domain/types.ts, src/store/useStore.ts

Evidence: 4 steps: 4 manually verified

### back-up-and-restore — Works now (update proposed)

Proposed step changes:
  The musician Taps 'Export backup'.
    Shows: A single downloaded file named for this device and today's date, and 'Backup exported (data + files)'.
    Changes: One JSON file holding the whole database plus every attachment, stamped with the device name and the latest change; the export time is remembered locally.
  The musician Saves it wherever they keep backups — NAS, iCloud, anywhere.
    Shows: Settings shows the last export from this device and the latest change made here.
  The musician Taps 'Import backup' on any device and picks a file.
    Shows: A confirmation naming the device the backup came from — and an explicit warning if the backup is older than what is on this device.
− Practice Compass Decodes every attachment before touching anything.
−   Shows: A corrupt file aborts the whole import with a clear message and nothing changed.
−   Changes: Only once everything decodes do the files get replaced in one transaction, and only then the data — attachment records can never end up pointing at missing files.
+ Practice Compass Decodes every attachment before touching anything.
+   Shows: A corrupt file, or one whose bytes contradict its record's size, aborts the whole import with a clear message and nothing changed.
+   Changes: Only once everything decodes, and practice and edits are checked again, are the files AND the data installed together in one transaction — the app changes only after it commits, so attachment records can never end up pointing at missing or different files, and a refused or interrupted install changes nothing.
  Practice Compass Leaves existing files alone when the file has no attachments section at all.
    Changes: A state-only export is never mistaken for 'zero attachments' and never wipes the device's files.

Touchpoints: src/store/backup.ts, src/store/idb.ts, src/domain/io.ts, src/pages/Settings.tsx, src/store/useStore.ts

Evidence: 5 steps: 5 manually verified

### browse-my-repertoire — Works now

Touchpoints: src/pages/Repertoire.tsx, src/pages/ItemDetail.tsx, src/pages/Materials.tsx, src/domain/repertoire.ts, src/domain/persian.ts, src/domain/farsi.ts

Evidence: 5 steps: 5 code inferred

### capture-a-practice-item — Works now (update proposed)

Proposed step changes:
  The musician Types a title into the quick-add box and presses Add.
    Shows: 'Added ✓' with an 'add details' link.
    Changes: A practice item exists, with the instrument taken from context (stage's pathway, lesson, or the current session instrument) and sensible defaults for everything else. From a lesson it is linked to that lesson at the same time.
− The musician Or chooses 'Add practice item' for the full one-step form.
−   Shows: A kind-first form: what you are adding (gusheh / composed piece / piece / étude / passage / technique / theory or listening study), then only that kind's identity fields, then 'Connect it (optional)', then the first practice setup.
+ The musician Or chooses 'Add practice item' for the full one-step form.
+   Shows: A kind-first form: what you are adding (gusheh / composed piece / piece / étude / passage / technique / theory or listening study), then only that kind's identity fields, then 'Connect it (optional)', then one optional 'Practice preferences' entry (status, focus, priority, effort, reminders) showing the defaults it will use.
  The musician Fills in identity, and optionally connects a study source (creatable inline), a pathway stage, a lesson and a parent work — all at creation.
    Shows: Persian instruments are asked for dastgāh, gusheh, form and composer. While typing in dastgāh, form or composer, up to eight matching terms appear below the box as buttons — found from Farsi, Latin, an alias or a transliteration — beside an ‘All’ list and a clear control; a tap, click or Enter stores the shared term and returns focus to the box. A partial match is never accepted on its own, and free text always wins.
  The musician Saves.
    Shows: The item's own page, with a 'Connected to' summary near the top.
    Changes: One item, linked to whatever it belongs to — links never duplicate the item.

Touchpoints: src/components/QuickAdd.tsx, src/components/ItemForm.tsx, src/components/itemKinds.ts, src/pages/NewItem.tsx, src/pages/ItemDetail.tsx, src/store/useStore.ts, src/domain/factories.ts

Evidence: 4 steps: 4 manually verified

### clear-a-due-review — Works now

Touchpoints: src/pages/Today.tsx, src/store/useStore.ts, src/domain/scheduling.ts, src/domain/selectors.ts

Evidence: 4 steps: 4 manually verified

### install-the-app-and-keep-it-current — Works now

Touchpoints: src/components/Layout.tsx, src/pages/Settings.tsx, vite.config.ts

Evidence: 4 steps: 4 manually verified

### log-a-class — Works now (update proposed)

Proposed step changes:
  The musician Accepts the pre-filled class number and picks the date.
    Shows: The class appears as 'Class N · date', newest first, with 'upcoming' while it is still ahead.
    Changes: A Lesson is stored for that instrument; the number is optional and editable.
  The musician Rewatches the class and types the notes, in Farsi or English.
    Shows: A direction-aware notes field; the list shows 'notes ✓' once there is text, and 'Saved.' only once the device has stored them.
    Changes: Notes save themselves after a short pause and whenever the musician leaves the class — never merely because the field loses focus; Done is optional. Words still unsaved when the page reloads are written to that class afterwards, and a class whose notes changed meanwhile keeps both texts.
− The musician Adds a link to the class recording and to any scores — a NAS path or a full https link.
−   Shows: The links listed video-first, then PDFs and documents, each with its kind icon and 'Stored on NAS'.
−   Changes: Only a reference (title, path, kind, notes) is stored — never the file itself.
+ The musician Adds a link to the class recording and to any scores — a NAS path or a full https link.
+   Shows: The links listed video-first, then PDFs and documents, each with its kind icon and 'Stored on NAS'. An item can also use one chosen class file. It keeps its class identity through Combine and a published archive rename.
+   Changes: Only a reference (title, path, kind, notes) is stored — never the file itself.
  The musician Taps 'Open' on a link.
    Shows: The file opens in a new tab, resolved against the NAS base URL from Settings.
    Changes: Nothing is stored or downloaded into the app; removing a link never touches the NAS file.
    Only if: A NAS base URL is set in Settings and the NAS is reachable from this device
  The musician Links or quick-adds the practice items that came out of the class, and commits the ones to be ready for a class with 'Prepare for Class N · date'.
    Shows: Each linked item with its status; a piece the class’s Setar archive lists appears too, labelled '· in this class’s archive'; the item’s own page names the same classes.
    Changes: The lesson keeps a link to the item (never ownership — unlinking keeps the item); unlinking an archive-listed piece records only that one decision; a preparation names that one class, whose date is the deadline that raises the item’s priority as it nears.
  The musician Optionally attaches small hand-outs (a PDF, a photo, a short audio).
    Shows: Files over 10 MB and any video are warned about; over 40 MB is refused with a clear message.
    Changes: Small blobs are stored on the device and travel with backups and sync.
− The musician After the class, puts its recording and material in the ordinary session-N-DD-MM-YYYY folder on the NAS; the scheduled job publishes the index; Refresh Setar archive asks whether that session is the class planned in Compass.
−   Shows: 'Is this the class you planned in Compass?' with Link / Create separately / Skip, and anything the archive could not read grouped by the one action it needs (register, roster, rename, file type).
−   Changes: Link binds the session to the SAME lesson: its id, commitments, questions and notes stay; the archive’s files are composed onto it; it stays upcoming until its date. Repeating Refresh changes nothing.
−   Only if: The NAS job has published the session
+ The musician After the class, puts its recording and material in the ordinary session-N-DD-MM-YYYY folder on the NAS; the scheduled job publishes the index; Refresh Setar archive asks whether that session is the class planned in Compass.
+   Shows: 'Is this the class you planned in Compass?' offers Link, Create separately or Skip. Each class lists its outstanding decisions. Technical details shows the file-level evidence.
+   Changes: Link binds the session to the SAME lesson: its id, commitments, questions and notes stay; the archive’s files are composed onto it; it stays upcoming until its date. Repeating Refresh changes nothing.
+   Only if: The NAS job has published the session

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

### run-a-session-plan — Works now (update proposed)

Proposed step changes:
  Practice Compass Builds a plan from the same priority numbers the recommendation uses, laid out as warm-up, class work, review, focus and cool-down segments; a whole work (gusheh, piece, anything with dastgāh/form/composer) gets at least the 10-minute standard block beside other work, drills at least 2, and a segment is seated only while every seated segment can still reach its floor. Before anything optional it seats every item prepared for the nearest upcoming class — practised earlier today included — at its floor; when they cannot all fit it seats the subset that does by ranking, holds class work only, and names the rest.
    Shows: The plan preview: each segment with its minutes, bucket, item and a one-sentence reason. The total equals the chosen budget unless every segment that may take minutes is at its 25-minute ceiling; the warm-up and cool-down never exceed their shares or take leftover minutes. A class-coverage card says how much of the next class's work is in, names anything left out and why (does not fit, or removed or swapped by the musician), offers the length that holds it all ('Use N min', never past 120), and lists resting class work as resting.
− The musician Reorders (Move earlier / Move later, by keyboard or touch), swaps, removes or regenerates segments until the shape looks right.
−   Shows: A move carries the whole segment — item, minutes, role, reason — and nothing else changes. A removal leaves every other segment's minutes as they were and shows the freed minutes as unused, offering 'Spread over the rest' or 'Give to one…' — each entry only up to its own ceiling, a cancelled choice changing nothing, leaving them needing no tap; Regenerate or a new length reallocates. A swap keeps the slot's minutes and offers only material whose floor fits it — the next class's work too, even in a one-row plan.
−   Changes: Only a local copy of the plan — nothing is saved yet.
− The musician Taps 'Start plan' — or, when class work is left out, 'Start without N class items', a choice bound to exactly that coverage.
−   Shows: The runner: the whole list in the musician's order, the current segment highlighted, with time left, unused and recorded shown separately. Start refuses visibly when the day, the data or the class coverage moved since the preview, and never starts a class item below its useful minutes.
−   Changes: The running plan is held in app state (never in the database, never synced), and the chosen length is remembered for this instrument.
+ The musician Reorders (Move earlier / Move later, by keyboard or touch), swaps, removes or regenerates segments until the shape looks right.
+   Shows: A move carries the whole segment — item, minutes, role, reason — and nothing else changes. A removal leaves every other segment's minutes as they were and shows the freed minutes as unused, offering 'Spread over the rest' or 'Give to one…'. Spread respects the automatic ceilings. Give to one adds the chosen minutes to that row, including a warm-up or cool-down, a cancelled choice changing nothing, leaving them needing no tap; Regenerate or a new length reallocates. A swap keeps the slot's minutes and offers only material whose floor fits it — the next class's work too, even in a one-row plan.
+   Changes: Only a local copy of the plan — nothing is saved yet.
+ The musician Taps 'Start plan' — or, when class work is left out, 'Start without N class items', a choice bound to exactly that coverage.
+   Shows: The runner: the whole list in the musician's order, the current segment highlighted, with time left, unused and recorded shown separately. Start refuses visibly when the day, the data or the class coverage moved since the preview, and never starts a class item below its useful minutes. Upcoming rows can move while practising. The open row keeps its identity and its clock.
+   Changes: The running plan is held in app state (never in the database, never synced), and the chosen length is remembered for this instrument.
  The musician Taps 'Start' on the current segment.
    Shows: The ordinary active-block screen, with the segment's minutes as the target — identical behaviour to an unplanned block, including the screen staying awake while it runs and is visible, and a durable 'Target reached' state with a growing overtime figure if the segment runs past its minutes without the musician tapping Finish.
    Changes: A real practice block opens for that segment's item.
− The musician Finishes and saves the block as usual.
−   Shows: Back on the plan, that segment reads 'done' with the minutes actually recorded, and the pointer moves to the next one; overtime is recorded as practised and charged to no other segment.
−   Changes: The block, item stats and review schedule update exactly as in an unplanned block.
− The musician Skips any segment not yet started, skips the running one with 'Skip this one — save nothing', or ends the plan at any time; Finish (then Save, with or without a result) is how a shortened segment keeps what was practised.
−   Shows: 'Session complete' once the last segment is passed — saying so plainly when nothing was practised.
−   Changes: A skipped segment logs nothing at all, even after time passed in it, and lengthens nothing else; ending the plan discards it and leaves every logged block untouched.
+ The musician Finishes and saves the block as usual.
+   Shows: Back on the plan, that segment reads 'done' with the minutes actually recorded, and the pointer moves to the next one; overtime is recorded as practised and charged to no other segment. A failed save keeps the close inputs and offers a retry before the plan shows credit.
+   Changes: The block, item stats and review schedule update exactly as in an unplanned block.
+ The musician Skips any segment not yet started, skips the running one with 'Skip this one — save nothing', or ends the plan at any time; Finish (then Save, with or without a result) is how a shortened segment keeps what was practised.
+   Shows: Session complete separates measured session time from recorded blocks and identifies incomplete timing evidence.
+   Changes: A skipped segment logs nothing at all, even after time passed in it, and lengthens nothing else; ending the plan discards it and leaves every logged block untouched.

Touchpoints: src/pages/SessionPlan.tsx, src/pages/Today.tsx, src/pages/ActiveBlock.tsx, src/domain/plan.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/store/useStore.ts, src/domain/lessonAgenda.ts, src/components/ui.tsx, src/components/metronome.ts

Evidence: 6 steps: 6 manually verified

### see-practice-patterns — Works now

Touchpoints: src/pages/Insights.tsx, src/pages/Today.tsx, src/domain/insights.ts, src/domain/io.ts

Evidence: 3 steps: 3 manually verified

### sync-devices-via-github — Works now (update proposed)

Proposed step changes:
  The musician Enters owner/name and a token scoped to that one repo with Contents read/write.
    Shows: The connection state, with the token kept in this browser only — never in backups or synced data.
    Changes: The configuration is written to this device's local storage.
  Practice Compass Builds a whole snapshot of the device's data and files, hashes it, and compares it three ways against the repo and the last synced hash.
    Shows: Plain status: in sync, pushed, pulled, or a conflict — with the device name, last sync time and short content hash.
  Practice Compass Publishes the snapshot atomically when this device is ahead — blobs, then tree, then commit, then a fast-forward-only reference update.
    Shows: A brand-new empty repo is bootstrapped first; a failed bootstrap says so and leaves no partial snapshot.
    Changes: One commit holds the manifest, the state and the attachments; a race is reported as a conflict rather than overwriting anyone.
    Only if: The device is online and the token is valid for that repo
− Practice Compass Archives the current copy on this device before applying an incoming snapshot.
−   Changes: Local data is replaced only after everything has been fetched and validated.
− The musician Chooses a side when both copies changed.
−   Shows: A two-button choice; which side is newer is shown only as a hint, never applied automatically.
−   Changes: Keeping this device pushes with the GitHub copy as the parent commit, so it stays in history; taking the GitHub copy archives this device's copy both in the app and on an archive branch first.
+ Practice Compass Archives the current copy on this device before applying an incoming snapshot.
+   Shows: Settings offers Restore it when the archived records and files can be restored together. An incomplete copy identifies its problem.
+   Changes: Local data is replaced only after everything has been fetched and validated.
+ The musician Chooses a side when both copies changed.
+   Shows: A two-button choice; which side is newer is shown only as a hint, never applied automatically. A choice applies to the copies shown. If either copy or their agreed base moves, compare again.
+   Changes: Keeping this device pushes with the GitHub copy as the parent commit, so it stays in history; taking the GitHub copy archives this device's copy both in the app and on an archive branch first.
  Practice Compass Syncs again on its own when the app opens, 30 quiet seconds after changes, and when the device comes back online.
    Shows: Unconfigured or offline, every trigger is simply a no-op.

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
cat > '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261129-shape-a-practice-session-as-you-play-wit-bd19/findings.json'
```

**2. Paste this data, then press Ctrl-D** — one fenced `json` code block containing ONE valid, compact JSON array, with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Strict JSON only: no literal newline inside a quoted string — escape multi-line finding text — and keep the array on one logical line so no viewer's word-wrap can be mistaken for a real line break.

**3. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
prismatica seal '20261129-shape-a-practice-session-as-you-play-wit-bd19' --request-changes --findings '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261129-shape-a-practice-session-as-you-play-wit-bd19/findings.json'
```

You remain `--sandbox read-only` throughout: no `--add-dir`, no workspace-write, no heredoc, no shell interpolation, and no other findings transport. The findings file is `/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261129-shape-a-practice-session-as-you-play-wit-bd19/findings.json`. Never put any of your findings inside either command: they are data the owner pastes, not shell text.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
