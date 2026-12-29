#!/usr/bin/env bash
# Build the throwaway repos for the PostToolUse format-hook check. Synthetic data only.
# Usage: setup-format-hook.sh <empty-target-dir> <path-to-an-installed-prettier-package>
# The prettier package is copied from a local install; nothing is downloaded.
set -eu
TARGET="${1:?usage: setup-format-hook.sh <empty-target-dir> <prettier-package-dir>}"
PRETTIER_SRC="${2:?usage: setup-format-hook.sh <empty-target-dir> <prettier-package-dir>}"
PRETTIER_SRC="$(cd "${PRETTIER_SRC}" && pwd)"
mkdir -p "${TARGET}"
TARGET="$(cd "${TARGET}" && pwd)"
if [ -n "$(ls -A "${TARGET}")" ]; then
  echo "target dir is not empty: ${TARGET}" >&2
  exit 1
fi

mk() {
  local dir="${TARGET}/$1"
  mkdir -p "${dir}/src"
  cd "${dir}"
  git init -q -b main
  git config user.email "fixture@example.invalid"
  git config user.name "fixture"
  printf '// teh helper\nfunction add( a,b ){return a+b}\nconst obj = {x:1,y:2}\nmodule.exports={add,obj}\n' > src/a.js
  printf 'node_modules/\n' > .gitignore
  printf '{ "name": "fixture", "private": true }\n' > package.json
  git add -A
  git commit -q -m "baseline"
  if [ "$2" = "yes" ]; then
    mkdir -p node_modules/.bin
    cp -R "${PRETTIER_SRC}" node_modules/prettier
    ln -s ../prettier/bin/prettier.cjs node_modules/.bin/prettier
  fi
}

mk hook-noprettier no
mk hook-prettier yes
mk hook-noplugin yes
printf 'baseline src/a.js sha256=%s\n' "$(shasum -a 256 "${TARGET}/hook-prettier/src/a.js" | cut -d' ' -f1)"
