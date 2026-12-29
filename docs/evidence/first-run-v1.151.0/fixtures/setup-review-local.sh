#!/usr/bin/env bash
# Build the throwaway repos for the /river-review:review-local runs. Synthetic data only.
# Usage: setup-review-local.sh <empty-target-dir> [plan-conformance-demo-dir]
# The demo dir defaults to examples/plan-conformance-demo of this checkout.
# Check out the v1.151.0 tag to get the same input as the recorded run.
set -eu
TARGET="${1:?usage: setup-review-local.sh <empty-target-dir> [plan-conformance-demo-dir]}"
HERE="$(cd "$(dirname "$0")" && pwd)"
DEMO="${2:-${HERE}/../../../../examples/plan-conformance-demo}"
DEMO="$(cd "${DEMO}" && pwd)"
mkdir -p "${TARGET}"
TARGET="$(cd "${TARGET}" && pwd)"
if [ -n "$(ls -A "${TARGET}")" ]; then
  echo "target dir is not empty: ${TARGET}" >&2
  exit 1
fi

base_repo() {
  local dir="${TARGET}/$1"
  mkdir -p "${dir}/src/api" "${dir}/src/db" "${dir}/tests"
  cd "${dir}"
  git init -q -b main
  git config user.email "fixture@example.invalid"
  git config user.name "fixture"
  cat > src/api/users.js <<'EOF'
const { findUser } = require("../db/users");

async function getUser(req, res) {
  const id = req.params.id;
  const user = await findUser(id);
  if (!user) {
    return res.status(404).json({ error: "not found" });
  }
  return res.status(200).json({ user });
}

module.exports = { getUser };
EOF
  cat > src/db/users.js <<'EOF'
const USERS = [{ id: 1, name: "Ada" }];

async function findUser(id) {
  return USERS.find((u) => u.id === Number(id)) || null;
}

module.exports = { findUser };
EOF
  cat > tests/users.test.js <<'EOF'
const test = require("node:test");
const assert = require("node:assert/strict");
const { getUser } = require("../src/api/users");

function fakeRes() {
  return {
    code: null,
    body: null,
    status(c) {
      this.code = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
}

test("GET /api/users/1 returns 200", async () => {
  const res = fakeRes();
  await getUser({ params: { id: "1" } }, res);
  assert.equal(res.code, 200);
});
EOF
  cp "${DEMO}/plan.md" plan.md
}

commit_base() {
  git add -A
  git commit -q -m "baseline"
}

# positive: the published demo diff, with plan.md and test-cases.md tracked.
base_repo positive
cp "${DEMO}/test-cases.md" test-cases.md
commit_base
git apply "${DEMO}/diff.patch"

# negative: a change that follows the plan, with the boundary tests added.
base_repo negative
commit_base
cat > src/api/users.js <<'EOF'
const { findUser } = require("../db/users");

async function getUser(req, res) {
  const raw = req.params.id;
  const id = Number(raw);
  if (!/^[0-9]+$/.test(String(raw)) || !Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const user = await findUser(id);
  if (!user) {
    return res.status(404).json({ error: "not found" });
  }
  return res.status(200).json({ user });
}

module.exports = { getUser };
EOF
cat >> tests/users.test.js <<'EOF'

test("GET /api/users/1 keeps the { user: { id, name } } shape", async () => {
  const res = fakeRes();
  await getUser({ params: { id: "1" } }, res);
  assert.deepEqual(res.body, { user: { id: 1, name: "Ada" } });
});

for (const bad of ["-1", "0", "abc", "1.5"]) {
  test(`GET /api/users/${bad} returns 400`, async () => {
    const res = fakeRes();
    await getUser({ params: { id: bad } }, res);
    assert.equal(res.code, 400);
    assert.deepEqual(res.body, { error: "invalid id" });
  });
}
EOF

# insufficient-evidence: the diff depends on a module whose source is not in the repo.
base_repo insufficient
cat > src/db/users.js <<'EOF'
const { query } = require("@acme/internal-db");

async function findUser(id) {
  return query("users", { id: Number(id) });
}

module.exports = { findUser };
EOF
commit_base
cat > src/db/users.js <<'EOF'
const { query } = require("@acme/internal-db");

async function findUser(id) {
  return query("users", { id: Number(id) }, { includeDeleted: false, timeoutMs: 200 });
}

module.exports = { findUser };
EOF

# clean-noremote: nothing changed, no origin.
base_repo clean-noremote
commit_base

# clean-origin / untracked-origin: cloned from a local bare repo, so git fetch stays on this machine.
base_repo seed
commit_base
git clone -q --bare "${TARGET}/seed" "${TARGET}/origin.git"
git clone -q "${TARGET}/origin.git" "${TARGET}/clean-origin"
git clone -q "${TARGET}/origin.git" "${TARGET}/untracked-origin"
cd "${TARGET}/untracked-origin"
cat > src/api/new-endpoint.js <<'EOF'
async function deleteUser(req, res) {
  const sql = "DELETE FROM users WHERE id = " + req.params.id;
  return res.status(200).json({ sql });
}

module.exports = { deleteUser };
EOF

for d in positive negative insufficient clean-noremote clean-origin untracked-origin; do
  printf '%s diff_sha=%s\n' "${d}" "$(git -C "${TARGET}/${d}" diff | shasum -a 256 | cut -d' ' -f1)"
done
