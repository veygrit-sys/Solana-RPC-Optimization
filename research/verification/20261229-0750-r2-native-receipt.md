# Solana RPC 2.0 / R2-01,02,03,06,09,10 — ネイティブ検証の受領

2026-12-29 JST。専門側 d6d96f4afd4ff212f7f186450052ee1d706a3510 の保存実行を受領。API再実行なし。固定ログの各負荷7ペアから別集計でp50比と呼出・JSONボディ削減率を再計算。下表の値は同じネイティブSuperbank v0.8.1と同一合成履歴の比較。両方式の応答結果のダイジェストが一致したことは実行側の記録で確認。

|固有ID（全2,048件）|p50比|JSON削減|呼出削減|
|---|---:|---:|---:|
| 8 | 7.73 | 99.55% | 87.50% |
| 301 | 4.62 | 85.26% | 75.00% |
| 2048 | 1.09 | 0.00% | 0.00% |

最小1.5倍・通信と往復30%減は8/301固有の合成負荷で確認。2,048固有では未達。方式別RSSなし、全条件の同時合格は未確定。実インデックス取り込み、各キャッシュ階層、歴史範囲の完全性は未検証。同一ビューは合成固定入力の前提。比較環境はローカルHTTPの実バイナリ。

Agave 2.2.20の公式バイナリは保存試験で稼働。SDKの2負荷4,096出力のオラクル一致を受領。最新4.5.2と3.1.11はio_uring不足で速度未検証。Cloudbreakは固定SQLを実エンジンで評価した範囲。固有キーの0.89倍を記録し、Rust HTTPサービス全体は未実行。SDKの16,384固有1024 Bの0.81倍も残件。公式依存のフルビルド、Ingest/cacheを含む条件、個別RSS、Leanと全コードの対応を優先。

日英論文・提案書にこの範囲を候補として渡す。共通の30,000 USDは内部申請目標であり、応募・採択や今回の検証結果の評価額は未確定。旧証跡を保存。新規解決加算なし。

[AgaveとCloudbreak SQL根拠](https://github.com/veygrit-sys/Solana-Systems-Research/blob/d6d96f4afd4ff212f7f186450052ee1d706a3510/research/verification/20261229-native-and-sql-comparison/README.md) · [実Superbank結果](https://github.com/veygrit-sys/Solana-Systems-Research/blob/d6d96f4afd4ff212f7f186450052ee1d706a3510/research/verification/20261229-scale-sdk-native/superbank-native-result.json) · [SDK範囲](https://github.com/veygrit-sys/Solana-Systems-Research/blob/d6d96f4afd4ff212f7f186450052ee1d706a3510/research/verification/20261229-scale-sdk-native/README.md) · 固定blobは同名JSONに記録。
