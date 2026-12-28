# Bilingual paper update candidate / 日英追記候補

日本語。固定合成SQLiteで同一索引を使い、最新行の範囲探索を窓関数と比較。9対で全出力一致。25.024対76.876 ms、ピークRSSは15,872対16,000 KiB。公式Cloudbreak・PostgreSQLの性能、実通信削減、Leanは未確認。

English. On the same synthetic SQLite index, a bounded seek and a window-query baseline produced identical outputs in nine paired runs. Median latency was 25.024 versus 76.876 ms and maximum RSS was 15,872 versus 16,000 KiB. Cloudbreak and PostgreSQL performance, network traffic savings, and Lean refinement remain open.

[Source revision](https://github.com/veygrit-sys/Solana-Systems-Research/blob/3cf7acb3d8cf45c246add458ad34dff8b51172fc/research/verification/20261228-1650-rpc2-indexed-as-of/README.md)。
