# Five-minute offline reproduction

From the repository root with Python 3.12 and standard library:

```sh
python3 -B lab.py
python3 -B research/paired-projection-20261228/model.py
python3 -B research/paired-projection-20261228/batch_plan.py
```

Expected: 5,461 sequence checks, 28,640 comparisons, zero mismatches; 10 wrong replies rejected. Sequence checks overlap across the two suites.

## Additional reproduction

Run the following in a disposable checkout: `python3 -B research/reviews/SO001/resume.py`, `python3 -B research/reviews/SO002/check.py`, `python3 -B research/reviews/SO003/check.py`, `python3 -B research/reviews/SO007/slot.py`. Run bench.py inside the paired-projection directory to regenerate performance data; preserve the original result.json. Lean 4.30.0: individually compile formal/Model.lean, formal/Smoke.lean, research/reviews/SO001/Frontier.lean and research/reviews/SO007/Slot.lean. The new paired proof is a written conditional induction argument. The included PDFs were generated using `python3 -B papers/render_report.py` (WeasyPrint and Noto Serif CJK JP). Alternatively, for the included draft paper sources run `xelatex -interaction=nonstopmode -halt-on-error Solana_RPC_EN.tex` and the JA filename from papers/ (Noto Serif CJK JP).

Original benchmark logs and proof compiler logs remain historical. Compare only matched semantics; avoid overwriting preserved result files. Toolchain availability is recorded in VERIFICATION.md.

## Actual official SDK comparison (Node 24)
See [the pinned Kit benchmark](research/verification/20261229-official-kit-comparison/README.md) for dependency installation, 22 boundary checks, Python guard and 504 timing samples. The local server is synthetic; no live RPC or native backend is used.

## Native and SQL-layer follow-up
[Reproduce the adaptive planner, native Agave 2.2.20 local RPC, Cloudbreak/Superbank SQL layers and Lean checks](research/verification/20261229-native-and-sql-comparison/README.md). Full current-native/server and unique p95 gates remain open.
