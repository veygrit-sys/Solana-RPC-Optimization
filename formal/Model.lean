import Std

theorem roundtrip (xs : List Nat) (f : Nat → Nat) (g : Nat → Nat) (h : ∀ x, g (f x) = x) : (xs.map f).map g = xs := by simp [List.map_map, Function.comp_def, h]
