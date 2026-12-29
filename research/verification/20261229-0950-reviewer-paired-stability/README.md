# Solana RPC2 / reviewer paired stability

固定された公式Kitのローカル合成試験について、各ワーカーの各試行内で stock と new-auto を対応付け、保存済み生値から独立再集計した。p50は最近順位法。

入力 | p50の比 | 最小ペア比 | 1倍以上 | 1.5倍以上 | 呼出数・ID正規化後のボディ総量
---|---:|---:|---:|---:|---
mixed-8192-301 | 31.658 | 9.192 | 12/12 | 12/12 | 差あり
unique-16384-small | 1.019 | 0.763 | 7/12 | 2/12 | 同一
unique-16384-large | 0.979 | 0.786 | 7/12 | 0/12 | 同一

全件相異なる入力で1.5倍以上だったのは、小ペイロードで2/12、大ペイロードで0/12。両入力とも12試行すべての達成には至らなかった。呼出回数とID正規化後のボディ総量は同じ。RSSは方式別の裏付けがなく、Agave・Cloudbreakのネイティブ比較は未実行。新規の計測は行っていない。

[保存済み生値](https://github.com/veygrit-sys/Solana-RPC-Optimization/blob/2ab580f28d1e5421006174ee24d44114531290e0/reviewer/verification/20261229/paired-raw.jsonl) · [再集計](result.json)
