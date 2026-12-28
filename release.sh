#!/usr/bin/env bash
# Copies the tested app from testing/ui-ux-testing/ to the root, where Cloudflare serves it.
# It runs the tests first and stops if any fail. Run: ./release.sh
set -euo pipefail
cd "$(dirname "$0")"
src=testing/ui-ux-testing
node "$src/smoke.js" > /dev/null
node --test "$src/rules.test.js" "$src/state.test.js" > /dev/null
rm -rf css js
cp -R "$src/css" "$src/js" .
cp "$src/index.html" "$src/sw.js" .
# The fonts live in the root fonts/ folder; the test copy reaches them from further down.
sed -i.bak 's#\.\./\.\./\.\./fonts/#../fonts/#g' css/styles.css && rm css/styles.css.bak
sed -i.bak 's#\.\./\.\./fonts/#fonts/#g' sw.js && rm sw.js.bak
echo "Copied to the root. Check it at http://localhost:8000/"
