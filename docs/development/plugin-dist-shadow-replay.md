# Replay the plugin distribution experiment

This offline experiment covers [#3023](https://github.com/s977043/river-review/issues/3023) and the [45 proposed cases](https://github.com/s977043/river-review/pull/3033). Run it from a trusted checkout. Never check out or run the historical head. The result grants no permission. ADR-016, human approval, the kill switch and required checks remain unchanged.

## Run the fixtures

```sh
node --test tests/plugin-dist-shadow-replay.test.mjs
```

The suite models R01 through R45 plus malformed evidence. R02 here uses a small synthetic tree. The two **additional** historical tests require the exports below. The fixtures inject trusted path tiers (including the protected skill in R09), complete input lists and a simulated enabled switch. They do not implement ADR parsing, infer dependencies, or read live settings. Changes to the generator are detected by blob identity, so R15 through R17 and R19 exercise the same rejection path.

## Replay GitHub evidence

Use Bash, gh, jq and Node.js. Each fixed PR fits on one page. The collector checks revisions, counts and truncation. The replay also checks fingerprints of ordered leaf entries and file metadata. A different API ordering or patch availability requires investigation. Never refresh a fingerprint to turn a failed comparison green.

```bash
set -euo pipefail
out=$(mktemp -d)
repo=repos/s977043/river-review
for n in 2989 3009; do
  gh api "$repo/pulls/$n" > "$out/pr"
  base=$(jq -r .base.sha "$out/pr")
  head=$(jq -r .head.sha "$out/pr")
  gh api "$repo/compare/$base...$head" --jq '.merge_base_commit.sha' > "$out/merge"
  gh api "$repo/pulls/$n/files?per_page=100" > "$out/files"
  for rev in "$base" "$head"; do
    gh api "$repo/git/trees/$rev?recursive=1" > "$out/$rev"
  done
  jq -en --slurpfile pr "$out/pr" --slurpfile files "$out/files" \
    --slurpfile b "$out/$base" --slurpfile h "$out/$head" \
    --arg mb "$(cat "$out/merge")" '
    def leaves: [.tree[] | select(.type!="tree") | [.path,.sha,.mode]];
    $pr[0] as $p |
    {base:$p.base.sha, head:$p.head.sha, mergeBase:$mb, count:$p.changed_files,
     complete:($b[0].truncated==false and $h[0].truncated==false and
       $b[0].sha==$p.base.sha and $h[0].sha==$p.head.sha and
       $p.changed_files<100 and $p.changed_files==($files[0]|length)),
     before:($b[0]|leaves), after:($h[0]|leaves),
     files:[$files[0][] | {filename,status,patch:((.patch // "")|length>0)}]}' > "$out/$n.json"
  node scripts/replay-plugin-dist-shadow.mjs "$n" < "$out/$n.json"
done
RIVER_SHADOW_2989="$out/2989.json" RIVER_SHADOW_3009="$out/3009.json" \
  node --test tests/plugin-dist-shadow-replay.test.mjs
```

## Interpret the results

| PR    | Changed paths | Distribution leaves | Candidate with historical assumptions | Without upstream evidence |
| ----- | ------------- | ------------------- | ------------------------------------- | ------------------------- |
| #2989 | 3             | 723 to 723          | hill                                  | cliff                     |
| #3009 | 18            | 723 to 726          | cliff                                 | cliff                     |

For #2989 the source and copy match in both trees, including Git modes. The historical Action build is assumed independent of the shell hook, its copy and its test. Every other base file must remain unchanged. This assumption has no independent dependency attestation. Keep the operational classification at cliff. For #3009 the generator, scanner policy and distribution set change. The bundle entry lacks a patch. The replay rejects the change without running ncc.

The harness pins the historical base as the comparison tip and requires an identical merge base. It supports only those two snapshots. It does not evaluate current main, verify toolchain provenance or publish checks. Any later rollout needs a separate human decision.
