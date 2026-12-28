# RPC 2.0 migration research — priority plan (2026-12-28 JST)

## Scope and official motivation
Target Solana Foundation standard public-good grant, USD 30,000 proposed (not an award, valuation, or confirmed RFP). Official criteria: https://solana.org/grants-funding . Official roadmap: https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal (December 2026, in development; 31 reads planned to move; Cloudbreak account state / Superbank ledger history; Agave remains for live methods; release date and public endpoints unconfirmed). Method contract source: https://github.com/solana-rpc/specs . Pin exact commits and verify license texts before importing OSS; official roadmap identifies Cloudbreak/Superbank as AGPL-3.0. This is an original local model, not their code. No individual RFP acceptance verified.

## Priority order (10 work packages, not additional research questions)
| ID | Work | Acceptance evidence | Existing candidate relation |
|---|---|---|---|
| R2-01 | RPC 2.0 read optimization | compare exact same outputs to pinned real local backend, end-to-end | SO004–006, SO010–012 |
| R2-02 | Cloudbreak lookup/index | full vs partial coverage, PostgreSQL query plan, same input and indexing cost | map to original IDs after direct review |
| R2-03 | Superbank history lookup | exact order, pages, head-cache gap, ClickHouse local baseline | SO001–003 related; review |
| R2-04 | migration semantic equivalence | pinned spec method-by-method, Lean assumptions and implementation refinement | SO007–012 related |
| R2-05 | ambiguous missing/zero | reject false absence, error vs null, stale/fork mismatch; independently justify coverage | SO019, SO049, SO139 related; not solved |
| R2-06 | requests and response bytes | count actual serialized bytes and calls, fair batching baselines | SO004–006, SO010–012 |
| R2-07 | commitment/slot-aware caching | same bank/fork identity; rollback, invalidation, no stale data | SO007–009, SO013–015 related |
| R2-08 | cross-provider consistency and failure | fault injection, unknown rather than false success, no chain trust claims | SO001–003, SO019–021 related |
| R2-09 | memory/cost | cold/warm/mixed/unique/duplicate native benchmarks including index initialization | map after review |
| R2-10 | migration compatibility harness | offline reproducible CLI, exact spec version, method coverage, release checklist | integrate above; no double count |

Dependencies: R2-05 and R2-04 semantic correctness are gates for R2-01/02/03/06/07/08/09; R2-10 packages verified evidence. Start with locally executable missing/zero case then prioritize the preceding research sequence as gates allow. Reuse existing fixed-view batching and recovery; do not label a method conversion equivalent solely because of a shared model. Retain original candidate ledger and adverse evidence. Do not generate speculative additional questions merely to increase counts.

## Experimental gates and targets
Minimum/challenge (not achieved): read throughput 1.5x/5x; whole-process peak RSS reduction 20%/50%; serialized bytes reduction 30%/70%; round trips reduction 30%/80%; defined compatibility tests 100% pass. Record exact method/commitment, dataset, data/index scope, version/commit/license, CPU, repeated p50/p95/all trials/RSS, cold/warm, duplicate/mixed/unique and adverse cases. Compare like-for-like native optimized baseline, no exclusion of loss cases. Lean compile and axiom audit plus proof-to-code correspondence are separate gates. Do not claim speedup based on call counts or synthetic timings alone. Local trusted fixture metadata cannot be inferred from a JSON-RPC slot or provider self-report.

## First evidence: R2-05, bounded partial
Run `python3 rpc2_guard.py` and existing `python3 lab.py` (Python 3.12.16, standard library). 96 fixture cases plus 10 boundary assertions, zero discrepancies against model oracle; 92 fixture cases unknown; two healthy same-view excluded-existing scenarios would naively look absent/zero. Original lab 5,461 sequences, zero discrepancies. These are synthetic conditions, not 106 research questions or a live/native comparison. Model accepts observed nonempty data/positive balance only as observations, not authenticated truth. Complete coverage and matching view are assumed trusted metadata; proving/acquiring them in real Cloudbreak is open. Lean and whole-system performance not tested. Next: pin public method spec and backend revisions; compare error/null/zero semantics for full and partial indices in local fixtures, then demonstrate independently justified coverage and Lean refinement. Preserve unknown instead of reporting a missing deposit or zero balance.

## Funding work packages
M1 Spec + baseline 50h / $5,000; M2 adapter/index optimization 100h / $10,000; M3 verification and comparison 80h / $8,000; M4 compatibility toolkit, docs and bilingual report 70h / $7,000. Total 300h / $30,000 proposed at $100/h, 3–4 months after a possible award; no duplication of funded hours. Acceptance and hours negotiable, subject to eligibility, rights and sponsor agreement. Output intended as reusable public-good tooling; any actual release requires user approval, compatible licenses and separate review.

## Continuation
Existing hourly research rotation only; do not modify BNB hackathon automation or create a new task. Review latest HEAD, AGENTS and prior evidence, choose one executable unmet gate per allocated Solana turn, record ID and source, repeat lab and relevant tests, update only verified differences on private repos; read back. Transfer verified results to Solana-RPC-Optimization with exact source commit and path; preserve original publications. No paid CI, actual funds, signing, token issuance, secrets, live RPC load tests, deployment, publication or external submission. Free local synthetic or already permitted public read-only materials only.

## Evidence provenance
Source: veygrit-sys/Solana-Systems-Research@741edc35f51a627ca5d54beaad606832d265f07c (rpc2_guard.py, RPC2-ROADMAP.md).
