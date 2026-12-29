---
description: 引き継ぎ・carry-over・issue を起点とするタスク、複数 PR のマージ、main や CI の修正、workflow の node-version / action pin / permissions の変更に着手する前に、対象タスクが obsolete / 並行実施中でないか検証する。これらに当たらない、ユーザーが直接依頼した単発の変更には使わない
argument-hint: '<keyword or PR numbers> [additional context]'
allowed-tools: Bash(scripts/preflight.sh:*), Bash(gh pr list:*), Bash(gh pr view:*), Bash(gh api:*), Bash(gh issue view:*), Bash(git fetch:*), Bash(git log:*)
---

作業開始前の検証: 「$ARGUMENTS」に関連するタスクが既に完了/不要/並行実施されていないか確認する。

下の作業シグナルに当たるタスクで、書き込み系ツール (Edit / Write / git commit / gh pr create) を実行する **最初の tool call の直前** に呼び出すことを想定している。抽象的な注意喚起ではなく、検証コマンドを具体的に実行して判定まで行う。

## 前提

以下のような作業シグナルがあれば `/preflight` を先に実行する:

- 引き継ぎ情報として複数 PR のマージ指示を受けた
- main 修正 / CI 失敗の解消タスクを開始しようとしている
- 引き継ぎ・carry-over・issue を起点に、新しい PR を作成しようとしている（別のセッションや人が同じ作業を済ませているか、進めている可能性があるため）
- `gh pr list` の結果を信頼して作業計画を立てようとしている
- `.github/workflows/*.yml` の `node-version` / action pin / `permissions` を変更する PR を作ろうとしている（Node baseline / action version / permissions 系の並行 PR と衝突しやすい）

ユーザーがこのセッションで直接依頼した単発の変更（誤字修正など、上のどれにも当たらないもの）は対象外とする。

## 調査手順

### Step 1. 引数を分類する

引数を次の 3 種類に分ける。

- PR 番号: そのまま渡す
- 関連 issue / Epic の番号: `--issue <N>` として渡す
- キーワード: 1〜3 個に絞る (例: "husky chmod" → `husky`, "riverbed memory v1" → `riverbed`, `memory`)

### Step 2. `scripts/preflight.sh` を実行する

```bash
scripts/preflight.sh <PR number>... <keyword>... [--issue <N>]...
```

スクリプトは読み取りだけを行う（ローカルの副作用は `git fetch origin main` のみ）。調べる内容は次のとおり。

- 対象 PR と issue の state を REST API (`gh api`) で取得する。`gh pr list` / `gh pr view` は merge の反映が遅れることがあるため、一覧でヒットした PR も REST で読み直してから報告する
- キーワードごとに、main の直近 15 コミットとの一致、open PR（最大 30 件）、直近 close 済み PR（最大 5 件）を調べる

結果は最終行の `verdict:` と終了コードで返る。

| 終了コード | verdict                                           | 意味                         |
| ---------- | ------------------------------------------------- | ---------------------------- |
| 0          | `SAFE`                                            | 下の A                       |
| 1          | `OBSOLETE` / `PARALLEL_WORK_DETECTED` / `PARTIAL` | 下の B / C / D               |
| 2          | `UNKNOWN`                                         | 読み取りに失敗。判定できない |
| 64         | —                                                 | 引数の誤り                   |

終了コード 2 は SAFE として扱わない。gh のアクティブアカウントが切り替わっていないかを先に確認し（`gh api user --jq .login`）、スクリプトを再実行する。

### Step 3. ヒットの中身を確認する

スクリプトの一致判定はキーワードの文字列一致である。`main commits matching` と `similar PR` に出た行は、タイトルや差分を読んで本当に同じ作業かを確かめる。スクリプトは「別ブランチで同じファイルが変更されているか」を調べないので、必要なら `gh pr diff <N> --name-only` で確認する。

## 判定

検証結果に基づいて以下のいずれかで応答する:

### A. SAFE — 作業開始可能

条件:

- 対象 PR が全て OPEN かつ未 merge
- 類似 in-flight PR なし
- 直近 close 済 PR に該当内容なし
- main に関連コミットなし

対応: ユーザーに SAFE 判定を報告し、作業を開始する。

### B. OBSOLETE — タスクが不要

条件:

- 対象 PR が既に merged (REST API で確認)
- main に同内容のコミット既に存在
- 関連 Issue/Epic が既に CLOSED

対応:

1. obsolete の根拠 (merge commit hash、close 日時) を提示
2. 作業を**停止**し、ユーザーに「このタスクは既に完了しています」と報告
3. ユーザーの承認なしに cleanup (close / revert 等) を実行しない

### C. PARALLEL_WORK_DETECTED — 並行作業中

条件:

- 類似キーワードの open PR が存在
- 直近 close 済 PR が同一内容
- 別ブランチで同じファイルが変更されている

対応:

1. 並行 PR の番号・タイトル・作成者・状態を提示
2. 作業を**停止**し、ユーザーに「並行作業あり、このタスクを続行しますか?」と確認
3. 並行 PR の merge 待ち / 並行 PR を close / 自分のタスクを close のいずれを選ぶか指示を仰ぐ

### D. PARTIAL — 一部のみ obsolete/並行

複数 PR のタスクで一部のみ不要なケース。

対応: タスクを PR 単位で分解し、各 PR について A/B/C 判定を明示。ユーザーに「有効な PR は N 件、残りは B/C のためスキップ」と報告。

## 禁止事項

- `gh pr list` の結果のみで state を信頼してはならない (スクリプトを使わず手で調べるときも、必ず `gh api` で裏取り)
- 検証を省略して Edit / Write / git commit / gh pr create に進んではならない
- B (OBSOLETE) / C (PARALLEL) 判定のまま**ユーザー確認なしに**作業を続行してはならない
- 「多分大丈夫」という推測で SAFE 判定してはならない

## なぜこのスキルが必要か

2026-04-11 のセッションで、同じ原因による重複 PR 作成を 4 回繰り返した (#485, #489, #492, #496)。いずれも `gh pr list` のキャッシュ遅延と並行作業の見落としが原因。`feedback_verify_task_still_needed.md` に memory 保存したが新タスク開始時に能動参照されなかったため、**memory ではなく実行可能なスキルとして強制**する必要があると判断した。
