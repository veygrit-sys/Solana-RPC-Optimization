#!/usr/bin/env bash
# Run only a local synthetic genesis; no cloning, transaction signing, or public RPC.
set -euo pipefail
bin="$(realpath "${1:?pass verified Agave 2.2.20 solana-test-validator binary}")"
"$bin" --version | grep -F '2.2.20'
tmp="$(mktemp -d)"
pid=""
cleanup(){ if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi; rm -rf -- "$tmp"; }
trap cleanup EXIT
mkdir -p "$tmp/home"
node agave-fixture.mjs generate "$tmp/accounts"
mint="$(node --input-type=module -e "import {key} from './agave-fixture.mjs';console.log(key(99999))")"
HOME="$tmp/home" RUST_LOG=error "$bin" --ledger "$tmp/ledger" --account-dir "$tmp/accounts" --bind-address 127.0.0.1 --rpc-port 18899 --faucet-port 19900 --faucet-sol 0 --mint "$mint" --limit-ledger-size 10000 --quiet > "$tmp/validator.log" 2>&1 &
pid=$!
for i in $(seq 1 60); do
 kill -0 "$pid"
 if curl -sS --max-time 1 -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' http://127.0.0.1:18899 2>/dev/null | grep -q '"ok"'; then
   node "${3:-agave-bench.mjs}" > "${2:-fresh-agave-result.json}"
   exit 0
 fi
 sleep 1
done
echo 'local validator failed readiness' >&2
exit 1
