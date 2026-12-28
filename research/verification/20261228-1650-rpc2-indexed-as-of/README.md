# R2-02 / R2-07 同一バンクでの最新行探索

独立に信頼したバンク、上限スロット、索引の被覆を仮定する。SQLite上の同じ複合キー索引を両方式で使用。最新行を選んだ後に削除行を解釈する。先に削除行を除外すると旧行を再表示する反例。索引不完全時は保留し、合成行の残高0と削除は区別。

3,840条件で全行参照、順位ウィンドウ、上限付き索引探索が一致。別プロセス9対、48,000行・10,000同一照会でJSON 159,997 BとSHAが全一致。時間中央値 76.876 → 25.024 ms、ピークRSS最大 16000 → 15872 KiB。計時は照会とJSON生成を含む。DB初期化、ネットワーク、公開RPCは対象外。両SQLの実行計画と全反復を保存。通信量削減の観測なし。公式PostgreSQLやCloudbreakの実行、認証済みビュー、完全なRPC出力対応、Leanと公式比較の目標判定は保留。

[前回の公式仕様・実装版](https://github.com/veygrit-sys/Solana-Systems-Research/blob/1a7e1e13290a2ad505f6879fa5bfbbc1ed97f1e3/research/verification/20261228-1550-rpc2-partition-coverage/public-pins.json)。既存labとguardは回帰として再実行。
