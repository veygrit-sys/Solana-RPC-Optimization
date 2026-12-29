# Distinct-input planner follow-up — 2026-12-29 JST

Private research candidate. Parent at start: `2072ce5e32c83177a98c6438c15b787a7fd142a4`.
Baseline is the exact `research/verification/20261229-scale-sdk-native/index.mjs` from that head. No prior artifact overwritten. The public Solana Kit package is pinned to 8.7.0 (MIT); the Agave official release and local runtime boundary are recorded below. All inputs are synthetic.

## Algorithm and scope

- Distinct cardinality cannot decrease as more keys are read. The previous sample cutoff rejected when `4 * |S| > 3 * m`. The candidate rejects as soon as `|S| > floor(3*m/4)`; the two final decisions are identical. The same monotonicity applies to the full window map. Each allowed coalescing plan retains original indices and unique key order. The explicit known-unique and stock paths are unchanged.
- On 8,192 all-distinct keys sampling stops after 385 reads instead of 512 (24.8% fewer sampled key reads); this is **not** a 24.8% end-to-end speed improvement. A misleading sample is also bounded by early rejection of the full map.
- Regression: 48 tests passed (including finite exact decision parity, raw request/order, null, u64, errors, cancellation, history). The monotonicity argument above concerns the decision rule only, not a verified compiler refinement or a new Lean proof.
- A first paired HTTP run finished but failed its raw-total byte equality assertion: different decimal JSON-RPC ID lengths produced a 32-byte difference. No performance result retained from it. The corrected test asserts equality after subtracting request and response ID representation bytes; the raw counts remain in the JSON. No data exclusions.
- The stock/auto comparison uses one actual Kit client per worker, counterbalanced order, same frozen synthetic server, and full digest checks. The baseline stock execution is unchanged. The 12 observed samples are not sufficient to claim a universal p95 guarantee; the empirical p95 is the maximum observation. Per-mode RSS is not estimated from shared-process measurements.

## Reproduction

Use Node 24 (benchmark uses JSON.rawJSON). In a disposable local copy, bring unchanged `sdk.test.mjs`, `history.mjs`, `history.test.mjs`, `package.json`, and `package-lock.json` from the baseline sibling directory. Use the already installed, lockfile-pinned dependencies, or install with `npm ci --ignore-scripts` where free public package access is authorized. Do not run paid CI.
```sh
node --test sdk.test.mjs history.test.mjs planner.test.mjs
node planner-cost.mjs > fresh-planner-cost.json
node paired-bench.mjs > fresh-paired-result.json
```
Remove only an experiment's own old `paired-raw.jsonl` before reproducing; the harness appends each completed worker receipt. Raw per-worker data are embedded in the final result JSON as well.

## Latest Agave direct comparison — still blocked

Official stable release API reported v4.5.2 (2026-12-22 UTC) on 2026-12-29 JST; <https://api.github.com/repos/anza-xyz/agave/releases/latest>. Previously verified Linux x86_64 archive SHA256 `57705a1dc97306cdf5c43026c0b4baaa99c3b4601fc07c40dd42abc0f38a3933`; binary version 4.5.2 (src:cc3309b5), Apache-2.0. Prior v4.5.2 startup failed at io_uring_supported(); v3.1.11 same; previous native v2.2.20 benchmark is not v4.5.2 evidence.
```sh
python native-preflight.py
```
Observed EPERM from a minimal io_uring_setup, kernel setting 0, seccomp mode 2, soft/hard nofile 16384. Exit 2 means stop. No privileged configuration, workaround or third restart attempted. The probe cannot guarantee complete validator readiness even if it passes.

Next, on an authorized compatible free Linux x86_64 host, use the verified same-version official binary and synthetic disposable genesis fixture. Verify version from the native node getVersion, emit paired repetitions using direct official Kit RPC and the candidate unmodified with identical batch size/concurrency/commitment/fixture; compare output equality, p50/p95, RPC counts, bytes, CPU and separately isolated RSS. Include unique, mixed, missing accounts, payload sizes, cold and warm runs. Existing earlier native fixture/check are templates, not latest benchmark results. Keep default/knownUnique paths on evolving live slots. The strict coalescing path must establish the immutable view independently; minContextSlot or equal slot alone is insufficient. If immutable context cannot be established on the official node, leave that comparison open rather than changing semantics.

No application modification, external submission, public release, paid CI, real funds, user signing or public RPC.

## Measured result and acceptance

Paired local HTTP run (12 observations per mode and workload; 2 independent clients, all 6 permutations per client). Speedup = stock latency / candidate latency. P50/p95 >= 0.95 is a provisional aggregate non-inferiority gate, not a guarantee. An additional per-round paired-median >= 0.95 gate is not met for the large-payload distinct cohort.

| Workload | Old auto p50 / p95 | Candidate p50 / p95 | Candidate paired median | Calls stock / candidate | ID-normalized HTTP bytes stock / candidate |
| --- | ---: | ---: | ---: | ---: | ---: |
| 16,384 distinct, 128 B | 1.094 / 1.005 | 1.081 / 0.992 | 0.995 | 164 / 164 | 4,900,974 / 4,900,974 |
| 16,384 distinct, 1,024 B | 0.944 / 1.064 | 0.988 / 1.054 | 0.898 (FAIL) | 164 / 164 | 20,181,876 / 20,181,876 |
| 8,192 mixed, 301 distinct, 512 B | 24.977 / 8.288 | 25.599 / 7.092 | 25.201 | 82 / 4 | 5,695,707 / 209,471 |

All output digests match on all timed and warmup calls; the stock/default baseline remains unchanged. The samples support aggregate near-parity for the two tested distinct fixtures but do not demonstrate stable real-world non-inferiority. Large-payload paired median actually regressed relative to old auto (0.941 -> 0.898). Mixed p95 also regressed compared to the old auto while still beating stock. Do not promote this candidate as a general performance fix. Repeat on a controlled free host, increase repetitions, include random keys and load/GC/CPU measurements, bookend baseline and assess confidence intervals; preserve stock default for unknown/evolving state.

Separate planner microbenchmark on 8,192 distinct keys (12 alternating pairs, 2,000 plans per mode per pair) found 29.65 us vs 22.18 us independently aggregated medians; paired median improvement 1.31x. This microbenchmark overlapped the discarded first HTTP run on a shared host; report as indicative, not isolated measurements. Corrected HTTP run was executed without the microbenchmark.

Status: functional correctness PASS; aggregate synthetic p50/p95 gate PASS; robust paired latency gate FAIL, latest Agave native comparison BLOCKED. This directory is an experimental receipt, not replacement of the existing SDK, grant submission, or claim of completed performance milestone.
