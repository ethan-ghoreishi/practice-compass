---
id: 20261129-shape-a-practice-session-as-you-play-wit-bd19
contractId: 20261129-shape-a-practice-session-as-you-play-wit-bd19
patchId: 6dee59beb269912c353221bdee8b8e48252ca728
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: operator-compatible-release
    summary: Release rollback must restore the exact immediately preceding Mac/NAS
      pair, or refuse before changing the live bundle or its release
      configuration.
    counterexample: At scripts/setar-operator.sh:211-214 and :231-253 the record
      binds a pathname and NAS release folder. Removing or replacing the kept
      Mac launcher while retaining Info.plist, release-dir and release.json
      passes the ownership and NAS checks. A missing launcher is even treated as
      legacy by the negated grep. Linked and self-referential slots also reach
      --switch-app. At :247-253 a genuine config-dependent predecessor changes
      PC_REMOTE_DIR before the swap. A failed swap or interruption leaves B live
      with the shared setting changed to A. The named test 'a release rollback
      restores only the pair the live app replaced' covers a mismatched NAS
      folder and a successful legacy switch. Extend it to prove refusal for a
      changed or missing Mac payload, linked and self-referential paths, and
      equality of both bundle trees and configuration after a failed legacy
      switch. Exercise the supported rollback entry after restoring a pre-record
      app so legacy filename selection cannot be mistaken for the safe route.
createdAt: 2026-11-30T21:33:26.980Z
sealedAt: 2026-11-30T22:08:15.258Z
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
- **Diff patch-id:** `6dee59beb269912c353221bdee8b8e48252ca728`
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
index 5b97e64b3a03f65cfc6235cc8261353f91ccaec2..80d7ef65b2a2f24d44e230e386b2df321f1e1fc1 100644
--- a/docs/nas-topology.md
+++ b/docs/nas-topology.md
@@ -387,11 +387,22 @@ its release folder from that bundle. The replaced app
 is kept whole; every release folder stays. Before EVERY change (apply, retry,
 resume, rollback-change) the launcher asks the configured release for its
 `version` and sends nothing unless it is exactly the recorded one.
-`setar-operator.sh rollback` restores the most recent kept app AND its own
-release folder, after checking that release still answers as recorded. The app
-it replaces is set aside as `(rolled back …)`, and a candidate whose install
-never switched as `(not installed …)`. Neither is a kept app, so a later
-rollback goes further back and never forward. A
+`setar-operator.sh rollback` restores the pair the INSTALLED app replaced, and
+nothing else. Before the swap, `install` writes into the candidate
+(`Contents/Resources/replaced`) the kept path the current app will move to and
+that app's release folder. The one atomic swap that makes the candidate live
+therefore also makes that record true. A swap that never happens leaves the
+live app and its own record as they were. Rollback reads only the live app's
+record. It refuses when there is no record: a first install, or an app installed
+by an earlier launcher (before `8b0c6a1`), including the owner's walkthrough app
+installed at 05:32 on 2026‑11‑30. It also refuses when the kept bundle is gone,
+is not this action, or records another release folder. Only then does it ask that release to answer as
+recorded. The restored app's own record names the pair before it, so a second
+rollback goes further back and never forward. Bundle names (`(kept …)`,
+`(rolled back …)`, `(not installed …)`), their times, the clock and matching
+NAS digests decide nothing, so failed or interrupted relabels cannot mislead
+rollback. Run rollback from the current launcher: an older installed launcher
+still picks the newest kept name. A
 state folder other than the established one is refused for every journal
 command, so an empty one can never read as "nothing filed" beside a pending
 change. A lost reply to a change is reported as unknown; the next launch
@@ -529,3 +540,31 @@ A separate Swift controller test compiled the current `run`, `questions`, `confi
 **Not covered.** The owner-walkthrough app in the real home still runs the launcher installed at 05:32 on 30 November. Reinstalling it from the lane needs the owner's go-ahead. The real GUI dialogs were not driven here; the Swift controller test above covers the receipt logic. Production was not touched.
 
 Portable proof: "a pending recovery note survives every refused release switch before any connection" (`tests/setar-operator.test.ts`) runs the four pending-note gates of the shell, plus a control that reaches the NAS step. It needs macOS's `lockf` and `plutil`, so it runs in the Mac Check and is skipped on ubuntu CI.
+
+#### Named test and native run: a release rollback restores only the pair the live app replaced
+
+**What was wrong.** Rollback chose the newest `(kept …)` name. Best-effort steps wrote those names, before the swap or after it. An interrupted or failed install, or a relabel after a rollback that failed, could put a pair that was never the prior one at that name. Moving the clock back could rank an older pair first. Matching NAS digests prove nothing, because every release built from the same files answers `version` identically. The rule is now in the rollback paragraph above: the live app's own record, committed by the swap.
+
+**Portable proof.** The named test “a release rollback restores only the pair the live app replaced” (`tests/setar-operator.test.ts`) runs in the Mac Check and is skipped on ubuntu CI. Substitute: the launcher copy's `/usr/bin/ssh` runs each remote command locally, against releases holding the real four modules under the real Node. The swap is the real compiled `--switch-app`. It also writes records naming another release, a path, a gone bundle and a foreign bundle; each is refused with nothing changed. Run against the 7902aa0 launcher, the first rollback activated the never-installed candidate.
+
+**Native run, 2026‑11‑30, 20:19–20:20 UTC, by the builder.**
+
+- **Launcher.** This lane's `scripts/setar-operator.sh` (sha256 `5b7dc68f4234`), with real `/usr/bin/ssh` and the Keychain login.
+- **Mac.** A temporary home whose `Library/Keychains` links to the owner's. The first attempt, without that link, waited at the Keychain lookup before any NAS step. It was stopped, and nothing had switched.
+- **NAS.** A new owner-only family, `pc-operator-rehearsal-20261129/family-rollback-20261130` (mode 700, no ACL), with a copy of the synthetic archive, new state and releases folders, and the substitute `publish.sh`. No change was applied, so the substitute was only checked, never run.
+- **Tree.** The sha256 of every file in a bundle.
+
+| step | observed |
+| --- | --- |
+| `install` (A, first, `PC_NEW_STATE=1`) | release `201932-SY9QpoWN`; tree `77affae98f2b`; no `replaced` record (nothing before it) |
+| `install` (B) | release `201937-WEcdEfT2`. B's record names `Setar classes (kept 20261130-201937-12252).app` and A's release. **The real swap left A there unchanged, tree `77affae98f2b`.** |
+| `install` (D) with the live app `chflags uchg` | "The installed app could not be switched…". B stayed live. D's candidate (release `201945-NstImLi1`) was relabelled `(not installed …)`, then moved by hand to `(kept 99991231-235959-1)`, the newest kept name, as an interrupted install leaves it |
+| the three releases' `version`, read on the NAS | identical (`2b6998778de4`): D's never-installed release passes every NAS check |
+| `rollback` | restored A (`{"release":"…201932-SY9QpoWN"}`), live tree `77affae98f2b`. B was relabelled `(rolled back …)`. D was not considered. |
+| `rollback` again | "The installed app records no pair it replaced…; nothing was changed." All three bundles were unchanged. |
+
+**Production**, read-only, the same day: the four runtime files still hash `f3f15f9f3517`, `e00454df18c8`, `a60a573597c1` and `a398054a5d07`, and the operator is not deployed there.
+
+**The owner's real home** was read only. Its live app (installed 05:32) has no `replaced` record, so this launcher's `rollback` there refuses. Neither `(kept 20261130-052709-42826)`, the never-installed bundle, nor any older kept bundle can be reached. Rollback becomes available after the next owner-approved `install`.
+
+**Not repeated:** the clock reversal, an older-launcher predecessor and an undone relabel after a rollback. The named test covers them with the same swap, and the SSH hop does not change which bundle is chosen.
diff --git a/docs/practice-session-model.md b/docs/practice-session-model.md
index 7089f5bd5eede8441b3ec7a639d3caeb29fdc793..84a2fc4f1372f2a3a810b9718e28277b2240ae98 100644
--- a/docs/practice-session-model.md
+++ b/docs/practice-session-model.md
@@ -509,3 +509,27 @@ The Check also exposed a distinction in the class-file family. Choosing a class
 | `sync-retry-is-bounded` | The engine test stopped at one moved outcome. It never waited for Settings to finish. | “sync stops on a failed save, bounds moving copies and honours the next request” injects a real IndexedDB quota failure. Sync makes zero GitHub calls and export recovers the durable copy. After a successful edit, the test counts remote head reads for persistent movement, a settled retry and a new online request during the last comparison. |
 | `rollback-route-after-storage-upgrade` | AC14 restored the backup before upgrading the origin. | “session model inbound doors preserve live practice and fail before replacing data” cold-loads the previous build on the upgraded origin, then restores the pre-upgrade export on that Mac in a fresh profile. It compares all restored records and file bytes and reads back the original upgraded profile. |
 | `operator-compatible-release` | AC8 proved request recovery through a healthy release. The earlier native rehearsal switched releases with no pending receipt. Its procedure was then committed with no recorded run, and no test ran the shell's pending-note gates. | AC8 checks the four-module handshake and reads the same request through a restored release. “a pending recovery note survives every refused release switch before any connection” runs the shell's lock, destination, release-record and rollback gates in the Mac Check (skipped on ubuntu CI). The 30 November native run in `docs/nas-topology.md` records what was observed over SSH. It also found two ways a pair that was never the prior one could end up at the newest kept path `rollback` chooses: a failed install swap, and a rollback's own swap. Both are fixed and the fixes observed. |
+
+### Rework of the `operator-compatible-release` finding sealed on 30 November (19:45)
+
+**Invariant.** A release rollback restores the pair that the live app replaced, or nothing. The live app's own record names that pair. `install` writes the record into the candidate before the one atomic swap, so the swap commits the record with the app. No later step can corrupt it. Bundle names, their times, the clock and NAS digests that match are never evidence.
+
+**What 7902aa0 and its test missed.** That fix kept choosing by the newest `(kept …)` name. It made correctness depend on two best-effort relabels after a swap, so an interruption or a failed relabel undid it. It was proved only by one happy-path native sequence, with no named test.
+
+**Consumers.**
+
+- `install`, fixed: it writes the record before staging.
+- `rollback`, fixed: it reads only the live app's record, and the glob and sort are gone.
+- The `(not installed …)` and `(rolled back …)` relabels are now labels only.
+- Checked clean: the Swift `--switch-app`, which is the swap itself, and Swift line 266, a human instruction. Also the pending-note gate, which still refuses first, and the older-launcher `PC_REMOTE_DIR` branch, which is unchanged.
+
+**Proof.** The named test “a release rollback restores only the pair the live app replaced” runs in the Mac Check and is skipped on ubuntu CI. It drives the real `install` and `rollback` with the real compiled swap in a temporary home. A local stand-in NAS runs each release's real four modules, so every release answers `version` identically. The test covers:
+
+- a clock set back a year;
+- a never-installed candidate under the newest kept name;
+- a relabel undone after a rollback;
+- an older-launcher predecessor;
+- a live app with no record beside kept apps the NAS would accept;
+- a record naming another release, a path, a gone bundle or a foreign bundle, each refused with nothing changed.
+
+Run against the 7902aa0 launcher, it fails at the first rollback, which activates the never-installed candidate. The native run over SSH is in `docs/nas-topology.md`.
diff --git a/scripts/setar-operator.sh b/scripts/setar-operator.sh
index e0ceebd2501f4176c2c09b603323456d67b0c620..580117ef714637556f3cbcc14ffd1615c23aa7fc 100755
--- a/scripts/setar-operator.sh
+++ b/scripts/setar-operator.sh
@@ -5,10 +5,12 @@
 #   setar-operator.sh apply|retry|resume|rollback-change     a change: checked against this release first
 #   setar-operator.sh check      read the configuration and say whether it is complete (no connection)
 #   setar-operator.sh install    install a NAS release and "Setar classes.app" TOGETHER (the ones replaced are kept)
-#   setar-operator.sh rollback   put the most recent kept app AND its NAS release back (the current app is set aside as "rolled back")
+#   setar-operator.sh rollback   put back the app AND NAS release the installed app replaced (the current app is set aside as "rolled back")
 #
 # Nothing is ever deleted: every replaced app is renamed aside with its time,
-# and every NAS release stays in its own folder.
+# and every NAS release stays in its own folder. Those names are labels for
+# people: rollback follows only the installed app's own record of the pair it
+# replaced, written inside it before the one swap that made it live.
 #
 # It runs ONE fixed command on the NAS — setar-operator.mjs in this release's
 # own owner-only folder, with the maintenance writer, scanner and publisher
@@ -207,10 +209,12 @@ PLIST
     [ ! -e "$kept" ] || refuse "The rollback path already exists. Try the install again."
     candidate="$work/Setar classes.app"
     if [ -d "$app" ]; then
+      # What this candidate replaces travels inside it, so the swap that makes it live is the one commit of that history.
+      { printf '%s\n' "${kept##*/}"; cat "$app/Contents/Resources/release-dir" 2>/dev/null || :; } > "$candidate/Contents/Resources/replaced"
       mv "$candidate" "$kept"
       candidate="$kept"
     fi
-    # A candidate that never switched is not a pair to roll back to: move it off the kept name.
+    # A label only: nothing records this candidate as replaced, so no rollback can reach it.
     "$candidate/Contents/MacOS/Setar classes" --switch-app "$candidate" "$app" || {
       [ "$candidate" != "$kept" ] || mv "$kept" "$apps/Setar classes (not installed $stamp-$$).app" || :
       refuse "The installed app could not be switched. Its previous release is still active."
@@ -222,13 +226,19 @@ PLIST
     lock_app
     [ ! -e "$note" ] || refuse "A change is pending. Repair the installed pair with its matching installer and reopen Setar classes before rolling back."
     stamp=$(date +%Y%m%d-%H%M%S)
-    kept=$(ls -d "$apps"/"Setar classes (kept "*").app" 2>/dev/null | sort | tail -n 1)
-    [ -n "$kept" ] || refuse "There is no kept Setar classes app to put back."
-    ours "$kept" || refuse "The kept copy is not this action; nothing was changed."
     if [ -d "$app" ]; then ours "$app" || refuse "Something else is installed as Setar classes.app; it was left as it is."; fi
-    # The kept app names its own NAS release; it must still answer exactly as recorded before anything switches.
+    # Only the installed app's own record names the pair it replaced; a bundle's name, time or NAS answer never does.
+    record="$app/Contents/Resources/replaced"
+    [ -f "$record" ] || refuse "The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed."
+    name=$(sed -n 1p "$record"); was=$(sed -n 2p "$record")
+    case "$name" in ''|*/*) refuse "The installed app's record of the pair it replaced is not readable; nothing was changed." ;; esac
+    kept="$apps/$name"
+    [ -d "$kept" ] || refuse "The pair the installed app replaced is no longer where it was kept; nothing was changed."
+    ours "$kept" || refuse "The kept copy is not this action; nothing was changed."
+    # The kept app names its own NAS release; it must be the one replaced, and still answer exactly as recorded, before anything switches.
     prev=$(cat "$kept/Contents/Resources/release-dir" 2>/dev/null) || prev=''
     [ -n "$prev" ] || refuse "The kept app records no NAS release, so app and NAS cannot be put back together; nothing was changed."
+    [ "$prev" = "$was" ] || refuse "The kept app is not the pair the installed app replaced; nothing was changed."
     rc=0; have=$(nas "$(operator "$prev") version" </dev/null) || rc=$?
     [ "$rc" != 255 ] || refuse "The NAS could not be reached, or it refused this Mac's login. Nothing was changed."
     [ "$rc" = 0 ] && [ "$have" = "$(cat "$kept/Contents/Resources/release.json")" ] || refuse "The kept app's NAS release no longer answers as recorded; nothing was changed."
@@ -241,7 +251,7 @@ PLIST
     fi
     switcher="$app/Contents/MacOS/Setar classes"
     "$switcher" --switch-app "$kept" "$app" || refuse "The installed app could not be switched. Its previous release is still active."
-    # The pair just replaced is newer, not a prior one: off the kept name, so the next rollback goes further back.
+    # A label only: the restored app's own record already names the pair before it, so the next rollback goes further back.
     [ ! -e "$kept" ] || mv "$kept" "$apps/Setar classes (rolled back $stamp-$$).app" || :
     printf '{"restored":"%s","release":"%s"}\n' "$app" "$prev"
     ;;
diff --git a/tests/setar-operator.test.ts b/tests/setar-operator.test.ts
index 3d2909e6744dbb61a57613a95358ef2565e7f4fb..95d2e9cbfba323b790b99bfa9865b34cf1fda57b 100644
--- a/tests/setar-operator.test.ts
+++ b/tests/setar-operator.test.ts
@@ -1,8 +1,8 @@
 import { execFile } from 'node:child_process';
 import { createHash } from 'node:crypto';
-import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
-import { dirname, join } from 'node:path';
+import { dirname, join, relative } from 'node:path';
 import { promisify } from 'node:util';
 import { describe, expect, it } from 'vitest';
 import { applyDecision, outstanding, previewDecision, publisherReady, requestStatus, resumeRequest, retryPublication } from '../scripts/setar-operator.mjs';
@@ -483,4 +483,136 @@ describe('the Mac launcher', () => {
     expect(await sh('install')).toEqual({ refused: true, error: 'Could not create a new release in the owner-only NAS releases folder. The installed app is unchanged.' });
     expect(untouched()).toEqual(bound);
   });
+
+  // The REAL install and rollback, with the REAL compiled --switch-app swap, in a temporary home on this Mac.
+  // The one substitute, said so: the launcher copy's /usr/bin/ssh runs each remote command line here, so the
+  // "NAS" is this Mac running each release's real four modules under the real Node. Every release is built from
+  // the same files and answers `version` identically, so no name, time or digest tells them apart; only the
+  // release folder does. The SSH hop itself is the native run in docs/nas-topology.md.
+  it.runIf(process.platform === 'darwin')('a release rollback restores only the pair the live app replaced', async () => {
+    const base = mkdtempSync(join(tmpdir(), 'setar-release-'));
+    const home = join(base, 'home');
+    const support = join(home, 'Library', 'Application Support', 'PracticeCompass');
+    mkdirSync(support, { recursive: true });
+    const apps = join(home, 'Applications');
+    const live = join(apps, 'Setar classes.app');
+    const [src, bin, nasBin, releases] = ['release', 'bin', 'nas-bin', 'releases'].map((d) => join(base, d));
+    for (const d of [src, bin, nasBin, releases]) mkdirSync(d, { mode: 0o700 });
+    chmodSync(releases, 0o700);
+    for (const f of ['setar-operator.mjs', 'setar-archive-maintenance.mjs', 'scan-setar-classes.mjs', 'publish-setar-index.mjs', 'setar-operator.swift']) {
+      copyFileSync(join(process.cwd(), 'scripts', f), join(src, f));
+    }
+    const exe = (path: string, body: string) => (writeFileSync(path, `#!/bin/sh\n${body}\n`), chmodSync(path, 0o755));
+    writeFileSync(join(src, 'setar-operator.sh'), readFileSync(join(process.cwd(), 'scripts', 'setar-operator.sh'), 'utf8').replaceAll('/usr/bin/ssh', join(bin, 'ssh')));
+    exe(join(bin, 'ssh'), `for a; do last=$a; done\nPATH='${nasBin}':"$PATH" exec /bin/sh -c "$last"`);
+    exe(join(nasBin, 'stat'), 'exec /usr/bin/stat -f %Lp "$3"'); // the NAS's GNU `stat -c %a <path>`
+    const clock = join(base, 'clock');
+    exe(join(bin, 'date'), `exec cat '${clock}'`); // the launcher's only clock, set per step below
+    const { root, state } = scratch();
+    const publisher = join(base, 'publish.sh');
+    writeFileSync(publisher, 'exit 1\n'); // checked as present, never run here
+    const conf = join(support, 'setar-operator.conf');
+    writeFileSync(
+      conf,
+      [
+        'PC_NAS_HOST=nas.invalid',
+        'PC_NAS_ACCOUNT=operator',
+        'PC_KEYCHAIN_ACCOUNT=Operator',
+        `PC_REMOTE_NODE=${process.execPath}`,
+        `PC_REMOTE_DIR=${join(releases, 'none')}`,
+        `PC_REMOTE_RELEASES=${releases}`,
+        `PC_ARCHIVE_ROOT=${root}`,
+        `PC_STATE_DIR=${state}`,
+        `PC_REMOTE_PUBLISH=/bin/sh ${publisher}`,
+        '',
+      ].join('\n'),
+    );
+    const sh = (cmd: string, at: string) => {
+      writeFileSync(clock, `${at}\n`);
+      const env = { ...process.env, HOME: home, PC_OPERATOR_CONF: conf, PC_NEW_STATE: '1', PATH: `${bin}:${process.env.PATH}` };
+      return run('sh', [join(src, 'setar-operator.sh'), cmd], { encoding: 'utf8', env }).then(
+        (r) => JSON.parse(r.stdout.trim().split('\n').pop()!),
+        (e: { stdout: string }) => JSON.parse(e.stdout.trim().split('\n').pop()!),
+      );
+    };
+    const resources = (bundle: string) => join(bundle, 'Contents', 'Resources');
+    const releaseOf = (bundle: string) => readFileSync(join(resources(bundle), 'release-dir'), 'utf8').trim();
+    const tree = (dir: string) =>
+      readdirSync(dir, { recursive: true, withFileTypes: true })
+        .filter((e) => e.isFile())
+        .map((e) => `${relative(dir, join(e.parentPath, e.name))} ${sha(readFileSync(join(e.parentPath, e.name)))}`)
+        .sort();
+    const shelf = () => Object.fromEntries(readdirSync(apps).filter((n) => n.endsWith('.app')).map((n) => [n, tree(join(apps, n))]));
+    const named = (prefix: string) => readdirSync(apps).filter((n) => n.startsWith(prefix));
+    try {
+      // A: the first install, so nothing before it; then given an OLDER launcher (no --switch-app), which reads
+      // its release from the configuration.
+      expect(await sh('install', '20261201-090000')).toMatchObject({ installed: live });
+      const rA = releaseOf(live);
+      writeFileSync(join(resources(live), 'setar-operator.sh'), '#!/bin/sh\n# an older launcher: its release is the configuration\'s PC_REMOTE_DIR\n');
+      const treeA = tree(live);
+      // B replaces A. The real swap leaves A whole, byte for byte, at its kept path.
+      expect(await sh('install', '20261202-090000')).toMatchObject({ installed: live });
+      const rB = releaseOf(live);
+      const [keptA] = named('Setar classes (kept ');
+      expect([keptA.startsWith('Setar classes (kept 20261202-090000-'), tree(join(apps, keptA))]).toEqual([true, treeA]);
+      const treeB = tree(live);
+      // C replaces B with the clock set back a year: B's kept name now sorts BEFORE A's.
+      expect(await sh('install', '20260101-090000')).toMatchObject({ installed: live });
+      const rC = releaseOf(live);
+      const [keptB] = named('Setar classes (kept ').filter((n) => n !== keptA);
+      expect([keptB < keptA, tree(join(apps, keptB))]).toEqual([true, treeB]);
+      // D never switches (the live app made unswappable). Its candidate, valid on the NAS, is then left under
+      // the NEWEST kept name, as an interrupted install or a failed relabel leaves it.
+      await run('chflags', ['uchg', live]);
+      expect(await sh('install', '20261203-090000')).toEqual({ refused: true, error: 'The installed app could not be switched. Its previous release is still active.' });
+      await run('chflags', ['nouchg', live]);
+      expect(releaseOf(live)).toBe(rC);
+      const [neverInstalled] = named('Setar classes (not installed ');
+      const rD = releaseOf(join(apps, neverInstalled));
+      renameSync(join(apps, neverInstalled), join(apps, 'Setar classes (kept 99991231-235959-1).app'));
+      const version = (rel: string) => run(process.execPath, [join(rel, 'setar-operator.mjs'), 'version'], { encoding: 'utf8' }).then((r) => r.stdout);
+      expect(new Set(await Promise.all([rA, rB, rC, rD].map(version))).size).toBe(1);
+
+      // Rollback 1 follows C's record to B: never the newest name (D), never the newest time (A).
+      expect(await sh('rollback', '20261204-090000')).toEqual({ restored: live, release: rB });
+      expect(tree(live)).toEqual(treeB);
+      // C, just replaced, is then put back under a newer kept name still, as a failed relabel or an interrupted
+      // rollback leaves it.
+      const [rolledBack] = named('Setar classes (rolled back ');
+      expect(releaseOf(join(apps, rolledBack))).toBe(rC);
+      renameSync(join(apps, rolledBack), join(apps, 'Setar classes (kept 99991231-235959-2).app'));
+      // Rollback 2 follows B's record further back to A, never forward to C; A's older launcher gets its
+      // release through the configuration.
+      expect(await sh('rollback', '20261205-090000')).toEqual({ restored: live, release: rA });
+      expect(tree(live)).toEqual(treeA);
+      expect(readFileSync(conf, 'utf8')).toContain(`PC_REMOTE_DIR=${rA}\n`);
+      // Rollback 3: A records nothing before it, so nothing moves, beside kept apps for C and D the NAS would accept.
+      const before = [shelf(), readFileSync(conf, 'utf8')];
+      expect(named('Setar classes (kept ').map((n) => releaseOf(join(apps, n))).sort()).toEqual([rC, rD].sort());
+      expect(await sh('rollback', '20261206-090000')).toEqual({
+        refused: true,
+        error: 'The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed.',
+      });
+      expect([shelf(), readFileSync(conf, 'utf8')]).toEqual(before);
+      // A record still has to hold: the kept bundle it names must be there, be this action and record the release
+      // folder written beside its name. Each refusal changes nothing.
+      mkdirSync(join(apps, 'Something else.app', 'Contents'), { recursive: true });
+      const record = join(resources(live), 'replaced');
+      for (const [text, error] of [
+        [`Setar classes (kept 99991231-235959-1).app\n${rA}\n`, 'The kept app is not the pair the installed app replaced; nothing was changed.'],
+        [`../Applications/Setar classes (kept 99991231-235959-1).app\n${rD}\n`, "The installed app's record of the pair it replaced is not readable; nothing was changed."],
+        [`Setar classes (kept 20261130-052709-42826).app\n${rA}\n`, 'The pair the installed app replaced is no longer where it was kept; nothing was changed.'],
+        [`Something else.app\n${rA}\n`, 'The kept copy is not this action; nothing was changed.'],
+      ]) {
+        writeFileSync(record, text);
+        const unchanged = [shelf(), readFileSync(conf, 'utf8')];
+        expect(await sh('rollback', '20261207-090000')).toEqual({ refused: true, error });
+        expect([shelf(), readFileSync(conf, 'utf8')]).toEqual(unchanged);
+      }
+    } finally {
+      await run('chflags', ['-R', 'nouchg', base]).catch(() => undefined);
+      rmSync(base, { recursive: true, force: true });
+    }
+  }, 120_000);
 });
```

**Paths the rework touched:**

- `docs/nas-topology.md`
- `docs/practice-session-model.md`
- `scripts/setar-operator.sh`
- `tests/setar-operator.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
8b0c6a1 operator-compatible-release: rollback follows only the live app's record of the pair it replaced

Invariant: a release rollback restores the pair the live app replaced, or
nothing. install writes that pair (its kept path and release folder) into the
candidate BEFORE the one atomic --switch-app swap, so the swap commits the
record with the app; a swap that never happens leaves the live app's own
record untouched. Bundle names, their times, the clock and matching NAS
digests decide nothing.

What 7902aa0 missed: it still chose the newest "(kept …)" name and made
correctness depend on best-effort relabels after a swap; it had no named
test, only a happy-path native sequence.

Consumers: install (fixed: writes the record), rollback (fixed: glob and
sort removed, refuses with no record, a gone/foreign kept bundle or another
release folder), the (not installed)/(rolled back) relabels (now labels
only). Clean: Swift --switch-app, Swift line 266 (human text), the
pending-note gate, the older-launcher PC_REMOTE_DIR branch.

Proof: named test "a release rollback restores only the pair the live app
replaced" (Mac Check) drives real install/rollback and the real swap over a
local stand-in NAS running the real modules: clock set back, never-installed
candidate under the newest kept name, a relabel undone after a rollback, an
older-launcher predecessor, a recordless live app beside NAS-valid kept apps.
Against the 7902aa0 launcher it fails at the first rollback (activates the
never-installed candidate). Native run over SSH recorded in
docs/nas-topology.md.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

e0e1384 operator-compatible-release: prove each refusal of a rollback record and correct which apps lack one

The named test "a release rollback restores only the pair the live app
replaced" now also writes records naming another release folder, a path, a
gone bundle and a foreign bundle; each is refused with the shelf and the
configuration unchanged. The runbook no longer says every pre-30-November
bundle lacks a record: every app installed before 8b0c6a1 does, including
the owner's 05:32 walkthrough app.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

b362c94 Record passing Check for the operator-compatible-release rollback-record rework

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

**Findings from the previous review:**

```json
[
  {
    "family": "operator-compatible-release",
    "summary": "Release rollback must select the immediately preceding successfully replaced Mac/NAS pair across interrupted switches, failed cleanup, older installed launchers and changes to the system clock. Bundle identity and matching NAS digests do not establish that a bundle was ever active or that it is the prior pair.",
    "counterexample": "scripts/setar-operator.sh:206-216 puts an uninstalled candidate under kept before the swap and ignores a failed move to not installed. Lines 242-246 swap A into the live path and ignore a failed move of B out of kept, then report success. A read-only fault probe made two rollbacks report A then B, and made a failed install of C followed by rollback activate C. Interruption before either cleanup leaves the same states. Lines 224-236 select by filename and still admit the documented never-installed 20261130-052709-42826 bundle after newer entries are consumed, if its NAS checks pass. A clock reversal can also make a valid older entry sort ahead of the immediate predecessor. Exercise these cases through the named release rollback test and record what the actual Mac switch preserves."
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
