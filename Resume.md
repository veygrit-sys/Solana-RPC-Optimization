# Solana RPC Optimization — reviewer reproduction guide

## Research paper — 29 December 2026

**[Bounded Read Coalescing and Reproducible RPC Optimization for Solana (PDF, English / Japanese, 6 pages)](papers/Solana_RPC_Research_Preprint_Bilingual_20261229.pdf)**

Technical preprint summarizing the existing reproducible research, measured results, formal-model scope, and unresolved limitations. English first, Japanese second. Not peer-reviewed; no grant award or production integration is claimed. SHA-256: `45c82c21ca9fbb9d2da3f903bd9526e54dba4983eabcb1f68cbd48758ca7dfe2`.

Research candidate; read-only client SDK and experimental planner, not a production validator or upstream-accepted patch. The applicant reports submitting a USD 100,000 Solana Foundation Developer Tooling grant application on 2026-12-29 JST. No award, agreed funding or production deployment is claimed. The older USD 65,000 planning document is historical, not the submitted budget. The owner has made this repository public; the SDK package remains unpublished as a production package.

## Start here

Run from a **writable disposable checkout** of this repository. No live RPC, real funds, signatures, credentials, paid CI or external deployment are required. All test inputs are synthetic. The reviewer runner never installs packages or invokes a public RPC. Fresh logs and a machine-readable receipt go into a newly created temporary directory outside the checkout. Existing measurements and source files are preserved.

| Goal | Command (from repository root) | Typical target, not a guarantee |
| --- | --- | --- |
| Basic offline correctness | `python3 -B reviewer.py quick` | Under 5 minutes |
| Actual Kit SDK example | `python3 -B reviewer.py demo` | About 1 minute after setup |
| SDK and experimental regression | `python3 -B reviewer.py sdk` | Under 5 minutes after setup |
| Formal model compilation | `python3 -B reviewer.py lean` | Under 15 minutes after setup |
| Current paired performance comparison | `python3 -B reviewer.py bench` | Several minutes, machine-dependent |
| Original 32K performance suite | `python3 -B reviewer.py scale` | Longer optional run |
| All primary checks including current benchmark | `python3 -B reviewer.py all` | Machine-dependent |

The runner exits nonzero on a failed command or unexpected required test total. A PASS receipt means the selected execution succeeded, **not** that performance thresholds or production readiness were achieved. `--out /absolute/new/directory` selects a new output directory outside the checkout (must not already exist). `--lean /path/to/lean` selects a preinstalled compiler.

### Prerequisites

- Python 3.12, standard library only for `quick`. No Node or Lean required for this entry point.
- Node 24.x, npm, pinned official Solana Kit 8.7.0 for `demo`, `sdk`, `bench`, `scale`. Use existing verified dependencies or in the scale directory run `npm ci --offline --ignore-scripts --no-audit --no-fund` if the full package cache is available. If not, the reviewer may separately authorize `npm ci --ignore-scripts --no-audit --no-fund` (public package downloads only). No package upload, private registry token or install scripts are needed. The runner itself makes no dependency downloads.
- Lean 4.30.0 for `lean` and `all`; install separately if not already present. Use an installed compiler or an already-provisioned elan toolchain (an unprovisioned elan shim may download a toolchain). No proof placeholders are accepted.
- Local loopback sockets and child processes required for actual Kit HTTP comparisons. No privileged kernel changes. Current Agave setup is explicitly deferred.

Install pinned dependencies in the **stable SDK** directory (not the candidate directory), then return to repository root:

```sh
cd research/verification/20261229-scale-sdk-native
npm ci --offline --ignore-scripts --no-audit --no-fund
cd ../../..
python3 -B reviewer.py sdk
```

### Operating systems

| Environment | How to run | Validation status |
| --- | --- | --- |
| Linux x86_64 | Commands above; use installed Python, Node and Lean | Primary reviewer checks tested here |
| macOS | Same Python/Node commands, platform-specific Lean binary | Instructions only; not tested on macOS |
| Windows | From PowerShell use `py -3.12 -B reviewer.py quick` and the same runner modes; install Node 24 and Lean for their modes. If Node/Lean is unavailable or process/socket behavior differs, use WSL2 (Linux) | Windows and WSL2 not tested |
| Restricted environment | `quick` without network or Node; other modes may need installed tooling and allowed local sockets | No weakening of sandbox restrictions |

No GPU is needed for the synthetic checks. Native historical server recipes depend on compatible local binaries; they are not part of the above portable path.

## Expected basic and SDK results

The quick suite verifies 5,461 sequences (overlap across suites, not independent counts), 28,640 comparisons, zero mismatches and rejection of 10 intentionally incorrect replies. It does not prove native RPC behavior.

The SDK demo uses actual Kit against a tiny local HTTP fixture and shows ordered responses including missing accounts: three input positions, three stock requested keys, two optimized requested keys, identical outputs; unsafe auto without immutable context is rejected. See [runnable SDK example](reviewer/sdk-demo.mjs) and [stable private SDK API](research/verification/20261229-scale-sdk-native/README.md). The runner stages the example alongside the SDK in a temporary directory; run it via `reviewer.py demo`, not directly from reviewer/.

Illustrative API:

```js
import { createSolanaRpc } from '@solana/kit';
import { lookupAccounts } from './index.mjs';
// rpc and fixture keys must refer to an authorized local synthetic server.
const rpc = createSolanaRpc('http://127.0.0.1:18899');
const values = await lookupAccounts(rpc, keys); // ordinary ordered stock path
// Only for a genuinely immutable view established independently:
// const faster = await lookupAccounts(rpc, keys,
//   { mode: 'auto', frozenView: { immutable: true, slot: 42n } });
```

The stable SDK has 45 regression tests; the experimental planner has 48 (the same base suite with three additional planner tests, **not** 93 distinct tests). Candidate files are staged with unchanged stable history/test modules. Tests cover ordered output, nulls, uint64, failures, cancellation, batch boundaries, exact decision parity and early cutoff. The candidate is not promoted into the stable SDK. A wrong uniqueness hint only forgoes deduplication; equal slot or minContextSlot alone does not establish an immutable bank.

## Performance evidence — measured, not projected

The principal comparisons use official Kit 8.7.0 against synthetic immutable loopback HTTP fixtures, not mainnet or latest Agave. Speedup is stock latency divided by optimized latency. p95 is an empirical nearest-rank sample statistic, not a distribution guarantee.

### Original larger workloads (32K)

| Fixture | Stock p50 vs auto p50 | Speedup | JSON body reduction | Peak client RSS reduction |
| --- | ---: | ---: | ---: | ---: |
| 32,768 positions / 301 distinct / 512 B | 1832.93 vs 93.25 ms | 19.66x | 96.3% | 34.7% |

10 timed observations per mode/cohort, two fresh clients. Actual HTTP body bytes exclude TCP/TLS; RSS includes client input and verification, excludes server. Results are scoped to that fixture. [Original raw measurements](research/verification/20261229-scale-sdk-native/scale-result.json) and [methodology](research/verification/20261229-scale-sdk-native/README.md). Original large distinct auto regressions remain in the record.

### Experimental planner follow-up (2026-12-29 JST)

12 observations per mode and cohort, two workers, counterbalanced three-mode order. All output digests matched. Identical ID-normalized HTTP bytes and RPC calls for distinct inputs. Raw bytes and pairs retained in [paired-result.json](research/verification/20261229-unique-adaptive-followup/paired-result.json).

| Fixture | Candidate p50 speedup | p95 speedup | Paired median speedup | Stock / candidate RPC calls |
| --- | ---: | ---: | ---: | ---: |
| 8,192 / 301 distinct / 512 B | 25.60x | 7.09x | 25.20x | 82 / 4 |
| 16,384 all distinct / 128 B | 1.081x | 0.992x | 0.995x | 164 / 164 |
| 16,384 all distinct / 1,024 B | 0.988x | 1.054x | 0.898x (FAIL) | 164 / 164 |

25.60x is from a distinct smaller mixed fixture and cannot be compared directly to 19.66x at 32K. No per-mode RSS conclusion for this shared-process run. The provisional aggregate p50/p95 gate (at least 0.95x) passed both distinct cohorts, but the paired median large-payload gate failed. The 512 -> 385 sampled-key reads on all-distinct windows establish reduced planner work, not 24.8% end-to-end speed gain. See [candidate notes and limitations](research/verification/20261229-unique-adaptive-followup/README.md). New timings vary by platform and load; no data exclusions or replacement of preserved measurements.

### Fresh reviewer runner re-execution (2026-12-29 JST)

The one-command `all` run finished successfully on Linux with 45/45 stable tests, 48/48 candidate tests, actual Kit demo and five Lean files. A second Lean run also passed. Offline cache installation was independently checked (47 packages).

| Fixture | p50 speedup | p95 speedup | Paired median |
| --- | ---: | ---: | ---: |
| 8,192 mixed / 301 distinct | 31.658x | 12.950x | 27.421x |
| 16,384 all distinct / 128 B | 1.019x | 1.157x | 1.019x |
| 16,384 all distinct / 1,024 B | 0.979x | 1.017x | 1.010x |

This fresh run satisfied the provisional gates but does not erase the previous failing paired median (0.898x) or individual slow pairs. Robust acceptance remains open until independently repeated with controlled variability. [Fresh raw results](reviewer/verification/20261229/candidate-bench.json), [execution receipt](reviewer/verification/20261229/README.md), [checks](reviewer/verification/20261229/checks.log). The optional original 32K scale wrapper was not rerun in this preparation.

### Historical native and SQL evidence

- Actual official Agave 2.2.20 local RPC: historical compatibility/performance experiment, not current Agave. See [native/SQL experiments](research/verification/20261229-native-and-sql-comparison/README.md).
- Actual Superbank 0.8.1 + native ClickHouse 26.1.2.11: raw HTTP signature-status comparison on synthetic inserted state; 4.62x mixed and 7.73x repeated p50, seven alternating pairs, complete response equality. Actual Kit history compatibility also checked separately. This does not certify full ingestion/cache stack or production. [Raw native result](research/verification/20261229-scale-sdk-native/superbank-native-result.json).
- Cloudbreak: exact upstream SQL on PostgreSQL WASM, not full Rust API/indexer/cluster tracker. Full comparison remains open. Native run instructions and provenance are in the two evidence directories above; do not fetch or start current Agave as part of this review.

## Lean and proof boundary

`reviewer.py lean` compiles these five files using Lean 4.30.0:
- [Model](formal/Model.lean), [Smoke](formal/Smoke.lean)
- [Frontier](research/reviews/SO001/Frontier.lean), [Slot](research/reviews/SO007/Slot.lean)
- [Window](research/verification/20261229-scale-sdk-native/Window.lean)

The window proof formalizes order-preserving lookup in immutable total views, arbitrary skip decisions and concatenation. The candidate monotonicity argument justifies early cutoff in the model; full JS/Kit/network implementation refinement, immutable snapshot authentication and production liveness are **not** formally proved. Other reproduction scripts, paper sources, earlier compiler logs and citations are preserved; see [VERIFICATION.md](VERIFICATION.md), [LIMITATIONS.md](LIMITATIONS.md) and [SOURCES.md](SOURCES.md).

## Open gates (do not score as completed)

| Gate | Status |
| --- | --- |
| Latest official Agave 4.5.2 native direct comparison | Deferred; io_uring EPERM / resource constraints on prior host. No benchmark or modified binary |
| Robust all-distinct non-inferiority | Partial; paired median large-payload 0.898x failed |
| Full Cloudbreak service and full Superbank ingestion/cache stack | Open; limited evidence described above |
| Arbitrary workload simultaneous CPU/RSS/traffic gains | Not established |
| Full Lean-to-runtime correspondence and production integration | Open |
| Public release, adoption and six-month maintenance obligations | Future grant-agreement work, not delivered or promised fulfilled here |

No follow-up grant submission, reviewer invitation, visibility change, paid CI, real transactions or public release is performed. Grant review access can be arranged by the owner separately without making this repository public.

### Earlier research and paper reproduction

In a disposable checkout: `python3 -B research/reviews/SO001/resume.py`, `python3 -B research/reviews/SO002/check.py`, `python3 -B research/reviews/SO003/check.py`, `python3 -B research/reviews/SO007/slot.py`. These are earlier bounded model checks, not additional independent problems. Run `bench.py` from the paired-projection directory in a disposable copy if regenerating the earlier benchmark. Preserve historical result.json. Paper PDFs were generated with `python3 -B papers/render_report.py` (WeasyPrint and Noto Serif CJK JP); the LaTeX drafts can be compiled with XeLaTeX in papers/ using `xelatex -interaction=nonstopmode -halt-on-error Solana_RPC_EN.tex` and the corresponding JA source. These optional historical checks and paper renders were not rerun in this reviewer preparation.
