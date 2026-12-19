# Replay the plugin distribution experiment

This offline experiment covers [#3023](https://github.com/s977043/river-review/issues/3023) and the [45 proposed cases](https://github.com/s977043/river-review/pull/3033). Run it from a trusted checkout. Never check out or run the historical head. The result grants no permission. ADR-016, human approval, the kill switch and required checks remain unchanged.

## Run the fixtures

```sh
node --test tests/plugin-dist-shadow-replay.test.mjs
```

The suite models R01 through R45 plus malformed evidence. R02 here uses a small synthetic tree. The five **additional** historical tests require the exports below. The fixtures inject trusted path tiers (including the protected skill in R09), complete input lists and a simulated enabled switch. They do not implement ADR parsing, infer dependencies, or read live settings. Changes to the generator are detected by blob identity, so R15 through R17 and R19 exercise the same rejection path.

## Replay GitHub evidence

Use Bash, gh, jq and Node.js. Each fixed PR fits on one page. The collector checks revisions, counts and truncation. The replay also checks fingerprints of ordered leaf entries and file metadata. A different API ordering or patch availability requires investigation. Never refresh a fingerprint to turn a failed comparison green.

```bash
set -euo pipefail
out=$(mktemp -d)
repo=repos/s977043/river-review
for n in 2989 2990 3009 3090 3093; do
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
RIVER_SHADOW_2990="$out/2990.json" RIVER_SHADOW_3090="$out/3090.json" RIVER_SHADOW_3093="$out/3093.json" \
RIVER_SHADOW_2989="$out/2989.json" RIVER_SHADOW_3009="$out/3009.json" \
  node --test tests/plugin-dist-shadow-replay.test.mjs
```

## Interpret the results

| PR    | Changed paths | Distribution leaves | Candidate with historical assumptions | Without upstream evidence |
| ----- | ------------- | ------------------- | ------------------------------------- | ------------------------- |
| #2989 | 3             | 723 to 723          | hill                                  | cliff                     |
| #2990 | 3             | 723 to 723          | hill                                  | cliff                     |
| #3009 | 18            | 723 to 726          | cliff                                 | cliff                     |
| #3090 | 7             | 726 to 726          | cliff                                 | cliff                     |
| #3093 | 6             | 726 to 726          | cliff                                 | cliff                     |

For #2989 the source and copy match in both trees, including Git modes. The historical Action build is assumed independent of the shell hook, its copy and its test. Every other base file must remain unchanged. This assumption has no independent dependency attestation. Keep the operational classification at cliff. For #3009 the generator, scanner policy and distribution set change. The bundle entry lacks a patch. The replay rejects the change without running ncc.

For #2990 the conditional model excludes the changed skill, its copy and the manifest checksum file. Both simple copies share base commit `2739e525`. Across its 55 Action source maps, the 982 source entries contained no reference to the checkpoint hook, the changed skill path or the skill manifest. This observation cannot exclude dynamic reads or build-time dependencies. To repeat it, enumerate `runners/github-action/dist/*.map` in the base tree, read each blob as JSON and inspect its `sources` array.

For #3090 the Action output changes and its map lacks a patch. For #3093 the existing QA bundle changes at the same path. Neither qualifies for simple copy treatment. Only the two simple cases have explicit source tiers in this harness. Other paths default to cliff, so generic cliff reasons do not establish their individual ADR classifications.

The harness pins the historical base as the comparison tip and requires an identical merge base. It supports only these five comparisons. It does not evaluate current main, verify toolchain provenance or publish checks. Any later rollout needs a separate human decision.
