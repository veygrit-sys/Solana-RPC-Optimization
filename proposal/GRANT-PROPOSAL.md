# Draft grant proposal

## Project
Fixed-view Solana RPC request coalescing and exact response reconstruction

Target program: [Solana Foundation standard grant (public-good tooling proposal)](https://solana.org/grants-funding)

Proposed request: **USD 30,000**. One independent researcher in Japan. All amounts are tentative labor estimates at 100 USD/hour; no grant terms, expenses or approval are implied.

## Problem and public benefit
An SDK-compatible public-good research harness for fixed-view batch planning, positional reconstruction, null/empty distinction, and gap-safe recovery. Solana-specific constraints include the 100-address RPC limit and view identity across slots and forks. Intended deliverables are reusable reproducible research tools, comparative evidence and documentation for the ecosystem. Public release under compatible terms is a future approval-dependent deliverable.

## Prior evidence
| Evidence | Result | Scope |
|---|---|---|
| Original deduplication | 5,461 sequences, zero disagreement | synthetic |
| Fixed-view projection | 28,640 comparisons, zero disagreement; 324 wrong account-only results | synthetic, repeated configurations |
| Batch planning | 21→1 / 21→4 / 21→21 requests depending on distinct keys; 10 inconsistent responses rejected | computed counts only; exact positional contract |
| Adaptive projection | 8.208x repeated, 0.961x unique, 1.024x mixed | original CPU-only timings; unchanged peak RSS |
| Recovery and slot obligations | 13,970 resume conditions, 4,665 slot conditions; Lean Frontier/Slot logs retained | model-only, no real RPC |

## Milestones and budget
| Milestone | Hours | Amount | Acceptance deliverable |
|---|---:|---:|---|
| M1: RPC contract | 65 | 6,500 | Pin SDK and Agave; document fixed view, ordering, 100-address chunking, null semantics and representative read-only workload corpus. |
| M2: Adapter | 95 | 9,500 | Implement local SDK request/response adapter; establish exact order, duplicates and failure behavior; include adverse cohorts. |
| M3: Verification | 90 | 9,000 | Run equal-semantics comparisons, count requests and bytes, measure p50/p95/RSS and validate view/fork assumptions and Lean obligations. |
| M4: Community deliverables | 50 | 5,000 | Reproduction, bilingual report, integration docs and free-use release plan subject to rights and approval. |
| **Total** | **300** | **30,000** | |

## Risks and controls
- All samples are synthetic, with an immutable trusted view. Slot or minContextSlot alone cannot authenticate a common bank or fork.
- The 21→1 count is a computed planning improvement under high duplicate frequency. It does not measure network latency, bandwidth or official SDK speed. Unique workloads show no call savings and local timing degradation.
- Native Agave and SDK comparisons, authenticated fixed-view semantics, durable recovery, actual data testing and proof-to-implementation refinement remain open.

No overlapping funded hours across proposals. Scope, rate, applicant eligibility, rights, sponsor review and application visibility must be resolved before any submission. Internal funding target only. See ROADMAP.md for work sequencing.
