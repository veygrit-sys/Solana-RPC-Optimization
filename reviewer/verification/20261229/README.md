# Reviewer execution receipt (2026-12-29 JST)

Base HEAD dd1e8fbd1876e2d41194a9ac0c5bc5d61bc1068c (26 local input blobs SHA checked against the private remote tree). No existing SDK or published result was replaced. Python 3.12.16, Node 24.24.0, official Kit 8.7.0, Lean 4.30.0; local Linux x86_64. All mode executed, followed by a second Lean execution after adding the stderr diagnostic check. Both exited 0. Cached npm ci --offline --ignore-scripts --no-audit --no-fund also executed separately in a disposable temporary directory, 47 packages, exit 0.

- Quick: 5,461 overlapping sequences, 28,640 comparisons, 0 mismatches, 10 bad replies rejected.
- Actual Kit demo: 3 input positions, exact equality, 3 -> 2 requested keys, unsafe auto rejected.
- Stable 45/45; candidate 48/48 (overlapping tests).
- Lean five model files compiled, three window theorems axiom audit in checks.log; no sorryAx.
- Actual candidate paired benchmark: three workloads, 12 observations/mode/cohort, fresh raw evidence. All output digests checked by original harness. p50 incumbent vs candidate ratio (stock / candidate): mixed 31.658x, small all-distinct 1.019x, large all-distinct 0.979x. p95 12.950x, 1.157x, 1.017x; paired median 27.421x, 1.019x, 1.010x. All provisional gates met in this run, but worst paired ratios in distinct cohorts 0.763 and 0.786; earlier large distinct paired median 0.898x failed, retained. No robust general guarantee; do not promote planner.
- Optional scale wrapper, macOS/Windows/WSL2, native latest Agave and full Cloudbreak not rerun. Previously preserved 32K benchmark is separate. No external submission, grant updates, paid CI, publication, native latest startup or actual funds.

all-receipt.json and lean-final-receipt.json are machine-generated step receipts. candidate-bench.json contains all raw observations including repeated workers, paired-raw.jsonl the worker-level checkpoints. checks.log preserves quick, demo, TAP, worker progress and final Lean compilation output. Timings are machine-dependent; execution PASS is not a performance guarantee.
