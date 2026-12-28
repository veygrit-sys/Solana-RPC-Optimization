# Native and SQL-layer comparison + adaptive bypass — 2026-12-29 JST

R2-01 / R2-02 / R2-03 / R2-06 / R2-09 / R2-10, incremental evidence after the earlier official Kit synthetic-loopback comparison. Preserve unfavorable trials. Not a claim of universal production acceleration, verified independent research problems, or grant award.

## 1. Adaptive planner: reduce the unique-input cost

`adaptive.mjs` applies deduplication only if at least 25% of keys repeat. For other inputs it returns the original array and original ordered RPC output without allocating a reconstruction map or copying the output. `adaptive-fast.mjs` adds a bounded, evenly spaced 512-key probe on long inputs: if more than 384 sampled keys differ, it bypasses the full scan. False negatives only miss reuse, not correctness; full threshold still applies before dedup. Unknown immutable-view precondition is rejected for adaptive modes. Stock reads are used unchanged when bypassed. Never merge different view/config values; a real provider's slot alone is not evidence of a common bank.

Planner-only 2,048-unique microbenchmark (9 paired samples, 5,000 calls per sample): initial adaptive 75.833 us, fast adaptive 18.507 us, **4.10x** or 75.6% reduction of planning cost. This excludes network/SDK. Actual Kit loopback 21-pair median paired speed ratios in fast mode: 0.99x unique 128B, 0.99x unique 1024B, 1.04x clustered; repeated 26.28x and mixed 6.84x. Marginal p50 and p95 still vary; 128B unique separate p50 56.22 vs 61.46 ms and p95 68.04 vs 97.37 ms. Thus the extra map/reconstruction and most of the planning overhead are removed, but a universal tail/median non-regression gate is **not** met. Initial independent-worker results and initial paired loops are also retained. No cherry-picking.

## 2. Actual official Agave test validator

Verified official Agave 2.2.20 Linux x86_64 release. More recent 4.5.2 and 3.1.11 release binaries were downloaded and verified, but startup failed due to unavailable io_uring; see environment-attempts.md. 2.2.20 ready on loopback, actual official SDK Kit 8.7.0 and RPC server, read-only synthetic genesis with 4,096 possible account addresses (3,510 populated, 586 missing); 2,048 ordered reads in each case. No real funds, signing request, transactions or public RPC. Four concurrent batches, nine alternating pairs, HTTP body counts separately in an untimed round. Exact returned full metadata digest and independent fixture oracle checked on all runs. Genesis account state unchanged across measured slots in local test setup; no claim that a slot alone establishes view identity. Version is not latest or production throughput.

| Workload | stock median ms | adaptive median ms | ratio of medians | median paired ratio | calls | body reduction |
|---|---:|---:|---:|---:|---|---:|
| repeat-8 | 60.43 | 2.35 | 25.67x | 25.67x | 11 → 1 | 99.2% |
| mixed-301 | 83.67 | 12.55 | 6.67x | 6.06x | 21 → 4 | 85.3% |
| unique-2048 | 87.48 | 91.05 | 0.96x | 0.92x | 21 → 21 | 0.0% |
| repeat-8-large | 172.34 | 2.77 | 62.13x | 55.81x | 11 → 1 | 99.2% |
| unique-2048-large | 259.33 | 244.74 | 1.06x | 0.95x | 21 → 21 | 0.0% |

### Fast adaptive variant, fresh validator and same fixture

| Workload | stock median ms | fast median ms | ratio of medians | median paired ratio |
|---|---:|---:|---:|---:|
| repeat-8 | 53.25 | 2.68 | 19.89x | 21.75x |
| mixed-301 | 115.83 | 17.00 | 6.81x | 5.85x |
| unique-2048 | 91.94 | 106.12 | 0.87x | 1.01x |
| repeat-8-large | 142.75 | 2.51 | 56.85x | 56.85x |
| unique-2048-large | 215.06 | 225.86 | 0.95x | 0.95x |

Two independent runs, not a direct head-to-head speed ratio between adaptive versions because different fresh process/node and timing noise. Unique 128B median paired speed 1.01x in fast run but ratio of independent medians 0.87x; unique 1024B paired ratio 0.95x. No unconditional non-regression demonstrated. Actual client RSS shared peak per benchmark, not compared per mode or server RSS. Body byte counts are measured JSON only, not headers/TLS/compression.

## 3. Cloudbreak account lookup: upstream SQL-level comparison

Exact raw/non-jsonParsed `getMultipleAccounts.sql` source blob db5057c6760c1774272b744b6dd0e756b312e874 at e4d8bc08f74ac576af782337a0d07f6ef573e674. Only documented literal bindings substituted. PGlite 0.6.4 executes genuine PostgreSQL 19 WASM. Two simplified indexed synthetic tables with snapshot + live versions, newer tombstones, future versions, bound slot 40; original query already deduplicates *within* each batch. Stock standard 100-key chunks vs adaptive reuse across chunks; independently checked full ordered reconstructed fields. 9 alternating measurements per variant. This is upstream query evaluation, not native Cloudbreak Rust API, PostgreSQL 16 production partitioning/indexer, network or full application comparison.

## 4. Superbank status history: upstream SQL-level comparison

Exact source signature SQL template in `crates/superbank-rpc/src/clickhouse/signatures.rs` blob 93323270f3dce6d49bd1ec15b5dbea6dd2d6b7f4 and local signature materialized-view DDL blob e2555ff70fab6d893433661ac48df531c5904624 at 0a74e7d55c24798f21e661bbf1b43643098845c0. Genuine embedded ClickHouse 26.11.1.1 via chdb 4.6.0; source-compatible local minimal transactions table and actual upstream view DDL; exact TCP query template, source-derived bucket filter, 256-key client chunks. Synthetic 64-byte identifiers (not signed transactions), latest slot/index ties, failure/null/missing checked against independent oracle. 9 alternating samples. Original Superbank server binary, distributed cache, head cache, full history ingestion, address pagination, and HTTP are **not** included; do not label as full server performance.

| SQL layer | distinct/2048 | stock p50 ms | adaptive p50 ms | ratio | SQL calls |
|---|---:|---:|---:|---:|---|
| Cloudbreak | 8 | 43.56 | 2.44 | 17.83x | 21 → 1 |
| Cloudbreak | 301 | 137.82 | 20.10 | 6.86x | 21 → 4 |
| Cloudbreak | 2048 | 104.82 | 117.62 | 0.89x | 21 → 21 |
| Superbank | 8 | 404.46 | 24.89 | 16.25x | 8 → 1 |
| Superbank | 301 | 1067.57 | 211.52 | 5.05x | 8 → 2 |
| Superbank | 2048 | 1044.03 | 865.23 | 1.21x | 8 → 8 |

Both use shared process peak RSS only (reported in their JSON), not comparative per-mode memory. SQL bytes reflect local query text, not external HTTP transfer. Different engines and workloads are not comparable to each other. Unique-input Cloudbreak 0.89x is a retained regression; Superbank 1.21x with unchanged calls is uncertain, not evidence of a new algorithm speedup. Fast sampling variant not used in these SQL-layer timing runs.

## 5. Lean formal verification

Lean 4.30.0 compiles both Adaptive.lean and AdaptiveFast.lean with four theorems each: requested key coverage, ordered output equality for arbitrary finite inputs and a total immutable lookup, absence of missing reconstruction entries, length preservation. Standard axiom audit in lean-result.json / lean-fast-result.json, no sorryAx. Existing finite reference checks and new actual executable JS/Lean correspondence: 21,845 original cases and 21,849 fast cases (four 2,048-row conditions added; overlapping conditions not added as independent research problems). Both zero mismatches. 22 SDK boundary checks per version pass. Existing root lab 5,461 cases and guard 96+10 checks pass. Proof is at abstract immutable lookup/list level, with bounded implementation correspondence, not formal proof of JavaScript runtime, RPC server, actual bank identity, read completeness or compiler. Null values modeled separately from missing map entry.

## Reproduction / source pins

Node 24, Python 3.12, Lean 4.30.0:
```sh
npm ci --ignore-scripts --no-audit --no-fund
node adaptive-bench.mjs test
node adaptive-bench.mjs > fresh-adaptive.json
node adaptive-bench.mjs paired > fresh-paired.json
node fast-bench.mjs paired > fresh-fast-paired.json
node planner-cost.mjs
LEAN_BIN=/absolute/path/to/lean node refinement.mjs
LEAN_BIN=/absolute/path/to/lean node refinement-fast.mjs
```
For Agave download [official release v2.2.20](https://github.com/anza-xyz/agave/releases/tag/v2.2.20), verify release archive sha256 in environment-attempts.md, extract binary and run `bash agave-run.sh /absolute/path/to/solana-test-validator fresh-agave.json` and `bash agave-run.sh /absolute/path/to/solana-test-validator fresh-agave-fast.json agave-fast-bench.mjs`. Requires localhost free port 18899 and ephemeral fixture directory; cleans up child process and its temporary ledger. Do not use a public RPC or wallet. 
For the pinned upstream source files (AGPL-3.0), obtain public raw contents separately, not vendored:
- https://github.com/solana-rpc/cloudbreak/blob/e4d8bc08f74ac576af782337a0d07f6ef573e674/crates/api/src/db/getMultipleAccounts.sql — execute `node cloudbreak-bench.mjs /path/to/getMultipleAccounts.sql`.
- https://github.com/solana-rpc/superbank/blob/0a74e7d55c24798f21e661bbf1b43643098845c0/crates/superbank-rpc/src/clickhouse/signatures.rs
- https://github.com/solana-rpc/superbank/blob/0a74e7d55c24798f21e661bbf1b43643098845c0/ddl/local/signatures.sql — in a disposable Python environment use chdb==4.6.0 and chdb-core==26.11.1 plus required pandas/pyarrow; `python3 superbank-bench.py /path/to/signatures.rs /path/to/signatures.sql` (both file names supplied separately). Scripts verify exact Git blob hashes. PGlite and chdb Apache-2.0, Kit MIT; official SQL AGPL-3.0 only read/executed locally, no upstream source files uploaded. Version/package integrity lock retained.

Official migration roadmap: https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal ; Agave source and releases https://github.com/anza-xyz/agave ; Cloudbreak/Superbank official repositories linked above. Prior evidence: veygrit-sys/Solana-Systems-Research@7a11f6993274c8244adc3c8cba929fc88c76f995, research/verification/20261229-official-kit-comparison. New results supplement, not overwrite earlier historical results. No external application, charged CI or publication. Next: current Agave on io_uring-capable local host; full Cloudbreak PostgreSQL 16 and Superbank native service baseline; cold and p95 non-regression plus formal real-view/coverage boundary.
