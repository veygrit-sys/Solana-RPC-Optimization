import Std

namespace Adaptive
variable {K V : Type} [BEq K] [LawfulBEq K]

def lookup (k : K) : List (K × V) → Option V
  | [] => none
  | (a,v) :: rest => if k == a then some v else lookup k rest

theorem lookup_map (f : K → V) (k : K) (xs : List K) (h : k ∈ xs) :
    lookup k (xs.map (fun a => (a, f a))) = some (f k) := by
  induction xs with
  | nil => simp at h
  | cons a rest ih =>
    simp only [List.mem_cons] at h
    rcases h with eq | mem
    · subst a
      simp [lookup]
    · by_cases eq : k = a
      · subst a
        simp [lookup]
      · simp [lookup, eq, ih mem]

def sample (xs : List K) : List K :=
  (List.range 512).filterMap (fun i => xs[i * xs.length / 512]?)

def bypass (xs : List K) : Bool :=
  (xs.length > 512 && (sample xs).eraseDups.length > 384) ||
  xs.length < 2 || xs.eraseDups.length * 4 > xs.length * 3

def request (xs : List K) : List K :=
  if bypass xs then xs else xs.eraseDups

def run (f : K → V) (xs : List K) : List (Option V) :=
  if bypass xs then xs.map (some ∘ f)
  else xs.map (fun k => lookup k ((request xs).map (fun a => (a,f a))))

theorem request_covers (xs : List K) (k : K) (h : k ∈ xs) : k ∈ request xs := by
  unfold request
  split
  · exact h
  · exact List.mem_eraseDups.mpr h

theorem run_eq (f : K → V) (xs : List K) :
    run f xs = xs.map (some ∘ f) := by
  unfold run
  split
  · rfl
  · apply List.map_congr_left
    intro k hk
    exact lookup_map f k (request xs) (request_covers xs k hk)

theorem no_missing (f : K → V) (xs : List K) :
    none ∉ run f xs := by
  rw [run_eq]
  simp

theorem order_length (f : K → V) (xs : List K) :
    (run f xs).length = xs.length := by
  rw [run_eq, List.length_map]

#print axioms request_covers
#print axioms run_eq
#print axioms no_missing
#print axioms order_length

-- Independent executable model for finite implementation refinement checks.
def lists : Nat → List (List Nat)
  | 0 => [[]]
  | n+1 => (lists n).flatMap (fun xs => (List.range 4).map (fun a => a::xs))

def modelValue (k : Nat) : Option Nat := if k == 0 then none else some (k*17)
def emit (xs : List Nat) : IO Unit := do
  let ys := request xs
  let out := run modelValue xs
  let flat := out.map (fun x => match x with | none => 999 | some none => 0 | some (some n) => n)
  IO.println s!"{xs}|{ys}|{bypass xs}|{flat}"

def main : IO Unit := do
  for n in List.range 8 do
    for xs in lists n do
      emit xs
  for xs in [List.range 2048, (List.range 2048).map (· % 8),
      (List.range 2048).map (· % 301),
      (List.range 2048).map (fun i => if i < 128 then i % 8 else i)] do
    emit xs
end Adaptive

def main := Adaptive.main
