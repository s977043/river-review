-- Inputs: human request, nonempty blockers, unchecked evidence, incomplete table.
inductive Result where
  | human | blocked | unverified | incomplete
  deriving DecidableEq

def overall (h b u i : Bool) : Result :=
  if h then .human else if b then .blocked else
  if i && !u then .incomplete else .unverified

theorem priority : ∀ h b u i : Bool,
    (overall h b u i = .human ↔ h = true) ∧
    (overall h b u i = .blocked ↔ h = false ∧ b = true) ∧
    (overall h b u i = .incomplete ↔ h = false ∧ b = false ∧ u = false ∧ i = true) ∧
    (overall h b u i = .unverified ↔ h = false ∧ b = false ∧ (u = true ∨ i = false)) := by
  decide

def main : IO Unit := do
  let bits := [false, true]
  for h in bits do
    for b in bits do
      for u in bits do
        for i in bits do
          let label := match overall h b u i with
            | .human => "HUMAN_JUDGMENT_REQUIRED"
            | .blocked => "BLOCKED"
            | .incomplete => "INCOMPLETE"
            | .unverified => "UNVERIFIED"
          IO.println s!"{h.toNat}{b.toNat}{u.toNat}{i.toNat} {label}"
