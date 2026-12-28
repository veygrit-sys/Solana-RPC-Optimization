# Migration verification — 2026-12-28 JST

## Fresh local verification

All 37 selected upstream files have identical bytes to the pinned source Git blobs. Source paths, commits and SHA-1 Git blob identifiers are recorded in PROVENANCE.tsv.

- Python original lab: 5,461 sequences, zero disagreements.
- Paired projection: 10,960 observations, 28,640 comparisons, zero disagreements; 324 account-only errors.
- Batch planner: 5,461 sequences (overlapping lab cases), three large configurations, ten inconsistent replies rejected. Computed counts 21→1/4/21, NOT network measurements.
- SO001 13,970 conditions; SO002 768; SO003 4,096; SO007 4,665 (132 accepted and 2,420 additional floor-only acceptances). Model evidence only.
- Two new bilingual preliminary reports rendered from the included TeX sources using render_report.py and inspected with Poppler. XeLaTeX format unavailable locally; PDF output instead uses WeasyPrint and Noto Serif CJK JP. Original Lean proof logs retained; not freshly executed.

## Scope and unresolved checks

Python 3.12.16, local offline synthetic inputs only. Counts are suite-specific and may overlap. Performance measurements are archived, not newly measured. Go compiler and Lean toolchain unavailable in the migration environment; existing logs are retained without asserting fresh native execution. No real chain, signature, funds, paid CI, deployment or external grant submission. No source files or problem inventories changed. This is an internal submission-preparation package, not a declaration of sponsor eligibility or acceptance.

## Check integrity

Run `sha256sum -c SHA256SUMS` from the repository root and follow Resume.md. Provenance hashes can be checked by `git hash-object PATH`. SHA256SUMS excludes itself.
