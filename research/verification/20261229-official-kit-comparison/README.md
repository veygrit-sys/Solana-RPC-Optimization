# Official Solana Kit client comparison — 2026-12-29 JST

R2-01 / R2-06 / R2-09 / R2-10, partial evidence. This is the first comparison here that executes the official recommended JavaScript SDK instead of modeling its wire cost. Both arms use identical `@solana/kit@8.7.0` and the same real localhost HTTP transport, synthetic immutable account database, exact ordered output, 100-address limit, commitment, and concurrency. Stock = normal 100-address chunks; dedup = first-occurrence unique keys then original order and multiplicity restoration, based on the existing R2-06 plan. The server is **not** official Agave, Cloudbreak or Superbank; no chain/provider latency, native storage performance or production security claim.

## Reproduce

Node v24.24.0 (requires >=20.18.0 for Kit, but this harness also uses JSON.rawJSON: use Node 24), Python 3.12.16:
```sh
npm ci --ignore-scripts --no-audit --no-fund
node bench.mjs test
node boundary.mjs ../../../rpc2_guard.py
node bench.mjs > fresh-result.json
```
Run from this directory in the repository; the Python guard is the existing root file. No remote RPC, signing, secrets, real funds, publication, or CI. The only HTTP server binds to 127.0.0.1 with an ephemeral port. The dependency install fetches public OSS packages only; no scripts; all 47 locked resolved dependencies report MIT, exact integrity hashes in the lock. No package contents are vendored. Original historical measurements remain unchanged.

## Results

72 fresh worker processes, 504 timed observations; 2,048 ordered keys per workload, three warm-ups and seven observations in each worker, three workers per combination; alternating mode order; both request/response serialization and transport, reconstruction and full ordered result included, fixture building and correctness digest outside timing. All 12 workload/concurrency comparisons produced identical result hashes. Exact uint64, null, empty bytes, owner, executable, rentEpoch, space, and positional order included. Loopback without TLS/compression; actual serialized JSON request+response body bytes, not TCP/IP/HTTP headers. Median and p95 elapsed, process CPU and peak RSS, all individual trials in result.json. RSS includes the official client and synthetic server in the same worker process, fixture database, JIT, warmups, and regression digests; it is not server-only RSS. No cold-start timing or independent node performance. In parallel mode stock Kit itself coalesces some identical concurrent requests; observed real HTTP call counts account for it.

| 2,048 keys | concurrency | stock p50 ms | dedup p50 ms | speed ratio | calls | JSON bytes reduction | median peak RSS reduction |
|---|---:|---:|---:|---:|---|---:|---:|
| repeat-8 | 1 | 83.47 | 3.02 | 27.60x | 21 → 1 | 99.6% | 24.7% |
| repeat-8 | 4 | 39.43 | 3.13 | 12.61x | 11 → 1 | 99.2% | 24.6% |
| mixed-301 | 1 | 90.69 | 16.84 | 5.38x | 21 → 4 | 85.3% | 29.5% |
| mixed-301 | 4 | 81.48 | 11.89 | 6.85x | 21 → 4 | 85.3% | 41.3% |
| unique-2048 | 1 | 78.40 | 89.95 | 0.87x | 21 → 21 | 0.0% | -17.3% |
| unique-2048 | 4 | 75.12 | 84.92 | 0.88x | 21 → 21 | 0.0% | -2.1% |
| repeat-8-large | 1 | 215.81 | 3.59 | 60.16x | 21 → 1 | 99.6% | 57.6% |
| repeat-8-large | 4 | 115.59 | 3.49 | 33.14x | 11 → 1 | 99.2% | 57.1% |
| unique-2048-large | 1 | 253.18 | 211.75 | 1.20x | 21 → 21 | 0.0% | 3.5% |
| unique-2048-large | 4 | 216.60 | 198.18 | 1.09x | 21 → 21 | 0.0% | -8.7% |
| clustered | 1 | 83.68 | 76.15 | 1.10x | 21 → 20 | 5.4% | -8.6% |
| clustered | 4 | 91.73 | 68.66 | 1.34x | 21 → 20 | 5.4% | 4.7% |

Negative results retained: unique 128-byte data regressed (0.87x/0.88x, larger RSS, p95 regressions); unique large data has no call or byte gain, measured timing movement is not a proven algorithmic improvement. Clustered input provides only modest gains and may worsen p95/RSS. No universal speed or memory improvement. Highly repeated keys are intentionally favorable; max 60.16x is not representative of random production traffic. Mixed 301-key 128B workload achieves 5.38x sequential and 6.85x concurrency-four in this fixture. A proposed next refinement is a tested uniqueness-aware bypass, not implemented here.

## Compatibility / safety

22 checks pass: cardinality boundaries, duplicate order, null versus zero/empty, uint64 maximum, stale slot, truncated/overlong result, explicit JSON-RPC failure, rejection when trusted frozen view is absent. In a separate actual SDK round-trip test, 64 account/balance cases pass the unchanged Python guard oracle; two excluded existing accounts correctly remain unknown instead of being interpreted as absent or zero. Four signature-status observations demonstrate missing head/history coverage is observationally ambiguous. These are synthetic cases and **not** new independent research problems. SDK faithfully exposes what the fixture server supplies; this is not a claim that the SDK is defective. The client does not authenticate same bank/fork identity from the RPC slot. Trusted frozen view and coverage are supplied by the fixture only; no security guarantee for an untrusted RPC provider. Different commitments, views, encodings and slices must not be merged; each run here has one configuration. No new Lean proof.

## Official code / sources

- Recommended SDK: https://solana.com/developers/docs/clients/official/javascript ; package source https://github.com/anza-xyz/kit ; exact @solana/kit 8.7.0 npm digest `sha512-Oe8FbxrdxZIudY+Ofl0aAlMyssURKqMlP2YgS/jrNGC04lsFJkwBAXnjnQoP65vFYOPeLtxZ3808tHCCJ+meWQ==` (MIT, installed package LICENSE inspected).
- https://solana.com/developers/docs/rpc/http/getmultipleaccounts ; https://solana.com/docs/rpc/http/getbalance ; https://solana.com/docs/rpc/http/getaccountinfo ; https://solana.com/docs/rpc/http/getsignaturestatuses .
- Pinned read-only [Agave RPC source](https://github.com/anza-xyz/agave/blob/f38fae587587ac14bff370ee8dd7155e4ebfa56b/rpc/src/rpc.rs#L554) (Apache-2.0). Code selects a bank per call, then evaluates each pubkey; minimum-slot check is only a lower bound (L288). This supports the conditional batch-planning comparison, not a cross-request bank identity proof.
- RPC 2.0 roadmap https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal : Cloudbreak account-state and Superbank history are separate native comparisons; no server binaries or Rust compiler available in this local execution. Earlier public source pins retained; AGPL-3.0 upstream code not copied.
- Existing research: veygrit-sys/Solana-Systems-Research@11457717e700dc1b18f09a67d8b6a1ca48d1b83c, research/verification/20261229-0250-rpc2-dedup-batches/check.py and root rpc2_guard.py (blob 765c713c57e74330e4a91894805d28ede67b3295). Both source and submission repo lab.py re-executed from matching blob feeeaf3098b7a86f91d46268962aafdf5f2a051c: 5,461 cases, zero mismatches. Existing guard 96 + 10 checks passed separately.
- No paid CI or external application. Next: compare pinned local Agave and RPC 2.0 native backends on identical indexed snapshots; include cold/unique/rollback inputs, compressed wire bytes and independent client/server RSS. Do not promote synthetic results to production claims.
