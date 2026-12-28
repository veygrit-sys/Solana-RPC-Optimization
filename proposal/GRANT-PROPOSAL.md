# Draft grant proposal

## Project
Solana RPC 2.0 migration: safe read optimization and compatibility verification

Target program: [Solana Foundation standard grant (public-good tooling proposal)](https://solana.org/grants-funding)

Proposed request: **USD 30,000**. One independent researcher in Japan. All amounts are tentative labor estimates at 100 USD/hour; no grant terms, expenses or approval are implied.

## Problem and public benefit
An SDK-compatible public-good research harness for fixed-view batch planning, positional reconstruction, null/empty distinction, and gap-safe recovery. Solana-specific constraints include the 100-address RPC limit and view identity across slots and forks. Intended deliverables are reusable reproducible research tools, comparative evidence and documentation for the ecosystem. Public release under compatible terms is a future approval-dependent deliverable.

The December 2026 [official RPC 2.0 roadmap](https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal) plans to move 31 read methods from Agave to separate services. We propose a local, reproducible conformance and optimization toolkit for Cloudbreak and Superbank, with exact request/response semantics, explicit unknown states for incomplete indices, and fair native comparisons. The roadmap is not yet a shipped release or a verified designated RFP. Public-good release is subject to approval and license compatibility.

## Prior evidence
| Evidence | Result | Scope |
|---|---|---|
| Original deduplication | 5,461 sequences, zero disagreement | synthetic |
| Fixed-view projection | 28,640 comparisons, zero disagreement; 324 wrong account-only results | synthetic, repeated configurations |
| Batch planning | 21→1 / 21→4 / 21→21 requests depending on distinct keys; 10 inconsistent responses rejected | computed counts only; exact positional contract |
| Adaptive projection | 8.208x repeated, 0.961x unique, 1.024x mixed | original CPU-only timings; unchanged peak RSS |
| Recovery and slot obligations | 13,970 resume conditions, 4,665 slot conditions; Lean Frontier/Slot logs retained | model-only, no real RPC |

Additional bounded evidence: `python3 rpc2_guard.py` passed 96 synthetic fixture conditions and 10 boundary assertions; two false-missing scenarios illustrate why exclusion and genuine zero cannot be conflated. No live measurements or new Lean proof. See [RPC2-ROADMAP.md](../RPC2-ROADMAP.md).

## Milestones and budget
| Milestone | Hours | Amount | Acceptance deliverable |
|---|---:|---:|---|
| M1: RPC 2.0 contract | 50 | 5,000 | Pin official specs and implementations; baseline and coverage fixtures. |
| M2: Migration adapter | 100 | 10,000 | Local Cloudbreak/Superbank compatibility and index/read optimization. |
| M3: Verification | 80 | 8,000 | Equal-semantics native benchmark, failure cases, Lean obligations and refinement. |
| M4: Community deliverables | 70 | 7,000 | Compatibility toolkit, bilingual report, reproducibility and release plan. |
| **Total** | **300** | **30,000** | |

## Risks and controls
- Coverage and view identity in the new model are trusted fixture metadata, not automatically authenticated by RPC responses. Real implementation integration, AGPL-3.0 license review, and official conformance remain pending.
- All samples are synthetic, with an immutable trusted view. Slot or minContextSlot alone cannot authenticate a common bank or fork.
- The 21→1 count is a computed planning improvement under high duplicate frequency. It does not measure network latency, bandwidth or official SDK speed. Unique workloads show no call savings and local timing degradation.
- Native Agave and SDK comparisons, authenticated fixed-view semantics, durable recovery, actual data testing and proof-to-implementation refinement remain open.

No overlapping funded hours across proposals. Scope, rate, applicant eligibility, rights, sponsor review and application visibility must be resolved before any submission. Internal funding target only. See ROADMAP.md for work sequencing.

### RPC 2.0 progress evidence (28 December 2026 JST)

The independent fixture passed 30,720 bounded comparisons. Coverage of the true bank, actual Cloudbreak behavior, Lean refinement and native performance remain acceptance work. USD 30,000 remains the proposed total. [Evidence and source revision](../research/verification/20261228-1550-rpc2-partition-coverage/README.md).

### R2-02 / R2-07 evidence update

A same-index SQLite comparison validates the bounded historical-account lookup against an independent reference. The experiment records the RSS and unchanged output-byte limits. Cloudbreak/PostgreSQL and native acceptance targets remain milestones. [Evidence](../research/verification/20261228-1650-rpc2-indexed-as-of/README.md).

### R2-06 incremental evidence

A same-view model measured JSON payload and method-call counts over equal decoded results. HTTP overhead, native runtime and Lean refinement remain acceptance gaps. [Evidence](../research/verification/20261228-1750-rpc2-same-view-json-batching/README.md).
