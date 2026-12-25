// Absence is valid for negative or uncertain ballots. Positive votes
// without anchors remain unconfirmed even if both reviewers omit them.
export function normalizeEvidence(defect, ids) {
  const values = ids ?? [];
  if (
    !Array.isArray(values) ||
    (defect !== true && values.length > 0) ||
    !Array.from(values).every(
      (id) => typeof id === 'string' && id.length > 0 && id.trim() === id
    ) ||
    new Set(values).size !== values.length
  )
    return null;
  return Object.freeze([...values].sort());
}

export function evidenceAgrees(a, b) {
  const left = normalizeEvidence(a.defect, a.evidenceIds);
  const right = normalizeEvidence(b.defect, b.evidenceIds);
  return (
    left !== null &&
    right !== null &&
    a.defect === b.defect &&
    (!a.defect || left.length > 0) &&
    left.length === right.length &&
    left.every((id, i) => id === right[i])
  );
}
