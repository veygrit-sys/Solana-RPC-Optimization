# Agave固定ソース照合

版 f38fae587587ac14bff370ee8dd7155e4ebfa56b。LICENSE e83dc12de83cb606f2a9ee980b05f8ca763eec6f はApache-2.0原文、rpc/src/rpc.rs c79cfa49c37452de71fdb995cb0d80c9bf0ee401 の `get_bank_with_config` は bank.slot() が下限未満のときに拒否する。同関数が選んだ一つの bank を `get_multiple_accounts` が利用し、`new_response` がそのslotを返す。別応答が同じbankを共有する条件はクライアント側で別途確かめる必要がある。依存ライセンス・ネイティブ実行は保留。

https://github.com/anza-xyz/agave/blob/f38fae587587ac14bff370ee8dd7155e4ebfa56b/rpc/src/rpc.rs#L288
