#!/bin/sh
# The Mac half of the "Setar classes" action.
#
#   setar-operator.sh outstanding|preview|status|version     read-only: JSON on stdin → JSON on stdout
#   setar-operator.sh apply|retry|resume|rollback-change     a change: checked against this release first
#   setar-operator.sh check      read the configuration and say whether it is complete (no connection)
#   setar-operator.sh install    install a NAS release and "Setar classes.app" TOGETHER (the ones replaced are kept)
#   setar-operator.sh rollback   put back the app AND NAS release the installed app replaced (the current app is set aside as "rolled back")
#
# Nothing is ever deleted: every replaced app is renamed aside with its time,
# and every NAS release stays in its own folder. Those names are labels for
# people: rollback follows only the installed app's own record of the pair it
# replaced, written inside it before the one swap that made it live.
#
# It runs ONE fixed command on the NAS — setar-operator.mjs in this release's
# own owner-only folder, with the maintenance writer, scanner and publisher
# modules it imports — over SSH that must already know the NAS's host key
# (StrictHostKeyChecking=yes: a new or changed key fails, never accepted). The
# login is the one this Mac already keeps in its Keychain: ssh asks this same
# script for it (SSH_ASKPASS), and the script asks the Keychain, so the
# secret travels only through ssh's own pipe — never into a file, an argument,
# the environment or a log. macOS may ask the owner once to allow that.
#
# Before ANY change the NAS release answers `version` (its four modules'
# sha256) and it must be exactly the release this app was installed with
# (Contents/Resources/release.json); otherwise nothing is sent and the owner
# is told to install again or roll back.
#
# Everything untrusted (a filename, a piece key, a choice) goes over stdin as
# JSON; the remote command line is built only from the private configuration
# and a fixed command word.
#
# Private configuration (owner-controlled, never committed), one KEY=value per line:
#   ~/Library/Application Support/PracticeCompass/setar-operator.conf
#   PC_NAS_HOST  PC_NAS_ACCOUNT  PC_KEYCHAIN_ACCOUNT  PC_REMOTE_NODE  PC_REMOTE_DIR  PC_ARCHIVE_ROOT  PC_STATE_DIR
#   PC_REMOTE_RELEASES (the owner-only NAS folder that holds one folder per release; each app pins its own folder)
#   PC_REMOTE_PUBLISH (the publish command, e.g. the one-command sudo rule — required by install and every change:
#     a release folder holds only the four modules, never a runner of its own)
set -eu

CONF="${PC_OPERATOR_CONF:-$HOME/Library/Application Support/PracticeCompass/setar-operator.conf}"
SELF="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
refuse() { printf '{"refused":true,"error":"%s"}\n' "$1"; exit 2; }
# The NAS's own refusal text out of its JSON answer, so a refusal here stays one JSON line.
why() { printf '%s' "$1" | sed -n 's/.*"error":"\([^"]*\)".*/\1/p'; }
KEYS='PC_NAS_HOST PC_NAS_ACCOUNT PC_KEYCHAIN_ACCOUNT PC_REMOTE_NODE PC_REMOTE_DIR PC_ARCHIVE_ROOT PC_STATE_DIR'

# KEY=value lines only, known keys only — the configuration is read, never executed.
load_conf() {
  [ -f "$CONF" ] || refuse "This Mac has no Setar operator configuration yet. Install it first (setar-operator.sh install)."
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in
      ''|'#'*) ;;
      PC_NAS_HOST=*|PC_NAS_ACCOUNT=*|PC_KEYCHAIN_ACCOUNT=*|PC_REMOTE_NODE=*|PC_REMOTE_DIR=*|PC_ARCHIVE_ROOT=*|PC_STATE_DIR=*|PC_REMOTE_PUBLISH=*|PC_REMOTE_RELEASES=*)
        key=${line%%=*}; value=${line#*=}; export "$key=$value" ;;
      *) refuse "The operator configuration has a line it does not understand." ;;
    esac
  done < "$CONF"
  for k in $KEYS; do
    eval "[ -n \"\${$k:-}\" ]" || refuse "The operator configuration lacks $k."
  done
  configured_release=$PC_REMOTE_DIR
  if [ -f "$(dirname "$SELF")/release-dir" ]; then
    PC_REMOTE_DIR=$(cat "$(dirname "$SELF")/release-dir") || refuse "The installed release could not be read."
  fi
  destination=$(printf '%s\0' "$PC_NAS_HOST" "$PC_NAS_ACCOUNT" "$PC_ARCHIVE_ROOT" "$PC_STATE_DIR" | /usr/bin/shasum -a 256 | cut -d' ' -f1)
  [ -z "$expected_destination" ] || [ "$destination" = "$expected_destination" ] || refuse "The archive connection changed. Restore the connection used for this change."

}

# Single-quote one value for the remote shell.
q() { printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")"; }

# ssh asks for the password: answer from the Keychain, on ssh's pipe only.
if [ "${PC_OPERATOR_ASKPASS:-}" = 1 ]; then
  exec /usr/bin/security find-internet-password -s "$PC_NAS_HOST" -a "$PC_KEYCHAIN_ACCOUNT" -w
fi

# One remote command line, over the one host-verified connection.
nas() {
  PC_OPERATOR_ASKPASS=1 SSH_ASKPASS="$SELF" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}" \
    /usr/bin/ssh -T -o StrictHostKeyChecking=yes -o BatchMode=no -o ConnectTimeout=15 \
      -o PreferredAuthentications=keyboard-interactive,password -o NumberOfPasswordPrompts=1 \
      "$PC_NAS_ACCOUNT@$PC_NAS_HOST" "$1"
}

# The operator command for release folder $1.
operator() { printf '%s %s --root %s --state %s' "$(q "$PC_REMOTE_NODE")" "$(q "$1/setar-operator.mjs")" "$(q "$PC_ARCHIVE_ROOT")" "$(q "$PC_STATE_DIR")"; }

ours() { [ "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$1/Contents/Info.plist" 2>/dev/null)" = local.practice-compass.setar-classes ]; }
plain_bundle() (
  [ -d "$1" ] && [ ! -L "$1" ] || exit 1
  special=$(/usr/bin/find "$1" ! -type d \( ! -type f -o -links +1 \) -print -quit) || exit 1
  [ -z "$special" ]
)
bundle_digest() (
  plain_bundle "$1" && cd "$1" || exit 1
  for executable in 'Contents/MacOS/Setar classes' Contents/Resources/setar-operator.sh; do
    [ -f "$executable" ] && [ -x "$executable" ] || exit 1
  done
  [ -s Contents/Resources/release.json ] || exit 1
  # Relative paths, modes and bytes survive the swap. Timestamps and the bundle's shelf name can change.
  manifest=$(LC_ALL=C /usr/sbin/mtree -c -n -k type,mode,sha256digest) || exit 1
  digest=$(printf '%s\n' "$manifest" | /usr/bin/shasum -a 256) || exit 1
  printf '%s\n' "${digest%% *}"
)
bundle_uses_release() {
  # Recognise the shipped binding assignment by its full line, including in pre-record installers.
  [ "$configured_release" = "$2" ] ||
    grep -Fqx '    PC_REMOTE_DIR=$(cat "$(dirname "$SELF")/release-dir") || refuse "The installed release could not be read."' \
      "$1/Contents/Resources/setar-operator.sh"
}
apps="$HOME/Applications"; app="$apps/Setar classes.app"
note="$HOME/Library/Application Support/PracticeCompass/setar-operator-pending.json"
lock_app() {
  umask 077
  mkdir -p "${note%/*}"
  lock="${note%/*}/setar-operator.lock"
  [ ! -L "$lock" ] || refuse "The operator lock must be a regular file."
  exec 9>>"$lock"
  /usr/bin/lockf -s -t 0 9 || refuse "Setar classes is open. Close it before switching releases."
}
MODULES='setar-operator.mjs setar-archive-maintenance.mjs scan-setar-classes.mjs publish-setar-index.mjs'

cmd="${1:-}"
expected_destination="${2:-}"
case "$cmd" in
  destination) load_conf; printf '{"destination":"%s"}\n' "$destination" ;;
  outstanding|preview|status|version)
    load_conf
    remote="$(operator "$PC_REMOTE_DIR") $cmd"
    PC_OPERATOR_ASKPASS=1 SSH_ASKPASS="$SELF" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}" \
      exec /usr/bin/ssh -T -o StrictHostKeyChecking=yes -o BatchMode=no -o ConnectTimeout=15 \
        -o PreferredAuthentications=keyboard-interactive,password -o NumberOfPasswordPrompts=1 \
        "$PC_NAS_ACCOUNT@$PC_NAS_HOST" "$remote"
    ;;
  apply|retry|resume|rollback-change)
    load_conf
    [ -n "${PC_REMOTE_PUBLISH:-}" ] || refuse "The operator configuration lacks PC_REMOTE_PUBLISH, so a change could never be published; nothing was sent."
    release="$(dirname "$SELF")/release.json"
    [ -f "$release" ] || refuse "This installation records no NAS release, so no change is sent. Install it again (setar-operator.sh install)."
    # The handshake, BEFORE the change: this app's release, answering from the folder the configuration names.
    rc=0; have=$(nas "$(operator "$PC_REMOTE_DIR") version" </dev/null) || rc=$?
    # 255 is ssh's own failure; any other exit is the configured folder not answering as a release.
    [ "$rc" != 255 ] || refuse "The NAS could not be reached, or it refused this Mac's login. Nothing was changed."
    [ "$rc" = 0 ] && [ "$have" = "$(cat "$release")" ] || refuse "The NAS release is not the one this Mac app was installed with, so no change was sent. Check PC_REMOTE_NODE in the private configuration, then run setar-operator.sh install from the matching release and reopen Setar classes."
    word=$cmd; [ "$cmd" = rollback-change ] && word=rollback
    remote="$(operator "$PC_REMOTE_DIR") $word"
    # Production publishes through the job's own account by the fixed sudo rule (docs/nas-topology.md).
    remote="PC_MAINT_PUBLISH=$(q "$PC_REMOTE_PUBLISH") $remote"
    PC_OPERATOR_ASKPASS=1 SSH_ASKPASS="$SELF" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}" \
      exec /usr/bin/ssh -T -o StrictHostKeyChecking=yes -o BatchMode=no -o ConnectTimeout=15 \
        -o PreferredAuthentications=keyboard-interactive,password -o NumberOfPasswordPrompts=1 \
        "$PC_NAS_ACCOUNT@$PC_NAS_HOST" "$remote"
    ;;
  check)
    load_conf
    printf '{"ok":true,"releases":%s,"publish":%s}\n' "$([ -n "${PC_REMOTE_RELEASES:-}" ] && echo true || echo false)" "$([ -n "${PC_REMOTE_PUBLISH:-}" ] && echo true || echo false)"
    ;;
  install)
    load_conf
    [ -n "${PC_REMOTE_RELEASES:-}" ] || refuse "The operator configuration lacks PC_REMOTE_RELEASES, the owner-only NAS folder for releases; nothing was installed."
    # A release folder holds only the four modules: without its publisher a change could be filed but never published.
    [ -n "${PC_REMOTE_PUBLISH:-}" ] || refuse "The operator configuration lacks PC_REMOTE_PUBLISH, the command that publishes the archive index; nothing was installed."
    lock_app
    [ ! -L "$apps" ] && [ ! -L "$app" ] || refuse "The installed app is linked; nothing was changed."
    if [ -e "$note" ]; then
      target=$(/usr/bin/plutil -extract destination raw -o - "$note" 2>/dev/null) && [ "$target" = "$destination" ] ||
        refuse "Restore the pending change's original archive connection and use its matching installer. The recovery note was kept."
      [ -f "$app/Contents/Resources/release.json" ] || refuse "The installed release record is needed to recover the pending change."
    fi
    here=$(cd "$(dirname "$SELF")" && pwd)
    stamp=$(date +%Y%m%d-%H%M%S)
    if [ -d "$app" ]; then ours "$app" || refuse "Something else is installed as Setar classes.app; it was left as it is."; fi
    # 1. THE NAS RELEASE: a NEW owner-only folder (mode 700, no link) inside the releases folder, its four
    #    modules streamed over the verified connection, then verified by sha256 against these files.
    rel=$(nas "umask 077 && [ -d $(q "$PC_REMOTE_RELEASES") ] && [ ! -L $(q "$PC_REMOTE_RELEASES") ] && [ \"\$(stat -c %a $(q "$PC_REMOTE_RELEASES"))\" = 700 ] && mktemp -d $(q "$PC_REMOTE_RELEASES/$stamp-XXXXXXXX")" </dev/null) ||
      refuse "Could not create a new release in the owner-only NAS releases folder. The installed app is unchanged."
    for f in $MODULES; do
      nas "umask 077 && [ ! -e $(q "$rel/$f") ] && cat > $(q "$rel/$f")" < "$here/$f" || refuse "Copying $f to the NAS failed; the app was not changed and the configuration still names the previous release."
    done
    want=$(cd "$here" && /usr/bin/shasum -a 256 $MODULES | awk '{print $1}' | tr '\n' ' ')
    got=$(nas "cd $(q "$rel") && sha256sum $MODULES" </dev/null | awk '{print $1}' | tr '\n' ' ') || got=''
    [ "$want" = "$got" ] || refuse "The NAS copy of this release does not match these files; the app was not changed and the configuration still names the previous release."
    version=$(nas "$(operator "$rel") version" </dev/null) || refuse "The new NAS release did not answer; the app was not changed."
    # 2. ITS STATE FOLDER, established once for this archive (refused if another is already established,
    #    or if this one holds no journal of the archive and nobody said it is new).
    # Only a folder holding this archive's journal — or, said explicitly with PC_NEW_STATE=1, a new one.
    if [ -e "$note" ]; then
      [ "$version" = "$(cat "$app/Contents/Resources/release.json")" ] ||
        refuse "Use the four NAS modules from the installed release to recover this change. The app and recovery note were kept."
    else
      newstate=''; [ "${PC_NEW_STATE:-}" = 1 ] && newstate='PC_OPERATOR_NEW_STATE=1 '
      established=$(nas "PC_MAINT_PUBLISH=$(q "$PC_REMOTE_PUBLISH") $newstate$(operator "$rel") establish" </dev/null) || :
      case "$established" in *'"established"'*) ;; *) refuse "The NAS would not establish the configured private state folder for this archive; nothing was switched. $(why "$established")" ;; esac
    fi
    # 2b. ITS PUBLISHER, checked from the new release exactly as a change will use it (a policy check, never a run).
    # Its answer is kept even when it refuses: the NAS says why.
    ready=$(nas "PC_MAINT_PUBLISH=$(q "$PC_REMOTE_PUBLISH") $(operator "$rel") preflight" </dev/null) || :
    case "$ready" in *'"ready":true'*) ;; *) refuse "The new NAS release cannot use the configured publisher, so no change could be published; nothing was switched. $(why "$ready")" ;; esac
    # 3. THE MAC APP, recording the release it belongs to.
    mkdir -p "$apps"
    work=$(mktemp -d "$apps/.setar-build.XXXXXXXX")
    mkdir -p "$work/Setar classes.app/Contents/MacOS" "$work/Setar classes.app/Contents/Resources"
    /usr/bin/swiftc -O -o "$work/Setar classes.app/Contents/MacOS/Setar classes" "$here/setar-operator.swift"
    cp "$here/setar-operator.sh" "$work/Setar classes.app/Contents/Resources/setar-operator.sh"
    chmod 755 "$work/Setar classes.app/Contents/Resources/setar-operator.sh"
    printf '%s\n' "$version" > "$work/Setar classes.app/Contents/Resources/release.json"
    printf '%s\n' "$rel" > "$work/Setar classes.app/Contents/Resources/release-dir"
    cat > "$work/Setar classes.app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Setar classes</string>
  <key>CFBundleDisplayName</key><string>Setar classes</string>
  <key>CFBundleIdentifier</key><string>local.practice-compass.setar-classes</string>
  <key>CFBundleExecutable</key><string>Setar classes</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>2</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
    # Stage at the future rollback path. A failed swap leaves the live app and its binding intact.
    kept="$apps/Setar classes (kept $stamp-$$).app"
    [ ! -e "$kept" ] && [ ! -L "$kept" ] || refuse "The rollback path already exists. Try the install again."
    candidate="$work/Setar classes.app"
    if [ -d "$app" ]; then
      # What this candidate replaces travels inside it, so the swap that makes it live is the one commit of that history.
      if digest=$(bundle_digest "$app") && prev=$(cat "$app/Contents/Resources/release-dir" 2>/dev/null) &&
        [ -n "$prev" ] && bundle_uses_release "$app" "$prev"; then
        printf '%s\n' "${kept##*/}" "$prev" "$digest" > "$candidate/Contents/Resources/replaced"
      fi
      mv "$candidate" "$kept"
      candidate="$kept"
    fi
    # A label only: nothing records this candidate as replaced, so no rollback can reach it.
    "$candidate/Contents/MacOS/Setar classes" --switch-app "$candidate" "$app" || {
      [ "$candidate" != "$kept" ] || mv "$kept" "$apps/Setar classes (not installed $stamp-$$).app" || :
      refuse "The installed app could not be switched. Its previous release is still active."
    }
    printf '{"installed":"%s","release":"%s"}\n' "$app" "$rel"
    ;;
  rollback)
    load_conf
    lock_app
    [ ! -e "$note" ] || refuse "A change is pending. Repair the installed pair with its matching installer and reopen Setar classes before rolling back."
    stamp=$(date +%Y%m%d-%H%M%S)
    [ ! -L "$apps" ] && [ ! -L "$app" ] || refuse "The installed app is linked; nothing was changed."
    if [ -d "$app" ]; then ours "$app" || refuse "Something else is installed as Setar classes.app; it was left as it is."; fi
    # Only the installed app's own record names the pair it replaced; a bundle's name, time or NAS answer never does.
    record="$app/Contents/Resources/replaced"
    [ -f "$record" ] || refuse "The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed."
    plain_bundle "$app" || refuse "The installed app is linked or unreadable; nothing was changed."
    name=$(sed -n 1p "$record"); was=$(sed -n 2p "$record"); digest=$(sed -n 3p "$record")
    case "$name" in
      */*) name='' ;;
      'Setar classes (kept '*').app') ;;
      *) name='' ;;
    esac
    [ -n "$name" ] || refuse "The installed app's record of the pair it replaced is not readable; nothing was changed."
    kept="$apps/$name"
    [ ! -L "$kept" ] || refuse "The kept app is linked; nothing was changed."
    [ -d "$kept" ] || refuse "The pair the installed app replaced is no longer where it was kept; nothing was changed."
    ours "$kept" || refuse "The kept copy is not this action; nothing was changed."
    mismatch='The kept Mac app no longer matches the one the installed app replaced; nothing was changed.'
    [ -n "$digest" ] && plain_bundle "$kept" || refuse "$mismatch"
    # The kept app names its own NAS release; it must be the one replaced, and still answer exactly as recorded, before anything switches.
    prev=$(cat "$kept/Contents/Resources/release-dir" 2>/dev/null) || prev=''
    [ -n "$prev" ] || refuse "The kept app records no NAS release, so app and NAS cannot be put back together; nothing was changed."
    [ "$prev" = "$was" ] || refuse "The kept app is not the pair the installed app replaced; nothing was changed."
    rc=0; have=$(nas "$(operator "$prev") version" </dev/null) || rc=$?
    [ "$rc" != 255 ] || refuse "The NAS could not be reached, or it refused this Mac's login. Nothing was changed."
    [ "$rc" = 0 ] && [ "$have" = "$(cat "$kept/Contents/Resources/release.json")" ] || refuse "The kept app's NAS release no longer answers as recorded; nothing was changed."
    ready=$(nas "PC_MAINT_PUBLISH=$(q "$PC_REMOTE_PUBLISH") $(operator "$prev") preflight" </dev/null) || :
    case "$ready" in *'"ready":true'*) ;; *) refuse "The kept release cannot use this archive and publisher. The current pair is still active." ;; esac
    actual=$(bundle_digest "$kept") && [ "$actual" = "$digest" ] || refuse "$mismatch"
    # A launcher from before embedded bindings can use only an already matching shared setting.
    bundle_uses_release "$kept" "$prev" ||
      refuse "The kept app needs a different shared NAS release setting; nothing was changed."
    switcher="$app/Contents/MacOS/Setar classes"
    "$switcher" --switch-app "$kept" "$app" || refuse "The installed app could not be switched. Its previous release is still active."
    # A label only: the restored app's own record already names the pair before it, so the next rollback goes further back.
    [ ! -e "$kept" ] || mv "$kept" "$apps/Setar classes (rolled back $stamp-$$).app" || :
    printf '{"restored":"%s","release":"%s"}\n' "$app" "$prev"
    ;;
  *) refuse "Use outstanding, preview, status, version, apply, retry, resume, rollback-change, check, install or rollback." ;;
esac
