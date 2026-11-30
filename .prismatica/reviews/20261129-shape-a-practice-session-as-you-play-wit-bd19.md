---
id: 20261129-shape-a-practice-session-as-you-play-wit-bd19
contractId: 20261129-shape-a-practice-session-as-you-play-wit-bd19
patchId: 6c53fcb66a58e0bcb69da5dc3649016a4c638cd5
reviewer: claude
state: sealed
verdict: approve
createdAt: 2026-11-30T22:36:05.826Z
sealedAt: 2026-11-30T22:49:26.884Z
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
- **Diff patch-id:** `6c53fcb66a58e0bcb69da5dc3649016a4c638cd5`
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
diff --git a/DECISIONS.md b/DECISIONS.md
index 591dbc9c1c2b353d398e0d4f9e30ad36f1e47c95..7d1ebc0e76e7aad7d8a5dd92d2c12038b27da231 100644
--- a/DECISIONS.md
+++ b/DECISIONS.md
@@ -127,8 +127,9 @@ Lane `20261129-shape-a-practice-session-as-you-play-wit-bd19` (issue #64).
   writer's journal (filed / unconfirmed → retry only / confirmed at digest).
 - **Rolling back the web app requires a separate browser profile** and a full
   pre-upgrade backup. The previous build refuses an upgraded origin. Follow
-  the v18 route in `docs/product-spec.md`. The Mac operator keeps each replaced
-  app and its NAS release for `setar-operator.sh rollback`.
+  the v18 route in `docs/product-spec.md`. The current Mac operator package
+  restores a predecessor only when its recorded app fingerprint and NAS release
+  still match. Rollback leaves the shared configuration unchanged.
 
 ## Setar maintenance stops and asks rather than recover on a guess (2026-10-31)
 
diff --git a/docs/nas-topology.md b/docs/nas-topology.md
index 80d7ef65b2a2f24d44e230e386b2df321f1e1fc1..68a122b137a90af9de83c28cd8c907ebd089f808 100644
--- a/docs/nas-topology.md
+++ b/docs/nas-topology.md
@@ -387,23 +387,28 @@ its release folder from that bundle. The replaced app
 is kept whole; every release folder stays. Before EVERY change (apply, retry,
 resume, rollback-change) the launcher asks the configured release for its
 `version` and sends nothing unless it is exactly the recorded one.
-`setar-operator.sh rollback` restores the pair the INSTALLED app replaced, and
-nothing else. Before the swap, `install` writes into the candidate
-(`Contents/Resources/replaced`) the kept path the current app will move to and
-that app's release folder. The one atomic swap that makes the candidate live
-therefore also makes that record true. A swap that never happens leaves the
-live app and its own record as they were. Rollback reads only the live app's
-record. It refuses when there is no record: a first install, or an app installed
-by an earlier launcher (before `8b0c6a1`), including the owner's walkthrough app
-installed at 05:32 on 2026‑11‑30. It also refuses when the kept bundle is gone,
-is not this action, or records another release folder. Only then does it ask that release to answer as
-recorded. The restored app's own record names the pair before it, so a second
-rollback goes further back and never forward. Bundle names (`(kept …)`,
-`(rolled back …)`, `(not installed …)`), their times, the clock and matching
-NAS digests decide nothing, so failed or interrupted relabels cannot mislead
-rollback. Run rollback from the current launcher: an older installed launcher
-still picks the newest kept name. A
-state folder other than the established one is refused for every journal
+Run `sh scripts/setar-operator.sh rollback` from the current reviewed package,
+including after restoring an older app. `install` puts the predecessor record in
+the candidate bundle at `Contents/Resources/replaced`. It records the kept name,
+the pinned NAS release folder and a SHA-256 fingerprint of the Mac bundle's
+relative paths, modes and file contents. The same atomic swap makes the candidate
+and its record live.
+
+Rollback follows that record and requires both the recorded Mac payload and the
+recorded NAS module digests. It also checks that the NAS release can use the
+archive and publisher. A missing fingerprint, a linked or changed bundle, or an
+unavailable release causes refusal. This includes two-line predecessor records
+from previous installers. A first install and an app installed before `8b0c6a1`
+have no predecessor record. The supported command refuses in either case, even
+with other `(kept …)` bundles available. A restored app can support a further
+rollback when its own record is complete.
+
+The private configuration stays byte-for-byte as it was through either outcome.
+A predecessor that reads the shared `PC_REMOTE_DIR` is eligible only when that
+setting already names its recorded release. The version of the command shipped
+inside older apps may still select by filename. Keep using the current package.
+
+A state folder other than the established one is refused for every journal
 command, so an empty one can never read as "nothing filed" beside a pending
 change. A lost reply to a change is reported as unknown; the next launch
 inspects that request first (`resume`) and does only what is left.
@@ -568,3 +573,28 @@ Portable proof: "a pending recovery note survives every refused release switch b
 **The owner's real home** was read only. Its live app (installed 05:32) has no `replaced` record, so this launcher's `rollback` there refuses. Neither `(kept 20261130-052709-42826)`, the never-installed bundle, nor any older kept bundle can be reached. Rollback becomes available after the next owner-approved `install`.
 
 **Not repeated:** the clock reversal, an older-launcher predecessor and an undone relabel after a rollback. The named test covers them with the same swap, and the SSH hop does not change which bundle is chosen.
+
+#### Native rollback verification after binding the Mac payload
+
+On 30 November 2026, 22:24–22:27 UTC, the builder ran launcher
+`614cea8f12d3` from this lane in a temporary Mac home. Its unmodified
+SSH command used strict host-key checking and the existing Keychain login.
+The existing authenticated socket was used to stage and independently check
+`pc-operator-rehearsal-20261129/rollback-payload-6BOE2E5y`. The stage,
+state and release directories were owned by the operator, mode 700, with
+Linux permissions and no Synology ACL. The archive was a synthetic copy.
+The substitute publisher was checked by preflight and was never invoked.
+
+| Step | Observed |
+| --- | --- |
+| Install pre-record A from `7902aa0`, then install B from this rework | A was `20261130-222408-dgfXFw6k`, B was `20261130-222547-ld5mPg4U`. Their NAS `version` responses matched (`2b6998778de4`). B's installed launcher reached its release over SSH. A's kept tree matched its original paths, modes and bytes. |
+| Change A's kept launcher, leaving its identifier and release files intact | A brief connection failure refused without a switch. On resuming with the same pair, rollback refused the changed Mac payload. Both trees and the config matched the pre-attempt snapshot (`f3c7472fb94c`). |
+| Restore A's launcher bytes, then make live B immutable with `chflags uchg` | The real rename failed. Both trees and config matched the pre-attempt snapshot (`dacd5ffa7430`). |
+| Clear the flag and roll back | A was restored. The independently measured live tree matched A before the upgrade (`fded85848716`), and A's installed launcher reached its recorded NAS release over SSH. The shared config hash stayed `5ee51d778e60` for the entire run. |
+| Put B at a newer `(kept …)` path and invoke rollback from the current package again | The supported entry refused because restored A had no predecessor record. The full shelf matched before and after (`a3a8438510d6`). |
+
+This run exercised the genuine pre-record launcher with an embedded NAS binding.
+The named Mac test covers the config-dependent predecessor and linked paths.
+The earlier production read-only hand-off and pending-publication rehearsals
+remain the evidence for those boundaries. All writes in this run were confined
+to the disposable Mac home and NAS stage.
diff --git a/docs/practice-session-model.md b/docs/practice-session-model.md
index 84a2fc4f1372f2a3a810b9718e28277b2240ae98..1ce35d1e40dcc1033469a324cc8a7c95e00eec63 100644
--- a/docs/practice-session-model.md
+++ b/docs/practice-session-model.md
@@ -533,3 +533,40 @@ The Check also exposed a distinction in the class-file family. Choosing a class
 - a record naming another release, a path, a gone bundle or a foreign bundle, each refused with nothing changed.
 
 Run against the 7902aa0 launcher, it fails at the first rollback, which activates the never-installed candidate. The native run over SSH is in `docs/nas-topology.md`.
+
+### Rework of `operator-compatible-release` sealed on 30 November (22:08)
+
+Rollback must restore the immediately preceding Mac bundle and its NAS release,
+or leave the live bundle, kept bundle and shared configuration untouched.
+
+`8b0c6a1` bound the correct kept slot and NAS directory. The named test extended
+in `e0e1384` covered a mismatched directory and a successful config-dependent
+rollback. It left the kept Mac payload intact and exercised the config rewrite
+only when the rename succeeded. The extended test failed against that launcher
+when a changed kept launcher was successfully installed with the original NAS
+folder and module digests still in place.
+
+- `install` records the eligible predecessor's Mac fingerprint in the same
+  record that the atomic swap already carried. `rollback` verifies it after the
+  NAS checks and refuses linked and self-referential slots. Old two-line
+  records cannot prove the Mac payload, so rollback refuses them.
+- The config-dependent branch can use an already matching shared setting.
+  Both paths through rollback leave the config file untouched. The named test
+  observes a mismatch refusal, then a real immutable-bundle swap failure with
+  the correct setting. It compares the live and kept trees and config bytes
+  after each attempt and verifies the legacy launcher reads its release after
+  the successful swap.
+- The NAS handshake is a separate check. The named test changes a module in
+  the exact recorded release folder while leaving the Mac bundle intact, and
+  observes a refusal with both Mac trees and config unchanged.
+- The compiled `--switch-app` still owns the single atomic rename. Pending
+  note gates, shelf relabels and the distinct archive `rollback-change`
+  operation keep their existing evidence. The current package's `rollback`
+  is the supported entry after restoring a pre-record app. The new native
+  evidence in `docs/nas-topology.md` runs it beside a NAS-valid decoy.
+
+The Mac Check runs “a release rollback restores only the pair the live app
+replaced” in `tests/setar-operator.test.ts`. Its local transport substitute
+runs the real four NAS modules. AC8's named archive-decision test still covers
+the maintenance writer and publication recovery. The native run covers the
+actual Mac bundle and host-verified SSH connection.
diff --git a/scripts/setar-operator.sh b/scripts/setar-operator.sh
index 580117ef714637556f3cbcc14ffd1615c23aa7fc..b4612de8cc0cbf23a7d842b22fd388b800472845 100755
--- a/scripts/setar-operator.sh
+++ b/scripts/setar-operator.sh
@@ -33,7 +33,7 @@
 # Private configuration (owner-controlled, never committed), one KEY=value per line:
 #   ~/Library/Application Support/PracticeCompass/setar-operator.conf
 #   PC_NAS_HOST  PC_NAS_ACCOUNT  PC_KEYCHAIN_ACCOUNT  PC_REMOTE_NODE  PC_REMOTE_DIR  PC_ARCHIVE_ROOT  PC_STATE_DIR
-#   PC_REMOTE_RELEASES (the owner-only NAS folder that holds one folder per release; install sets PC_REMOTE_DIR inside it)
+#   PC_REMOTE_RELEASES (the owner-only NAS folder that holds one folder per release; each app pins its own folder)
 #   PC_REMOTE_PUBLISH (the publish command, e.g. the one-command sudo rule — required by install and every change:
 #     a release folder holds only the four modules, never a runner of its own)
 set -eu
@@ -59,6 +59,7 @@ load_conf() {
   for k in $KEYS; do
     eval "[ -n \"\${$k:-}\" ]" || refuse "The operator configuration lacks $k."
   done
+  configured_release=$PC_REMOTE_DIR
   if [ -f "$(dirname "$SELF")/release-dir" ]; then
     PC_REMOTE_DIR=$(cat "$(dirname "$SELF")/release-dir") || refuse "The installed release could not be read."
   fi
@@ -86,15 +87,29 @@ nas() {
 # The operator command for release folder $1.
 operator() { printf '%s %s --root %s --state %s' "$(q "$PC_REMOTE_NODE")" "$(q "$1/setar-operator.mjs")" "$(q "$PC_ARCHIVE_ROOT")" "$(q "$PC_STATE_DIR")"; }
 
-# Rewrite ONE key of the private configuration in place; every other line is kept.
-set_conf() {
-  tmp="$CONF.tmp.$$"
-  { grep -v "^$1=" "$CONF" || true; printf '%s=%s\n' "$1" "$2"; } > "$tmp"
-  chmod 600 "$tmp"
-  mv -f "$tmp" "$CONF"
-}
-
 ours() { [ "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$1/Contents/Info.plist" 2>/dev/null)" = local.practice-compass.setar-classes ]; }
+plain_bundle() (
+  [ -d "$1" ] && [ ! -L "$1" ] || exit 1
+  special=$(/usr/bin/find "$1" ! -type d \( ! -type f -o -links +1 \) -print -quit) || exit 1
+  [ -z "$special" ]
+)
+bundle_digest() (
+  plain_bundle "$1" && cd "$1" || exit 1
+  for executable in 'Contents/MacOS/Setar classes' Contents/Resources/setar-operator.sh; do
+    [ -f "$executable" ] && [ -x "$executable" ] || exit 1
+  done
+  [ -s Contents/Resources/release.json ] || exit 1
+  # Relative paths, modes and bytes survive the swap. Timestamps and the bundle's shelf name can change.
+  manifest=$(LC_ALL=C /usr/sbin/mtree -c -n -k type,mode,sha256digest) || exit 1
+  digest=$(printf '%s\n' "$manifest" | /usr/bin/shasum -a 256) || exit 1
+  printf '%s\n' "${digest%% *}"
+)
+bundle_uses_release() {
+  # Recognise the shipped binding assignment by its full line, including in pre-record installers.
+  [ "$configured_release" = "$2" ] ||
+    grep -Fqx '    PC_REMOTE_DIR=$(cat "$(dirname "$SELF")/release-dir") || refuse "The installed release could not be read."' \
+      "$1/Contents/Resources/setar-operator.sh"
+}
 apps="$HOME/Applications"; app="$apps/Setar classes.app"
 note="$HOME/Library/Application Support/PracticeCompass/setar-operator-pending.json"
 lock_app() {
@@ -148,6 +163,7 @@ case "$cmd" in
     # A release folder holds only the four modules: without its publisher a change could be filed but never published.
     [ -n "${PC_REMOTE_PUBLISH:-}" ] || refuse "The operator configuration lacks PC_REMOTE_PUBLISH, the command that publishes the archive index; nothing was installed."
     lock_app
+    [ ! -L "$apps" ] && [ ! -L "$app" ] || refuse "The installed app is linked; nothing was changed."
     if [ -e "$note" ]; then
       target=$(/usr/bin/plutil -extract destination raw -o - "$note" 2>/dev/null) && [ "$target" = "$destination" ] ||
         refuse "Restore the pending change's original archive connection and use its matching installer. The recovery note was kept."
@@ -206,11 +222,14 @@ case "$cmd" in
 PLIST
     # Stage at the future rollback path. A failed swap leaves the live app and its binding intact.
     kept="$apps/Setar classes (kept $stamp-$$).app"
-    [ ! -e "$kept" ] || refuse "The rollback path already exists. Try the install again."
+    [ ! -e "$kept" ] && [ ! -L "$kept" ] || refuse "The rollback path already exists. Try the install again."
     candidate="$work/Setar classes.app"
     if [ -d "$app" ]; then
       # What this candidate replaces travels inside it, so the swap that makes it live is the one commit of that history.
-      { printf '%s\n' "${kept##*/}"; cat "$app/Contents/Resources/release-dir" 2>/dev/null || :; } > "$candidate/Contents/Resources/replaced"
+      if digest=$(bundle_digest "$app") && prev=$(cat "$app/Contents/Resources/release-dir" 2>/dev/null) &&
+        [ -n "$prev" ] && bundle_uses_release "$app" "$prev"; then
+        printf '%s\n' "${kept##*/}" "$prev" "$digest" > "$candidate/Contents/Resources/replaced"
+      fi
       mv "$candidate" "$kept"
       candidate="$kept"
     fi
@@ -226,15 +245,25 @@ PLIST
     lock_app
     [ ! -e "$note" ] || refuse "A change is pending. Repair the installed pair with its matching installer and reopen Setar classes before rolling back."
     stamp=$(date +%Y%m%d-%H%M%S)
+    [ ! -L "$apps" ] && [ ! -L "$app" ] || refuse "The installed app is linked; nothing was changed."
     if [ -d "$app" ]; then ours "$app" || refuse "Something else is installed as Setar classes.app; it was left as it is."; fi
     # Only the installed app's own record names the pair it replaced; a bundle's name, time or NAS answer never does.
     record="$app/Contents/Resources/replaced"
     [ -f "$record" ] || refuse "The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed."
-    name=$(sed -n 1p "$record"); was=$(sed -n 2p "$record")
-    case "$name" in ''|*/*) refuse "The installed app's record of the pair it replaced is not readable; nothing was changed." ;; esac
+    plain_bundle "$app" || refuse "The installed app is linked or unreadable; nothing was changed."
+    name=$(sed -n 1p "$record"); was=$(sed -n 2p "$record"); digest=$(sed -n 3p "$record")
+    case "$name" in
+      */*) name='' ;;
+      'Setar classes (kept '*').app') ;;
+      *) name='' ;;
+    esac
+    [ -n "$name" ] || refuse "The installed app's record of the pair it replaced is not readable; nothing was changed."
     kept="$apps/$name"
+    [ ! -L "$kept" ] || refuse "The kept app is linked; nothing was changed."
     [ -d "$kept" ] || refuse "The pair the installed app replaced is no longer where it was kept; nothing was changed."
     ours "$kept" || refuse "The kept copy is not this action; nothing was changed."
+    mismatch='The kept Mac app no longer matches the one the installed app replaced; nothing was changed.'
+    [ -n "$digest" ] && plain_bundle "$kept" || refuse "$mismatch"
     # The kept app names its own NAS release; it must be the one replaced, and still answer exactly as recorded, before anything switches.
     prev=$(cat "$kept/Contents/Resources/release-dir" 2>/dev/null) || prev=''
     [ -n "$prev" ] || refuse "The kept app records no NAS release, so app and NAS cannot be put back together; nothing was changed."
@@ -244,11 +273,10 @@ PLIST
     [ "$rc" = 0 ] && [ "$have" = "$(cat "$kept/Contents/Resources/release.json")" ] || refuse "The kept app's NAS release no longer answers as recorded; nothing was changed."
     ready=$(nas "PC_MAINT_PUBLISH=$(q "$PC_REMOTE_PUBLISH") $(operator "$prev") preflight" </dev/null) || :
     case "$ready" in *'"ready":true'*) ;; *) refuse "The kept release cannot use this archive and publisher. The current pair is still active." ;; esac
-    # Older launchers read the external release setting. A new launcher uses its embedded binding.
-    if ! grep -q -- '--switch-app' "$kept/Contents/Resources/setar-operator.sh"; then
-      grep -q -- '--switch-app' "$app/Contents/Resources/setar-operator.sh" || refuse "Use the installed release to roll back its own pair."
-      set_conf PC_REMOTE_DIR "$prev"
-    fi
+    actual=$(bundle_digest "$kept") && [ "$actual" = "$digest" ] || refuse "$mismatch"
+    # A launcher from before embedded bindings can use only an already matching shared setting.
+    bundle_uses_release "$kept" "$prev" ||
+      refuse "The kept app needs a different shared NAS release setting; nothing was changed."
     switcher="$app/Contents/MacOS/Setar classes"
     "$switcher" --switch-app "$kept" "$app" || refuse "The installed app could not be switched. Its previous release is still active."
     # A label only: the restored app's own record already names the pair before it, so the next rollback goes further back.
diff --git a/tests/setar-operator.test.ts b/tests/setar-operator.test.ts
index 95d2e9cbfba323b790b99bfa9865b34cf1fda57b..86a343c894de17d2d3ebbdcf5e8183e3b7166b39 100644
--- a/tests/setar-operator.test.ts
+++ b/tests/setar-operator.test.ts
@@ -1,6 +1,6 @@
 import { execFile } from 'node:child_process';
 import { createHash } from 'node:crypto';
-import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
+import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
 import { dirname, join, relative } from 'node:path';
 import { promisify } from 'node:util';
@@ -539,17 +539,32 @@ describe('the Mac launcher', () => {
     const releaseOf = (bundle: string) => readFileSync(join(resources(bundle), 'release-dir'), 'utf8').trim();
     const tree = (dir: string) =>
       readdirSync(dir, { recursive: true, withFileTypes: true })
-        .filter((e) => e.isFile())
-        .map((e) => `${relative(dir, join(e.parentPath, e.name))} ${sha(readFileSync(join(e.parentPath, e.name)))}`)
+        .map((e) => {
+          const path = join(e.parentPath, e.name);
+          const payload = e.isFile() ? sha(readFileSync(path)) : e.isSymbolicLink() ? readlinkSync(path) : '';
+          return [relative(dir, path), lstatSync(path).mode, payload];
+        })
         .sort();
-    const shelf = () => Object.fromEntries(readdirSync(apps).filter((n) => n.endsWith('.app')).map((n) => [n, tree(join(apps, n))]));
+    const shelf = () => Object.fromEntries(readdirSync(apps, { withFileTypes: true }).filter((e) => e.name.endsWith('.app')).map((e) => {
+      const path = join(apps, e.name);
+      return [e.name, e.isSymbolicLink() ? readlinkSync(path) : tree(path)];
+    }));
     const named = (prefix: string) => readdirSync(apps).filter((n) => n.startsWith(prefix));
+    const snapshot = () => [shelf(), readFileSync(conf)];
+    const rollbackRefused = async (error: string) => {
+      const before = snapshot();
+      expect(await sh('rollback', '20261204-090000')).toEqual({ refused: true, error });
+      expect(snapshot()).toEqual(before);
+    };
     try {
       // A: the first install, so nothing before it; then given an OLDER launcher (no --switch-app), which reads
       // its release from the configuration.
       expect(await sh('install', '20261201-090000')).toMatchObject({ installed: live });
       const rA = releaseOf(live);
-      writeFileSync(join(resources(live), 'setar-operator.sh'), '#!/bin/sh\n# an older launcher: its release is the configuration\'s PC_REMOTE_DIR\n');
+      const wrongConf = readFileSync(conf, 'utf8');
+      const alignedConf = wrongConf.replace(`PC_REMOTE_DIR=${join(releases, 'none')}\n`, `PC_REMOTE_DIR=${rA}\n`);
+      writeFileSync(conf, alignedConf);
+      writeFileSync(join(resources(live), 'setar-operator.sh'), '#!/bin/sh\nsed -n "s/^PC_REMOTE_DIR=//p" "$PC_OPERATOR_CONF"\n');
       const treeA = tree(live);
       // B replaces A. The real swap leaves A whole, byte for byte, at its kept path.
       expect(await sh('install', '20261202-090000')).toMatchObject({ installed: live });
@@ -574,41 +589,89 @@ describe('the Mac launcher', () => {
       const version = (rel: string) => run(process.execPath, [join(rel, 'setar-operator.mjs'), 'version'], { encoding: 'utf8' }).then((r) => r.stdout);
       expect(new Set(await Promise.all([rA, rB, rC, rD].map(version))).size).toBe(1);
 
+      // A valid bundle identifier and an identical NAS answer cannot authenticate a changed Mac payload.
+      const prior = join(apps, keptB);
+      const launcher = join(resources(prior), 'setar-operator.sh');
+      const original = readFileSync(launcher);
+      const macRefusal = 'The kept Mac app no longer matches the one the installed app replaced; nothing was changed.';
+      writeFileSync(launcher, Buffer.concat([original, Buffer.from('\n# changed after install\n')]));
+      await rollbackRefused(macRefusal);
+      writeFileSync(launcher, original);
+      renameSync(launcher, join(base, 'kept-launcher'));
+      await rollbackRefused(macRefusal);
+      symlinkSync(join(base, 'kept-launcher'), launcher);
+      await rollbackRefused(macRefusal);
+      rmSync(launcher);
+      renameSync(join(base, 'kept-launcher'), launcher);
+      chmodSync(launcher, 0o700);
+      await rollbackRefused(macRefusal);
+      chmodSync(launcher, 0o755);
+
+      const saved = join(base, 'held-bundle');
+      for (const [slot, error] of [
+        [prior, 'The kept app is linked; nothing was changed.'],
+        [live, 'The installed app is linked; nothing was changed.'],
+      ]) {
+        renameSync(slot, saved);
+        symlinkSync(saved, slot);
+        await rollbackRefused(error);
+        rmSync(slot);
+        renameSync(saved, slot);
+      }
+      const liveRecord = join(resources(live), 'replaced');
+      const recordB = readFileSync(liveRecord, 'utf8');
+      const [, , digestB] = recordB.trimEnd().split('\n');
+      writeFileSync(liveRecord, `Setar classes.app\n${rC}\n${digestB}\n`);
+      await rollbackRefused("The installed app's record of the pair it replaced is not readable; nothing was changed.");
+      writeFileSync(liveRecord, `${keptB}\n${rB}\n`);
+      await rollbackRefused(macRefusal);
+      writeFileSync(liveRecord, recordB);
+
+      // Sibling: credible Mac bytes cannot make up for a changed module in the exact NAS folder.
+      const remoteModule = join(rB, 'setar-operator.mjs');
+      const moduleBytes = readFileSync(remoteModule);
+      writeFileSync(remoteModule, Buffer.concat([moduleBytes, Buffer.from('\n// changed after install\n')]));
+      await rollbackRefused("The kept app's NAS release no longer answers as recorded; nothing was changed.");
+      writeFileSync(remoteModule, moduleBytes);
+
       // Rollback 1 follows C's record to B: never the newest name (D), never the newest time (A).
       expect(await sh('rollback', '20261204-090000')).toEqual({ restored: live, release: rB });
       expect(tree(live)).toEqual(treeB);
+      expect(readFileSync(conf, 'utf8')).toBe(alignedConf);
       // C, just replaced, is then put back under a newer kept name still, as a failed relabel or an interrupted
       // rollback leaves it.
       const [rolledBack] = named('Setar classes (rolled back ');
       expect(releaseOf(join(apps, rolledBack))).toBe(rC);
       renameSync(join(apps, rolledBack), join(apps, 'Setar classes (kept 99991231-235959-2).app'));
-      // Rollback 2 follows B's record further back to A, never forward to C; A's older launcher gets its
-      // release through the configuration.
+      // A's older launcher needs the shared setting. A refusal with a different setting and a real
+      // rename failure with the right setting both preserve the live and kept trees and config bytes.
+      await run('chflags', ['uchg', live]);
+      writeFileSync(conf, wrongConf);
+      await rollbackRefused('The kept app needs a different shared NAS release setting; nothing was changed.');
+      writeFileSync(conf, alignedConf);
+      await rollbackRefused('The installed app could not be switched. Its previous release is still active.');
+      await run('chflags', ['nouchg', live]);
+      // Rollback 2 follows B's record further back to A, with the release setting already aligned.
       expect(await sh('rollback', '20261205-090000')).toEqual({ restored: live, release: rA });
       expect(tree(live)).toEqual(treeA);
-      expect(readFileSync(conf, 'utf8')).toContain(`PC_REMOTE_DIR=${rA}\n`);
-      // Rollback 3: A records nothing before it, so nothing moves, beside kept apps for C and D the NAS would accept.
-      const before = [shelf(), readFileSync(conf, 'utf8')];
+      expect(readFileSync(conf, 'utf8')).toBe(alignedConf);
+      const legacy = await run(join(resources(live), 'setar-operator.sh'), { env: { ...process.env, PC_OPERATOR_CONF: conf } });
+      expect(legacy.stdout.trim()).toBe(rA);
+      // The supported installer entry still refuses beside C and D, even after restoring a pre-record launcher.
       expect(named('Setar classes (kept ').map((n) => releaseOf(join(apps, n))).sort()).toEqual([rC, rD].sort());
-      expect(await sh('rollback', '20261206-090000')).toEqual({
-        refused: true,
-        error: 'The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed.',
-      });
-      expect([shelf(), readFileSync(conf, 'utf8')]).toEqual(before);
+      await rollbackRefused('The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed.');
       // A record still has to hold: the kept bundle it names must be there, be this action and record the release
       // folder written beside its name. Each refusal changes nothing.
-      mkdirSync(join(apps, 'Something else.app', 'Contents'), { recursive: true });
+      mkdirSync(join(apps, 'Setar classes (kept foreign).app', 'Contents'), { recursive: true });
       const record = join(resources(live), 'replaced');
       for (const [text, error] of [
-        [`Setar classes (kept 99991231-235959-1).app\n${rA}\n`, 'The kept app is not the pair the installed app replaced; nothing was changed.'],
+        [`Setar classes (kept 99991231-235959-1).app\n${rA}\n${digestB}\n`, 'The kept app is not the pair the installed app replaced; nothing was changed.'],
         [`../Applications/Setar classes (kept 99991231-235959-1).app\n${rD}\n`, "The installed app's record of the pair it replaced is not readable; nothing was changed."],
         [`Setar classes (kept 20261130-052709-42826).app\n${rA}\n`, 'The pair the installed app replaced is no longer where it was kept; nothing was changed.'],
-        [`Something else.app\n${rA}\n`, 'The kept copy is not this action; nothing was changed.'],
+        [`Setar classes (kept foreign).app\n${rA}\n`, 'The kept copy is not this action; nothing was changed.'],
       ]) {
         writeFileSync(record, text);
-        const unchanged = [shelf(), readFileSync(conf, 'utf8')];
-        expect(await sh('rollback', '20261207-090000')).toEqual({ refused: true, error });
-        expect([shelf(), readFileSync(conf, 'utf8')]).toEqual(unchanged);
+        await rollbackRefused(error);
       }
     } finally {
       await run('chflags', ['-R', 'nouchg', base]).catch(() => undefined);
```

**Paths the rework touched:**

- `DECISIONS.md`
- `docs/nas-topology.md`
- `docs/practice-session-model.md`
- `scripts/setar-operator.sh`
- `tests/setar-operator.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
186f631 Select Codex to build the practice session rework

41e9002 Bind Setar release rollback to the exact predecessor bundle

Rework operator-compatible-release. Preserve the atomic predecessor record, add a Mac payload fingerprint, and remove the shared configuration write. A legacy launcher can roll back only with its existing release setting already aligned.

Extend the named test a release rollback restores only the pair the live app replaced. The previous launcher let a changed payload switch. Cover missing and linked paths, self-reference, old records, an altered NAS module, and a real failed legacy swap with both trees and config preserved. The current runbook records native SSH proof using a genuine pre-record app and the supported rollback route.

4b29e66 Record passing Check and draft independent Setar rollback review

Check passed on 41e9002 with all 15 automated acceptance checks traced. The new draft binds patch 6c53fcb6 and carries forward the sole sealed finding for the independent reviewer.
```

**Findings from the previous review:**

```json
[
  {
    "family": "operator-compatible-release",
    "summary": "Release rollback must restore the exact immediately preceding Mac/NAS pair, or refuse before changing the live bundle or its release configuration.",
    "counterexample": "At scripts/setar-operator.sh:211-214 and :231-253 the record binds a pathname and NAS release folder. Removing or replacing the kept Mac launcher while retaining Info.plist, release-dir and release.json passes the ownership and NAS checks. A missing launcher is even treated as legacy by the negated grep. Linked and self-referential slots also reach --switch-app. At :247-253 a genuine config-dependent predecessor changes PC_REMOTE_DIR before the swap. A failed swap or interruption leaves B live with the shared setting changed to A. The named test 'a release rollback restores only the pair the live app replaced' covers a mismatched NAS folder and a successful legacy switch. Extend it to prove refusal for a changed or missing Mac payload, linked and self-referential paths, and equality of both bundle trees and configuration after a failed legacy switch. Exercise the supported rollback entry after restoring a pre-record app so legacy filename selection cannot be mistaken for the safe route."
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

If your verdict is `DO NOT SEAL`, make the hand-off self-contained: save your findings as ONE JSON array to EXACTLY this reserved file — if you are a Claude Code session, this lane's own scope hook allows writing only this one path outside the lane, so it is also the only place you CAN write it (a reviewer on a different provider's own sandbox is not covered by this):

`/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261129-shape-a-practice-session-as-you-play-wit-bd19/findings.json`

with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Then report two things verbatim: the exact temporary file path, and the exact command, using this change's own contract id (shown above as **Contract**): `prismatica seal <id> --request-changes --findings <that path>`. The owner should never have to reconstruct that JSON from your prose by hand.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
