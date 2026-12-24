#!/bin/sh
set -eu
cd "$(dirname "$0")"
export npm_config_cache="$PWD/.sandbox/cache" npm_config_audit=false npm_config_fund=false
mkdir -p .sandbox/app dist
cp demo/* .sandbox/app/
cp -R src .sandbox/app/
(cd .sandbox/app
 if ! test -x node_modules/.bin/tsc; then npm ci; fi
 node_modules/.bin/tsc)
node test/unit.mjs "$@"
npm pack --pack-destination dist --silent
(cd .sandbox/app
 npm install ../../dist/refine-plandalf-1.0.0.tgz
 node_modules/.bin/vite build --base=/admin/ --logLevel error)
archive=dist/refine-plandalf-1.0.0.tgz
tar -tzf "$archive" | grep -vE '^package/(lib/[A-Za-z.]+|README.md|CHANGELOG.md|LICENSE|logo.png|package.json)$' && exit 1
if tar -xOzf "$archive" | LC_ALL=C grep -a -q '/Users/'; then exit 1; fi
./test/lifecycle.sh
