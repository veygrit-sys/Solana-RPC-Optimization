import Std

theorem frontierCannotSkip {seen : Nat → Prop} {k x : Nat}
    (contiguous : ∀ n, n < k → seen n) (gap : ¬ seen x) : k ≤ x := by
  by_cases h : k ≤ x
  · exact h
  · exact False.elim (gap (contiguous x (Nat.lt_of_not_ge h)))

theorem positiveProgress {seen : Nat → Prop} {k : Nat}
    (contiguous : ∀ n, n < k → seen n) (fresh : seen k) :
    ∀ n, n < k+1 → seen n := by
  intro n hn
  cases Nat.lt_or_eq_of_le (Nat.le_of_lt_succ hn) with
  | inl smaller => exact contiguous n smaller
  | inr equal => simpa [equal] using fresh

#print axioms frontierCannotSkip
#print axioms positiveProgress
