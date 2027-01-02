#!/usr/bin/env bash
# Install the .deb and check it runs with Chromium's sandbox on, from a clean
# home folder, on a system that restricts unprivileged user namespaces
# (Ubuntu 24.04's default). Needs sudo, xvfb-run and a built dist/*.deb.
# Used by .github/workflows/linux-preview.yml. Removes the package at the end.
set -euo pipefail

deb=$(ls dist/*.deb | head -1)
echo "Checking $deb"

fail() { echo "FAIL: $*" >&2; exit 1; }

# 1. No group- or world-writable files in the package
bad=$(dpkg-deb -c "$deb" | grep -E '^[-d].{4}w|^[-d].{7}w' || true)
[ -z "$bad" ] || fail "writable files in the package:\n$bad"
echo "ok: no group- or world-writable files"

# 2. The restriction is on, so this test means something: the unpacked app,
#    not installed, must refuse to start without its sandbox
[ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns)" = 1 ] || fail "user namespace restriction is off"
raw=$(mktemp -d)
dpkg-deb -x "$deb" "$raw"
if HOME=$(mktemp -d) timeout 20 xvfb-run -a "$raw/opt/TeamAICoder/teamaicoder" > "$raw.log" 2>&1; then :; fi
grep -q "SUID sandbox helper binary was found, but is not configured correctly" "$raw.log" \
  || { cat "$raw.log"; fail "expected the uninstalled app to refuse to run without a sandbox"; }
echo "ok: without the package, Chromium refuses to start (as npm start does)"

# 3. Install
sudo apt-get install -y "./$deb" > /dev/null
[ -f /etc/apparmor.d/teamaicoder ] || fail "AppArmor profile not installed"
sudo aa-status | grep -q teamaicoder || fail "AppArmor profile not loaded"
[ "$(command -v teamaicoder)" = /usr/bin/teamaicoder ] || fail "teamaicoder not on PATH"
grep -q '^Exec=/opt/TeamAICoder/teamaicoder' /usr/share/applications/teamaicoder.desktop || fail "no menu entry"
echo "ok: installed, AppArmor profile loaded, on PATH and in the app menu"

# 4. Start it as the app menu does, from a clean home folder, sandbox on
home=$(mktemp -d)
log=$(mktemp)
HOME="$home" xvfb-run -a /opt/TeamAICoder/teamaicoder > "$log" 2>&1 &
runner=$!
for _ in $(seq 1 60); do
  grep -q "init() complete" "$log" && break
  sleep 1
done
grep -q "init() complete" "$log" || { cat "$log"; fail "the window never finished loading"; }
grep -q "node-pty loaded OK" "$log" || { cat "$log"; fail "terminals unavailable (node-pty)"; }
! grep -q "FATAL" "$log" || { cat "$log"; fail "Chromium reported a fatal error"; }
echo "ok: starts from a clean home folder; terminals available"

# 5. The sandbox is in use: the sandboxed zygote, which web pages' renderers
#    are forked from, runs in its own user namespace. (The app's own window
#    has webPreferences.sandbox false, by design, so its renderer alone
#    carries --no-sandbox; web content in browser tabs is sandboxed.)
main_pid=$(pgrep -fx /opt/TeamAICoder/teamaicoder | head -1)
[ -n "$main_pid" ] || fail "main process not found"
zygote_pid=""
for pid in $(pgrep -f '/opt/TeamAICoder/teamaicoder --type=zygote'); do
  tr '\0' ' ' < /proc/"$pid"/cmdline | grep -q -- '--no-zygote-sandbox' && continue
  zygote_pid=$pid
  break
done
[ -n "$zygote_pid" ] || fail "no sandboxed zygote process"
[ "$(readlink /proc/"$main_pid"/ns/user)" != "$(readlink /proc/"$zygote_pid"/ns/user)" ] \
  || fail "the zygote shares the main process's user namespace: no sandbox"
! grep -q -- '--no-sandbox' /proc/"$main_pid"/cmdline || fail "started with --no-sandbox"
echo "ok: Chromium sandbox in use (zygote in its own user namespace)"

kill "$runner" 2>/dev/null || true
pkill -f /opt/TeamAICoder/teamaicoder 2>/dev/null || true
sleep 2

# 6. Remove cleanly
sudo apt-get remove -y teamaicoder > /dev/null
[ ! -e /opt/TeamAICoder/teamaicoder ] || fail "files left in /opt after remove"
[ ! -e /etc/apparmor.d/teamaicoder ] || fail "AppArmor profile left after remove"
echo "ok: removed cleanly"
echo "PASS"
