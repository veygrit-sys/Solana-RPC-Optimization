# Remaining specialist OSS — 2026-12-27 JST

Verified git remote reference inventory (12-character prefixes are observations, not full locked SHAs; resolve exact SHA before reproducibility runs). License column is upstream API metadata or indicated local LICENSE inspection, not full transitive compliance audit.

| OSS | Upstream | Observed commit | License evidence |
|---|---|---|---|
| Agave | https://github.com/anza-xyz/agave.git | f38fae587587 | Apache-2.0 |
| Yellowstone server | https://github.com/rpcpool/yellowstone-grpc.git | 1d86633e03c6 | AGPL-3.0 |
| Surfpool | https://github.com/txtx/surfpool.git | da7dbcd8d5d6 | unverified |

## Execution evidence and blockers
No native validator or server deployment confirmed. Prior Yellowstone client and LiteSVM local checks remain valid. Use read-only/synthetic tests only; review AGPL server terms before adoption.

TLS: git -c http.sslCAInfo="$SSL_CERT_FILE" ls-remote <official repository> HEAD succeeded with supplied CA. Never disable certificate verification. Remaining large source-stage operations were interrupted by offline environment / recovery timeout, so do not infer download completion. Initially workspace free space ~864 MB and /tmp ~190 MB, making full node builds impractical; provision sufficient free local storage, use isolated environments and pin commits. Confirm actual source and license and build/run before marking installed. Previous research tests were not rerun in offline workspace. No real funds, signing, issuance, deployment, external submission, paid service or publication. Preserve existing automation and private status.

## Recovery and follow-up
Full observed SHAs are now recorded in `research/oss-lock-20261227.json`; these are source references, not an installation manifest. Full upstream builds remain pending.
Existing `python3 lab.py` baseline rerun after recovery: 5,461 cases, zero mismatches; results recorded in `research/oss-regression-20261227.json`. This is not a new upstream OSS test.
Workspace reported approximately 562 MB free after recovery. No paid service or new scheduled task used.
