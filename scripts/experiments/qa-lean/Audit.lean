-- ADR-017 §D3. Input after projection checks and per-criterion normalization.
inductive AC where
  | verified | failure | unknown
  deriving DecidableEq

inductive Audit where
  | absent | rejected | undetermined | known (xs : List AC)

inductive Outcome where
  | absent | rejected | undetermined | allVerified | failedOnly | unconfirmedOnly | mixed
  deriving DecidableEq

inductive State where
  | unverified | incomplete | complete
  deriving DecidableEq

def classify : Audit → Outcome
  | .absent => .absent
  | .rejected => .rejected
  | .undetermined => .undetermined
  | .known xs =>
    match decide (AC.failure ∈ xs), decide (AC.unknown ∈ xs) with
    | true, true => .mixed
    | true, false => .failedOnly
    | false, true => .unconfirmedOnly
    | false, false => .allVerified

def state : Outcome → State
  | .mixed | .failedOnly => .incomplete
  | _ => .unverified

theorem neverComplete (o : Outcome) : state o ≠ .complete := by
  cases o <;> decide

theorem incompleteIff (a : Audit) :
    state (classify a) = .incomplete ↔ ∃ xs, a = .known xs ∧ AC.failure ∈ xs := by
  cases a with
  | known xs =>
    by_cases f : AC.failure ∈ xs <;> by_cases u : AC.unknown ∈ xs <;>
      simp [classify, state, f, u]
  | _ => simp [classify, state]

theorem mixedIff (xs : List AC) :
    classify (.known xs) = .mixed ↔ AC.failure ∈ xs ∧ AC.unknown ∈ xs := by
  by_cases f : AC.failure ∈ xs <;> by_cases u : AC.unknown ∈ xs <;>
    simp [classify, f, u]

def label : Outcome → String
  | .absent => "evidence-absent"
  | .rejected => "evidence-rejected"
  | .undetermined => "population-undetermined"
  | .allVerified => "all-verified"
  | .failedOnly => "failed-only"
  | .unconfirmedOnly => "unconfirmed-only"
  | .mixed => "mixed"

def emit (key : String) (a : Audit) : IO Unit := do
  let o := classify a
  let s := match state o with
    | .incomplete => "INCOMPLETE"
    | .unverified => "UNVERIFIED"
    | .complete => "COMPLETE"
  IO.println s!"{key} {label o} {s}"

def enumerate (key : String) (xs : List AC) : Nat → IO Unit
  | 0 => emit key (.known xs.reverse)
  | n+1 => do
    emit key (.known xs.reverse)
    enumerate (key ++ "v") (.verified :: xs) n
    enumerate (key ++ "f") (.failure :: xs) n
    enumerate (key ++ "u") (.unknown :: xs) n

def main : IO Unit := do
  emit "absent" .absent
  emit "rejected" .rejected
  emit "undetermined" .undetermined
  enumerate "k" [] 4
