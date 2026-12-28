import Std
namespace Windowed
variable {K V : Type} [BEq K] [LawfulBEq K]
def lookup (k : K) : List (K × V) → Option V
  | [] => none
  | (j,v)::rest => if k == j then some v else lookup k rest
theorem lookup_map (f : K → V) (k : K) (xs : List K) (h : k ∈ xs) :
    lookup k (xs.map (fun j => (j,f j))) = some (f k) := by
  induction xs with
  | nil => simp at h
  | cons j rest ih =>
    simp only [List.mem_cons] at h
    rcases h with eq | mem
    · subst j; simp [lookup]
    · by_cases eq : k = j
      · subst j; simp [lookup]
      · simp [lookup,eq,ih mem]
def window (f : K → V) (skip : Bool) (xs : List K) : List (Option V) :=
  if skip then xs.map (some ∘ f)
  else xs.map (fun k => lookup k (xs.eraseDups.map (fun j => (j,f j))))
theorem window_eq (f : K → V) (skip : Bool) (xs : List K) :
    window f skip xs = xs.map (some ∘ f) := by
  unfold window
  split
  · rfl
  · apply List.map_congr_left
    intro k hk
    exact lookup_map f k xs.eraseDups (List.mem_eraseDups.mpr hk)
def run (f : K → V) (choose : List K → Bool) (windows : List (List K)) : List (Option V) :=
  windows.flatMap (fun xs => window f (choose xs) xs)
theorem run_eq (f : K → V) (choose : List K → Bool) (windows : List (List K)) :
    run f choose windows = windows.flatten.map (some ∘ f) := by
  induction windows with
  | nil => rfl
  | cons xs rest ih =>
    simp only [run, List.flatMap_cons, List.flatten_cons, List.map_append] at ih ⊢
    rw [window_eq, ih]
theorem no_missing (f : K → V) (choose : List K → Bool) (windows : List (List K)) :
    none ∉ run f choose windows := by
  rw [run_eq]; simp
#print axioms window_eq
#print axioms run_eq
#print axioms no_missing
end Windowed
