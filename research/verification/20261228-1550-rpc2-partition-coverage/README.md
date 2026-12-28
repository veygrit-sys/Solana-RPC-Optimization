# R2-05 / R2-07 同一ビューに対する部分索引の照合

独立の全量台帳がパーティションごとに整合したキーと値を供給すると仮定。同じコミットメント・スロット・バンクに属する正確な行集合を照合し、欠番、重複、置換、値差、未取得、空の認定済み区画を区別。同じスロットでも別バンクは保留。30,720合成条件を独立全表と比較して不一致0。30,420保留。件数だけなら一致しても現条件を満たさないケースが3,264。合成の既存行の残高0は4判定で確認。合成行のゼロは実Cloudbreakのアカウント存続を意味しない。

固定公式specでは欠損残高が0、欠損アカウント詳細がnull、minContextSlotは下限。固定Cloudbreakソースでは行が無い経路と取得後にowner除外を検出する経路（AccountOwnerExcluded）を分ける。どの構成・DB入力でどの経路を通るかの実行は保留。Superbankは履歴層の参照だけ。MIT／AGPL-3.0のLICENSEと対象blobを照合。AGPLコードを取り込まず、今回のPythonは独立抽象模型。性能・通信量の目標、Lean、全量台帳の真正性と実機出力対応は保留。

再現はcheck.pyに [rpc2_guard.py](https://github.com/veygrit-sys/Solana-Systems-Research/blob/e1dc79ef9a26ac5770ad8d21eb4739ddada39b87/rpc2_guard.py) とそのblob 765c713c57e74330e4a91894805d28ede67b3295 を渡す。guard既存96＋境界10、lab5,461を再試験し、不一致0。既存回帰と新規の条件を別集計。

[公式仕様](https://github.com/solana-rpc/specs/blob/54d880281736fa45e0d8f3c87a4c87a5f6161447/methods/http/getBalance.md) ／ [Cloudbreak固定版](https://github.com/solana-rpc/cloudbreak/tree/e4d8bc08f74ac576af782337a0d07f6ef573e674) ／ [Superbank固定版](https://github.com/solana-rpc/superbank/tree/433317cf68f5dcbf962f43f47b67cf9038f0cbb4)。
