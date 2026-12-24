#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export npm_config_cache="$PWD/.sandbox/cache" npm_config_audit=false npm_config_fund=false
trap './sandbox.sh stop' EXIT
pages() {
 ./sandbox.sh start
 (cd .sandbox/app
 if test "$1" = installed; then node ui.mjs denied; node ui.mjs; fi
 node public.mjs "$1")
 ./sandbox.sh stop
}
pages installed
tar -xzf dist/refine-plandalf-1.0.0.tgz -C .sandbox/app/node_modules/refine-plandalf --strip-components 1
pages installed
(cd .sandbox/app && npm uninstall refine-plandalf)
pages removed
(cd .sandbox/app && npm install ../../dist/refine-plandalf-1.0.0.tgz)
pages installed
