#!/bin/bash
# Memory is short on the build machine, so the web build runs in its own capped unit.
cd "$(dirname "$0")/.." && mkdir -p out
~/Projeler/kadri-reklam/sinirli.sh soggy-web -E CI=1 -E NODE_OPTIONS=--max-old-space-size=1400 node node_modules/expo/bin/cli export --platform web --output-dir out/web --max-workers 2 >/dev/null 2>&1
sleep 1; while systemctl --user is-active -q soggy-web; do sleep 0.5; done
tail -1 out/soggy-web.log
