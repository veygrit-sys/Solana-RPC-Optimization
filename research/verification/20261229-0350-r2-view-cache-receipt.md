# R2-05 / R2-07　同一スロットの異なるビュー

[専門側の検証](https://github.com/veygrit-sys/Solana-Systems-Research/blob/947e5605ac138fa8db70254b0932afb20f05f594/research/verification/20261229-0350-r2-view-cache/README.md)
元コミット `947e5605ac138fa8db70254b0932afb20f05f594`、証拠blob `0cd710a94b0eff781c185fffb95abcd07276253b`。768合成組で完全ビュー同一時の再利用を照合。スロット単独対照220不一致、うち78件で誤確定。この受領は候補論文・提案書向けの部分証拠。固定Cloudbreak/Superbank、独立根、Lean、native比較、性能目標、公式RFPの確認は保留。
