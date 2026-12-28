# Solana RPC 2.0 migration: safe read optimization and compatibility verification

An SDK-compatible public-good research harness for fixed-view batch planning, positional reconstruction, null/empty distinction, and gap-safe recovery. Solana-specific constraints include the 100-address RPC limit and view identity across slots and forks.

## Review status
Private research package for internal review before any grant application. All existing results are preliminary and scoped to the specified inputs. No grant award, open-source release or production integration is represented. No paid CI, real funds, signing, deployment or external application. The applicant is an independent researcher based in Japan; sponsor eligibility, identity, terms and release rights require confirmation before submission.

## Evidence at a glance

| Evidence | Result | Scope |
|---|---|---|
| Original deduplication | 5,461 sequences, zero disagreement | synthetic |
| Fixed-view projection | 28,640 comparisons, zero disagreement; 324 wrong account-only results | synthetic, repeated configurations |
| Batch planning | 21→1 / 21→4 / 21→21 requests depending on distinct keys; 10 inconsistent responses rejected | computed counts only; exact positional contract |
| Adaptive projection | 8.208x repeated, 0.961x unique, 1.024x mixed | original CPU-only timings; unchanged peak RSS |
| Recovery and slot obligations | 13,970 resume conditions, 4,665 slot conditions; Lean Frontier/Slot logs retained | model-only, no real RPC |

## Start here

- [Five-minute reproduction](Resume.md)
- [Grant proposal](proposal/GRANT-PROPOSAL.md)
- [Research plan](ROADMAP.md)
- [Limits](LIMITATIONS.md)
- [Sources and provenance](SOURCES.md)
- [Migration validation](VERIFICATION.md)

- [Fixed-view model and batch planner](research/paired-projection-20261228/README.md)
- [Gap-safe recovery](research/reviews/SO001.md)
- [Slot check and its counterexample](research/reviews/SO007.md)
- [English research report](papers/Solana_RPC_EN.pdf) · [Japanese research report](papers/Solana_RPC_JA.pdf) · [LaTeX EN](papers/Solana_RPC_EN.tex) · [LaTeX JA](papers/Solana_RPC_JA.tex)

## Current priority (2026-12-28)
[RPC 2.0 roadmap and research evidence](RPC2-ROADMAP.md) supersedes the original narrow optimization scope; original results remain valid only for their stated fixtures. `python3 rpc2_guard.py` checks ambiguous missing/zero handling. 96 synthetic cases + 10 boundary checks; no native performance or Lean claim for this new model.

### RPC 2.0 semantic gate (28 December 2026 JST)

R2-05/R2-07: 30,720 synthetic comparisons on a trusted, fixed bank view, including ambiguous zero, null, and an error with an independently complete partition manifest. This is partial semantic evidence. Official runtime, Lean refinement and native performance are still open. [Reproduction and fixed provenance](research/verification/20261228-1550-rpc2-partition-coverage/README.md).

### R2-02 / R2-07 fixed-view indexed lookup

A synthetic SQLite comparison preserves the newest tombstone. The full-output benchmark and negative cases are documented in [the source-pinned evidence](research/verification/20261228-1650-rpc2-indexed-as-of/README.md). Official runtime, end-to-end performance and Lean are open.

### R2-06 same-view batching

Synthetic JSON-body byte counts include a one-record negative case. [Fixed evidence](research/verification/20261228-1750-rpc2-same-view-json-batching/README.md). The official runtime and end-to-end performance are still open.

- 2026-12-28 [R2-07 同一スロット内のキャッシュ照合](research/verification/20261228-1850-rpc2-cache-view-identity/README.md)。部分合成検証。

- 2026-12-28 [R2-07 被覆の更新と否定キャッシュ](research/verification/20261228-1950-rpc2-coverage-refinement/README.md) を受領。

- 2026-12-28 [R2-08 提供者を重複排除した観測一致](research/verification/20261228-2050-rpc2-source-corroboration/README.md) を受領。

[R2-08の同一ビュー確定境界](research/verification/20261228-2150-rpc2-terminal-corroboration/README.md)。固定担当の合成検証。

[R2-08 ビュー切替の限定証拠](research/verification/20261228-2250-rpc2-view-rollover/README.md)。

## Actual official SDK comparison (2026-12-29 JST)
[Solana Kit 8.7.0 comparison](research/verification/20261229-official-kit-comparison/README.md): actual official client and localhost HTTP, synthetic immutable server; 504 timed observations, 12 matched workload/concurrency comparisons. Mixed 301-key workload 5.38x sequential / 6.85x concurrent, 85.3% JSON-body reduction. Unique 128-byte tests regress; native Agave/Cloudbreak/Superbank and production validation remain open.

## Native and SQL-layer comparison (2026-12-29 JST)
[Actual Agave 2.2.20 local node, Cloudbreak/Superbank SQL layers and Lean](research/verification/20261229-native-and-sql-comparison/README.md): mixed native RPC 6.67x (fast variant 6.81x ratio of medians), 4.10x lower planning overhead; unique tail/median non-regression remains open. Cloudbreak PostgreSQL WASM and Superbank embedded ClickHouse exact upstream SQL only. Newer Agave blocked by io_uring. Four Lean theorems per policy, bounded JS correspondence; no whole-runtime proof or production claim.

## Scale SDK and native Superbank evidence (2026-12-29 JST)
[Private SDK v0.1.0, native Superbank server and 32K scale tests](research/verification/20261229-scale-sdk-native/README.md): actual Superbank v0.8.1 + native ClickHouse 4.62x mixed / 7.73x repeated; official Kit synthetic mixed 19.66x, body 96.3% and peak client RSS 34.7% lower. Unique auto large 0.81x remains unresolved; knownUnique shares stock path. 45 Node tests, actual Kit on old Agave and Superbank, three Lean window theorems. Current Agave and full Cloudbreak remain blocked; no production certification. [Prospective USD 65,000 scope and gates](research/verification/20261229-scale-sdk-native/GRANT-65000.md). Not submitted.

[2026-12-29 ネイティブ比較の検証受領](research/verification/20261229-0750-r2-native-receipt.md)
