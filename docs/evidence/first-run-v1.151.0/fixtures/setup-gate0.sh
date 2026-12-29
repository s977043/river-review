#!/usr/bin/env bash
# Build the throwaway repos for the Gate 0 matrix. Synthetic data only.
# Usage: setup-gate0.sh <empty-target-dir>
set -eu
TARGET="${1:?usage: setup-gate0.sh <empty-target-dir>}"
mkdir -p "${TARGET}"
TARGET="$(cd "${TARGET}" && pwd)"
if [ -n "$(ls -A "${TARGET}")" ]; then
  echo "target dir is not empty: ${TARGET}" >&2
  exit 1
fi

# Synthetic values, never real credentials. The token is assembled at run time
# from short fragments so that this file itself does not match secret scanners.
TOKEN=$(printf '%s' ghp _ A1b2 C3d4 E5f6 G7h8 I9j0 K1l2 M3n4 O5p6 Q7r8)
KV='const serviceToken = "DUMMY_TOKEN_synthetic_123";'

mk_repo() {
  local dir="${TARGET}/$1"
  mkdir -p "${dir}/src/config" "${dir}/dist/config"
  cd "${dir}"
  git init -q -b main
  git config user.email "fixture@example.invalid"
  git config user.name "fixture"
  printf 'hello\n' > a.txt
  if [ "$2" = "token" ]; then
    rmdir src/config dist/config
    printf 'export const x = 1;\n' > src/x.js
    printf 'export const x = 1;\n' > dist/x.js
  else
    printf 'export const k = 1;\n' > src/config/k.js
    printf 'export const k = 1;\n' > dist/config/k.js
  fi
  git add -A
  git commit -q -m "baseline"
}

mk_repo A token
printf 'export const x = 1;\nconst t = "%s";\n' "${TOKEN}" > dist/x.js
printf 'hello world\n' > a.txt

mk_repo B token
printf 'export const x = 1;\nconst t = "%s";\n' "${TOKEN}" > src/x.js
printf 'hello world\n' > a.txt

mk_repo C token
printf 'export const x = 1;\nconst t = "%s";\n' "${TOKEN}" > dist/x.js

mk_repo D2-dist kv
printf 'export const k = 1;\n%s\n' "${KV}" > dist/config/k.js
printf 'hello world\n' > a.txt

mk_repo D2-src kv
printf 'export const k = 1;\n%s\n' "${KV}" > src/config/k.js
printf 'hello world\n' > a.txt

mk_repo D2-both kv
printf 'export const k = 1;\n%s\n' "${KV}" > dist/config/k.js
printf 'export const k = 1;\n%s\n' "${KV}" > src/config/k.js

mk_repo E-clean token

mk_repo F-untracked token
printf 'const t = "%s";\n' "${TOKEN}" > src/new.js

for d in A B C D2-dist D2-src D2-both E-clean F-untracked; do
  printf '%s diff_sha=%s\n' "${d}" "$(git -C "${TARGET}/${d}" diff | shasum -a 256 | cut -d' ' -f1)"
done
