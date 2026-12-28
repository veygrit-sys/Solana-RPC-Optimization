import Std

-- 重複取得の統合と応答順序の復元 / toolchain smoke test only
theorem lookup_append (f : Nat → Nat) (xs ys : List Nat) : (xs ++ ys).map f = xs.map f ++ ys.map f := by simp
