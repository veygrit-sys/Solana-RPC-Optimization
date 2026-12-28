# R2-06 同一ビューでのJSON本文と要求数

固定仕様のgetAccountInfoとgetMultipleAccountsを参照し、前者の各位置を順序保持の配列へ写す。信頼済み同一バンク・スロット・確定性、完全な索引、正常応答、1要求100件上限の仮定。重複、null、既存行の残高0を保持。minContextSlotは下限なので同一バンク証明に使えない。合成64ビュー組のうち下限だけで許されるが完全一致ではない63組を確認。

36合成条件すべてで復元配列のSHA一致、30条件で本文バイト減。合成100件・32 Bデータの正常ケースは100→1要求、要求＋応答のコンパクトJSON 43,461→22,100 B。1件では460→469 Bとなり増加。本文バイトにHTTP/TLS、圧縮、輸送再送は含まない。要求数と依存往復数は区別。公式実装実行、セキュリティ意味の完全同値、同一I/O性能、Lean未確認。

[固定の複数件仕様](https://github.com/solana-rpc/specs/blob/54d880281736fa45e0d8f3c87a4c87a5f6161447/methods/http/getMultipleAccounts.md) ／ [単件仕様](https://github.com/solana-rpc/specs/blob/54d880281736fa45e0d8f3c87a4c87a5f6161447/methods/http/getAccountInfo.md)。guardとlabは既存回帰を再実行。単件の公式JSONとの完全一致を主張しない。
