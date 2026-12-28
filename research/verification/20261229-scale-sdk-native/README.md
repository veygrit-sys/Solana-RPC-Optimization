# Solana RPC read-batch SDK and scale/native evidence — 2026-12-29 JST

Private research candidate, v0.1.0, not deployed, published, or submitted. This is a read-only client adapter over the official Solana Kit 8.7.0, not a replacement validator or an upstream-accepted patch.

## Implementation and safe API

- Default `lookupAccounts(rpc, keys)` uses ordinary ordered getMultipleAccounts batches (100), max four concurrent requests by default. Known-unique callers select `knownUnique:true`; the exact same stock batch/response path is used. A wrong uniqueness hint only loses possible acceleration; it does not deduplicate.
- `mode:'auto'` coalesces only within bounded 8,192-key windows, after a bounded sample; the caller must assert a genuinely immutable snapshot with `frozenView:{immutable:true,slot:<bigint>}`. The adapter enforces exact returned slot and cardinality. **Equal slot, finalized commitment or minContextSlot do not authenticate immutable bank identity, provider coverage, or historical finality.** Do not use auto on arbitrary live endpoints. There is no shared cache or cross-call reuse.
- `streamAccounts` yields ordered windows; failure later does not retract earlier windows. Atomic `lookupAccounts` yields no partial output on failure. Caller must not mutate the readonly input/options or returned account records; repeated positions can share object identity. The values-only API does not preserve per-RPC context metadata. Only base64 account reads (including dataSlice) are supported. No writes, tokens, signing, wallet access or secret handling.
- `lookupSignatureStatuses` in the history subpath uses actual Kit history reads (256 max), same window planner, explicit `searchTransactionHistory:true`. Auto additionally requires immutable historical statuses and archive completeness, which cannot be established by slot alone. Default stock does not introduce deduplication. The SDK does not implement address pagination, transactions retrieval, live streaming ingestion, or RPC server deployment.
- Package has private=true, ESM exports, strict TypeScript consumer check with TS 5.9.3 and Kit 8.7.0; dependency declaration checking skipped. This is a local candidate SDK, not a published library or verified production integration.

```js
import {createSolanaRpc} from '@solana/kit';
import {lookupAccounts} from '@veygrit-private/solana-read-batch';
import {lookupSignatureStatuses} from '@veygrit-private/solana-read-batch/history';
const rpc = createSolanaRpc('http://127.0.0.1:18899');
// keys and signatures: canonical synthetic Kit Address/Signature values.
// Normal live-compatible path; no frozen-view claim:
const values = await lookupAccounts(rpc, keys, {knownUnique:true});
// For an externally established immutable test view ONLY:
// const fast = await lookupAccounts(rpc, keys, {mode:'auto', frozenView:{immutable:true,slot:42n}});
```

## New actual full Superbank RPC server evidence

Official Superbank v0.8.1 release binary (unmodified) + native ClickHouse 26.1.2.11 (official build), localhost HTTP, official local transactions/blocks_metadata/gsfa/signatures DDL. 1,755 directly inserted synthetic rows, context slot 40, no real signature generation, no transaction signing, no ingestion or head/disk/distributed caching. Compare identical server and same sequential 256-key maximum batch; only client planner changes. Seven alternating pairs, warmed, all complete returned status digests match; checked slot 20, success/error-null and missing positions independently.

| Input (2,048 positions) | Stock p50 ms | Auto p50 ms | Speedup | Stock/auto calls | JSON-body reduction |
|---|---:|---:|---:|---:|---:|
| 8 distinct | 90.71 | 11.73 | 7.73x | 8/1 | 99.55% |
| 301 distinct | 518.40 | 112.32 | 4.62x | 8/2 | 85.26% |
| 2,048 distinct | 414.08 | 379.47 | 1.09x | 8/8 | 0% |

p95, raw pairs and byte measurements in superbank-native-result.json. These are end-to-end actual **RPC process** results, not evaluation of full ingestion/cache stack or production ClickHouse deployment. Additionally the actual Kit history SDK passed on this server (three 2,048-position cohorts; slot mismatch rejected), see history-kit-result.json. Speed results are for the raw HTTP comparison harness, not the Kit history adapter.

## Large-scale official Kit synthetic HTTPS-free localhost comparison

Actual Kit 8.7.0 client and dedicated synthetic immutable loopback HTTP server in different processes; no native validator here. Both modes use precisely the same account SDK batch size, windows and concurrency. Ten timed observations per mode/cohort (2 fresh client workers x 5 observations, after one warmup each, alternating worker order). Peak client RSS is maximum of fresh workers including input generation and verification; excludes server. p95 nearest rank with 10 observations is sample maximum. SHA256 over every result in original order, full fixture metadata incl high uint64, null and zero bytes; no mismatches. Bytes are actual JSON request + response bodies, no TCP/TLS/compression. Stock already benefits from Kit's in-flight request coalescing.

| Input | Stock p50 ms | Auto p50 ms | Speedup | p95 ratio | JSON reduction | Peak RSS reduction |
|---|---:|---:|---:|---:|---:|---:|
| 32,768 mixed, 301 distinct, 512B | 1832.93 | 93.25 | 19.66x | 17.29x | 96.3% | 34.7% |
| 32,768 repeated, 8 distinct, 1024B | 1409.42 | 15.67 | 89.96x | 56.96x | 99.8% | 37.8% |
| 16,384 all unique, 128B | 445.59 | 454.56 | 0.98x | 1.19x | 0% | 0.6% |
| 16,384 all unique, 1024B | 1342.25 | 1662.93 | 0.81x | 0.89x | 0% | 9.2% |
| 16,384 clustered | 388.74 | 356.52 | 1.09x | 1.00x | 0% | -1.5% |

Explicit knownUnique uses exactly the stock execution branch and batch sequence. Measured ratios 0.97x (small) and 1.08x (large), p95 1.51x / 1.04x, identical body bytes, peak RSS +3.4% reduction / -0.1% reduction. **Do not claim unconditional non-regression:** the large unique auto loss is unresolved; even the identical stock branch timing can vary. Scope of simultaneous improvement is the two repeated/mixed fixtures. No live or general-production rate claimed.

## Agave current release and Cloudbreak full process

Verified official GitHub release metadata on this date: Agave v4.5.2, Cloudbreak v0.2.0, Superbank v0.8.1. Prior official Agave 4.5.2 and 3.1.11 failed startup on the existing host, assertion `io_uring_supported()`. Current v4.5.2 upstream fs/src/dirs.rs explicitly asserts support on Linux; no retry or patched binary. Do not weaken host restrictions. New SDK did run on actual older official Agave 2.2.20: 2 cohorts, 4,096 results, exact fixture oracle and stock/hint equality, unsafe auto rejected. No performance number for 4.5.2. Use the previous verified native runner with supported local infrastructure for the current release, **updating the version check rather than using a modified binary**, synthetic state only.

Cloudbreak v0.2.0 has no release binary asset; release workflow creates only a release page. Official setup needs a Rust toolchain, PostgreSQL 16, migrations and a running API/indexer/cluster tracker. No Rust/Docker available here and ~2.5 GiB remaining before test; full server build not attempted or represented as success. Previous exact SQL on PostgreSQL WASM remains valid SQL-layer evidence, not Rust HTTP service. On a free compatible local environment: use release v0.2.0, run official migrations, feed only synthetic snapshot/slot records and local synthetic tracker; then test actual `getMultipleAccounts` response including deletion, missing, repeated, unique, view drift, exact body bytes, p50/p95 and separately measured RSS. Disable external endpoints, live ingestion, actual chain activity and secrets.

## Verification, reproduction and sources

Run `npm install --ignore-scripts` in disposable package directory (only pinned Kit peer), `node --test sdk.test.mjs history.test.mjs`, `node scale-bench.mjs > fresh-scale.json`. TypeScript 5.9.3: `tsc --noEmit --strict --module NodeNext --moduleResolution NodeNext --target es2022 --skipLibCheck typecheck.mts`. Lean 4.30.0: `lean Window.lean`: 3 arbitrary finite-window theorems, standard axioms, no sorryAx. Formal result covers immutable total lookup, any skip decision and ordered concatenation; it does not prove JS/Kit runtime, typed-array indices, network, snapshot authentication or liveness. 45 executed Node checks; bounded implementation tests and logic proof separate.

Superbank: obtain verified archive of release v0.8.1 and original DDL at that tag; use native ClickHouse 26.1.2.11 binary with matching official checksum, `bash superbank-native-run.sh <upstream-dir> <clickhouse-executable> > fresh-native.json`. DDL directory structure must match upstream. `bash superbank-native-run.sh <upstream-dir> <clickhouse-executable> history-kit-check.mjs > fresh-kit.json`. Scripts bind only loopback, temporary databases, clean after completion. No upstream source or binary is vendored. Agave old node: from previous evidence directory, `FIXTURE_MODULE="$PWD/agave-fixture.mjs" bash agave-run.sh <verified-2.2.20-binary> <absolute-output> <absolute-new-agave-sdk-check.mjs>`. Keep fresh output separate from preserved evidence.

- Kit 8.7.0 MIT: https://github.com/anza-xyz/kit and https://solana.com/docs/rpc/http/getmultipleaccounts
- Agave v4.5.2 Apache-2.0: https://github.com/anza-xyz/agave/releases/tag/v4.5.2 ; https://github.com/anza-xyz/agave/blob/v4.5.2/fs/src/dirs.rs ; old binary provenance in previous evidence.
- Cloudbreak v0.2.0 AGPL-3.0: https://github.com/solana-rpc/cloudbreak/tree/v0.2.0 ; https://github.com/solana-rpc/cloudbreak/blob/v0.2.0/.github/workflows/release.yml .
- Superbank v0.8.1 AGPL-3.0-only: https://github.com/solana-rpc/superbank/releases/tag/v0.8.1 ; https://github.com/solana-rpc/superbank/tree/v0.8.1/ddl/local ; archive SHA256 d166c753bc0416a8c95c0b35a67945860f0777e5ddca62a603e5dd9ac48b25da, verified.
- ClickHouse 26.1.2.11 Apache-2.0: https://packages.clickhouse.com/tgz/stable/clickhouse-common-static-26.1.2.11-amd64.tgz ; vendor .sha512 verified cdcb883b3ea3632434da3014bd8bca00a0ba1a5a50571fe14bddbf859ce31da3c43306e3bcee66185276cf8c05f4743730d2751dd6a86ac9ec6494d77f9cc0fb.

No user funds, signing, actual token generation, payment, secret access, public publication or submissions. Data is synthetic only. Full latest Agave, Cloudbreak and production rollout remain unresolved.
