#!/usr/bin/env bash
# Installs the build on a clean phone, opens it and fails if it dies.
set -euo pipefail
mkdir -p proof
pkg=$(node -p "require('./app.json').expo.android.package")
adb install -r check.apk
adb logcat -c
adb shell monkey -p "$pkg" -c android.intent.category.LAUNCHER 1
sleep 20
adb exec-out screencap -p > proof/20s.png
sleep 20
adb exec-out screencap -p > proof/40s.png
adb logcat -d -b crash > proof/crash.txt
adb shell pidof "$pkg"
! grep -q 'FATAL EXCEPTION\|Fatal signal' proof/crash.txt
