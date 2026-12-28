# SO004–SO006 · Fixed-view context projection and adaptive reuse (2026-12-28)

The same conditional identity as the paired NEO-P1 study is applied to deduplication within an immutable synthetic account view. Key = (view identity, account). View identity = (slot, branch, source) in the fixture only. Read complete synthetic bytes once, then apply each consumer's offset and length separately; distinguish absent account from a present empty slice. No real RPC transport, fork authentication or SDK calls. An actual application must authenticate a common canonical bank/view and relevant configuration; a slot or minContextSlot alone is insufficient, as shown in SO007. The code accepts only generated fixture inputs; no live adapter.

## Reproduce

Python 3.12.16, standard library, offline. From this directory run `python3 -B model.py` and `python3 -B bench.py`. Prior lab.py and SO001/002/007 regression commands/results in regression.log. Independently runnable with no dependency on another private repo.

960 exhaustive row combinations across slots, branches, sources, accounts and slices plus 10,000 seeded rows. 28,640 comparisons including capacities and block sizes, zero mismatches against direct independent slice construction. Account-only final-result reuse returned 324 wrong results on the exhaustive rows. Explicit null/empty and same-slot distinct-branch counterexamples included. Repeated configurations are not new independent input observations.

## Local performance

2,048 rows per cohort, 3 fresh subprocesses per algorithm, 21 timed runs each after warmup, rotated order, same input and ordered result. Capacity 64, block size 128, reuse only if at most half of block keys are distinct. Fixture generated outside timing. No delay artificially inserted. Direct and cached modes compute the identical local synthetic byte model. This test does not compare network RPC time, native Agave, official SDK performance or actual account sizes.

|Synthetic cohort|Fixed cache|Adaptive|Adaptive intrinsic evaluations|
|---|---:|---:|---:|
|8 frequently repeated keys|21.099x|8.208x|128 / 2,048|
|Unique keys|0.929x|0.961x|2,048 / 2,048|
|First 128 repeated, rest unique|0.999x|1.024x|1,928 / 2,048|

Ratios are baseline median / new median. The byte generator is deliberately small and the repetition cohort favorable, so the high ratios only describe this fixture. Unique cases still regress and 1.024x is inconclusive. Median, p95, peak worker RSS (14,336 KiB in all measured modes; includes interpreter and verification) and output digests in result.json. initial-bounded.json is the exploratory two-mode run before adaptive selection, held separate.

## Sources and applicability

Official getMultipleAccounts docs https://solana.com/developers/docs/rpc/http/getmultipleaccounts (request order, maximum 100 addresses, configuration, minimum-context slot). Agave pinned f38fae587587ac14bff370ee8dd7155e4ebfa56b, rpc/src/rpc.rs blob c79cfa49c37452de71fdb995cb0d80c9bf0ee401, Apache-2.0 LICENSE blob e83dc12de83cb606f2a9ee980b05f8ca763eec6f. Read-only source reference, no upstream code vendored. PROOF.md states a shared conditional induction proof; no native code refinement or Lean check in this session. Model scopes SO004/005/006 partial; SO007 and SO013–018 remain separate applicability checks. Do not claim new problems solved by simple reuse.

Next: use pinned official SDK's local request/response boundary, grouping at most 100 unique addresses per request, reconstruct exact order and duplicates; reject missing response, stale slot, unknown bank/fork and mixed configuration; verify trust model and native performance vs stock batching on identical fixed snapshots. Preserve SO001–003 recovery sequence and separate RPC call-count evaluation, no real traffic or deployment.

## Fixed-view batching boundary

`python3 -B batch_plan.py` checks an independently runnable offline planner and response assembler with a 100-key limit, positional values, exact synthetic view identity, response IDs, completeness, duplicate agreement and null preservation. 5,461 exhaustive sequences (same input family as lab.py, do not add as unique research conditions), three 2,048-row cohorts, ten deliberately inconsistent reply variants rejected. For ordinary 100-address chunks vs deduplicated chunks: 21→1 with 8 distinct keys, 21→4 with 301 distinct keys, 21→21 with all unique keys. These are computed request counts, not network measurements. The model trusts the request plan and the ordering of values within each response, as in the documented positional contract. A real server could return wrong values with the correct length and slot; this model cannot establish bank identity or detect such a response without further evidence. The actual SDK transport is the next step, not complete.
