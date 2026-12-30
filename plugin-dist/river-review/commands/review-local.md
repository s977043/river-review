---
description: Review uncommitted changes, or the branch diff against the default branch when nothing is uncommitted, and suggest fixes
allowed-tools: Read, Grep, Glob, Bash(echo:*), Bash(git rev-parse:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git fetch:*), Bash(git symbolic-ref:*), Bash(gh repo view:*)
---

スキル定義: `<plugin root>/skills/agent-skills/river-review/SKILL.md`

## スキル定義の読み込み

以下の `<plugin root>` は、利用者のプロジェクトではなく River Review プラグインのルートを指す。相対パスのまま Read すると利用者の cwd 基準で解決されて読めないため、必ず絶対パスで Read する。

1. `${CLAUDE_PLUGIN_ROOT}/skills/agent-skills/river-review/SKILL.md` を Read する。プラグインとして読み込まれていれば、この `${CLAUDE_PLUGIN_ROOT}` はコマンド展開時に絶対パスへ置換されている。
2. 手順 1 の Read に失敗した、またはパスが絶対パスにならず `$` と `{` で始まる変数表記を含んだままのときは、Bash で `echo "$CLAUDE_PLUGIN_ROOT"` を実行し、出力された絶対パスを `<plugin root>` として Read する。
3. echo の出力が空、または echo が拒否・失敗したときにリポジトリのルートを `<plugin root>` として使ってよいのは、river-review リポジトリ内で動かす場合だけである。`git rev-parse --show-toplevel` で得たルート `<root>` に `skills/agent-skills/river-review/SKILL.md` と `agents/river-review.md` の両方があり、かつ `<root>/package.json` の `name` が `river-review` であればリポジトリ内とみなし、`<root>` を `<plugin root>` とする。同名のファイルを vendor した利用側リポジトリを内と誤判定しないため、`name` も条件に含める。
4. それでも SKILL.md を読めなければ、レビューに進まない。代替基準でのレビューもしない。「Skill Registry が未解決のためレビューを実行できない」と、試したパスと失敗の理由を報告して止まる。Read が作業ディレクトリ外として拒否された場合は、plugin root を `--add-dir <plugin root>` で追加して再実行するよう案内する。

以降で `skills/agent-skills/...` と書くファイル（SKILL.md から参照される reference と専門スキル）も、同じ `<plugin root>` を前に付けた絶対パスで Read する。

## Context

- Status: `git status`
- Recent commits: `git log --oneline -10`

## 対象の解決

このコマンドはローカルの checkout にある変更を対象にする。PR の diff（`gh pr diff`）は使わない。PR やブランチ全体をレビューするときは `/review-team` を使う。

1. 未コミットの変更（`git diff` と `git diff --cached`）を diff とする。
2. 1 が空の場合だけ、`git diff <base>...HEAD` を diff とする。`<base>` は `origin/<デフォルトブランチ>` とし、デフォルトブランチ名は `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name` で得る。`gh repo view` が失敗した場合（未認証など）は `git symbolic-ref --short refs/remotes/origin/HEAD` の出力から `origin/` を除いた名前を使う。それも失敗した場合は、対象を決められない旨を出力して終了する。ローカルのブランチは遅れていることがあるため、先に `git fetch origin <デフォルトブランチ>` を実行する。

untracked のファイルは `git add` するまで対象外になる。

1 と 2 がどちらも空の場合だけ、「差分がありません」と伝えて終了する。

出力の 1 行目に、使った対象を次のいずれかで書く。

- `対象: 未コミットの変更（コミット済みの <base>...HEAD は含まない。ブランチ全体は /review-team）`
- `対象: ローカル diff（git diff <base>...HEAD）`

## Task

上で読み込んだ `river-review` スキルの手順に従い、上で決めた diff をレビューする。

1. スキルの「Input priority」と「Routing」に従い、diff の変更ファイルと依頼内容から専門スキル（`skills/agent-skills/<skill-id>/SKILL.md`）を選んで Read する。どれにも当たらなければ `river-review-code` を使う。
2. 選んだ専門スキルの観点で diff を検査する。
3. finding を出す前に、`skills/agent-skills/river-review/references/VERIFICATION.md` の self-check を適用する。
4. スキルの「Output Contract」の形式で報告し、各 finding の `Fix` に最小の修正案を書く。適用した専門スキルを `Skill` 欄で示す。
