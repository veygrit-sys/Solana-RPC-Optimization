import Std

theorem exactAtOrAbove {minimum slot : Nat} {rows : List Nat}
    (allowed : minimum ≤ slot)
    (exact : ∀ t ∈ rows, t = slot) :
    ∀ t ∈ rows, minimum ≤ t := by
  intro t ht
  rw [exact t ht]
  exact allowed

example : (∀ t ∈ ([2,3] : List Nat), 1 ≤ t) ∧
    ¬ (∃ slot, ∀ t ∈ ([2,3] : List Nat), t = slot) := by
  constructor
  · decide
  · rintro ⟨slot, h⟩
    have h2 : 2 = slot := h 2 (by decide)
    have h3 : 3 = slot := h 3 (by decide)
    omega

#print axioms exactAtOrAbove
