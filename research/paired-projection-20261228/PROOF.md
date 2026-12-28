# Conditional identity for two-stage evaluation

Let a row be (k,c), with immutable intrinsic key k and observation context c.
Assume a deterministic total function F from keys to immutable facts, and a deterministic total projection G from (fact, context) to the full contracted observation. The direct observation at row i is G(F(k_i), c_i). The bounded implementation retains at most C entries for C > 0.

Invariant before row i: for every entry (a,b) in the batch-local cache, b=F(a), and the output prefix equals the direct prefix. Initially both collections are empty. On a hit the invariant supplies F(k_i). On a miss evaluating F(k_i) supplies it; eviction only removes an invariant-satisfying pair and insertion creates another. Applying G with *this* row's c_i yields the direct observation. This restores the invariant for i+1. Induction over finite input rows gives equality of the complete ordered result, including duplicates. Capacity zero calls direct. Partitioning into consecutive blocks and concatenating their independently equal outputs proves the adaptive version for any block-size or selector that does not reorder rows.

Cost bound: one F evaluation per miss, never more than the number of rows, at most C cache entries, plus the output list. This is an entry count, not a bound on bytes, temporary allocations, or elapsed time. Adaptive selection also materializes a local block and its distinct-key set. No runtime improvement follows from the identity alone.

The assumptions fail if mutable state, an omitted intrinsic parameter, or a nondeterministic failure affects F; equality of a partial cache key is insufficient. G must include all observations within the claimed scope. This text is a mathematical induction argument, not a machine-checked Lean theorem or a native implementation refinement. One shared lemma, two restricted domain interpretations; do not count it twice as novel.
