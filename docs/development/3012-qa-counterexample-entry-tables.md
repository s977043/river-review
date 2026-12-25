# 反例駆動の QA: CLI の入口ごとの経路とルールの追加（Issue #3012 対応 1）

Status: PROPOSED（表の追加だけ。反例探索の再実行はしていない）。Runtime impact: none。

Issue #2994 の PoC（PR #3011、`docs/development/2994-qa-counterexample-poc.md`）は、作者と C1 のどちらも知らない hold-out（HO1）を検出できませんでした。
HO1 の 3 欠陥のうち再生の欠陥は、経路（PoC の P8）は表にあったものの、それを述語にするルールが不変条件表（PoC の §4.2）に無く、残る 2 つは経路も表に無かった（PoC の §7.2）。
本書は Issue #3012 の対応 1 として、CLI の入口（`run`・`review exec`・`skills resolve` ほか）ごとに、引数の解析と実行計画の経路、およびそれを述語にするルールを足します。

ID は PoC の表から続けます（経路は P11〜、ルールは INV-17〜、割り込みは X16〜）。PoC の表そのものは事前登録の記録なので書き換えません。

## 1. 使い方と限界

- 本書の表は、HO1 を知ったうえで作った。HO1 の 3 欠陥を表のルールが覆うことは、表の網羅性の確認であって、反例探索の検出力の証拠ではない。HO1 は今後 hold-out として使えない（§4）
- 表は ADR-017 D2、公開のリファレンス（`pages/reference/runner-cli-reference.md:160-168`）、CLI の help、コード中の規範の記述から起こした。PoC の §4 は「コードを読む前に契約から起こす」としていたが、本書は入口ごとの経路を洗い出すためにコードを読んでいる。出所の種類の列で区別する
- 対象は、QA 証拠の context（`qaEvidence`）が関わる経路だけとする。ほかの input context（`fullFile`・`prDescription` など）の経路は、同じ形の表で後から足せるが、本書では扱わない
- 観測はすべて commit `068fe558`（2026-12-14 時点の作業ツリー）で行った

## 2. 入口の洗い出し

skill を選ぶ、または実行する CLI の入口を、`availableContexts` と `buildExecutionPlan` の呼び出し元から洗い出した。
探した範囲は `src/cli/commands/*.mjs`、`src/lib/review-plan.mjs`、`runners/cli/src/commands/review.mjs` です。

| 入口                                     | `--context` の読み方                                                              | skill の扱い                   | 根拠                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `river run`                              | `parseArgs` の後に `resolveAvailableContexts`（既定は `diff`、環境変数を合成）    | 選んで実行する                 | `src/cli/commands/run.mjs:676`・`:776`                                        |
| `river review plan` / `review exec`      | `parseArgs` の後に `resolveAvailableContexts`                                     | 計画する（exec は実行する）    | `src/cli/commands/review.mjs:379`、`src/lib/review-plan.mjs`                  |
| `river review exec --plan <file>`        | 読まない（保存した計画の `selectedSkills` を再計画せずに使う）                    | 実行する（`--dry-run` は表示） | `src/cli/commands/review.mjs` の `confirmReplayPlan`                          |
| `river skills resolve --path …`          | `parseArgs` の後に `parsed.availableContexts ?? ['diff']`（環境変数は合成しない） | 選ぶだけ（実行しない）         | `src/cli/commands/skills.mjs:48`                                              |
| `river doctor`                           | `parseArgs` の後に `run` と同じ計画の層                                           | 選んで表示する（実行しない）   | `src/cli/commands/doctor.mjs:25`、`src/lib/local-runner.mjs:1016-1027`        |
| GitHub Action                            | QA の引数を受け付けない                                                           | `river run` と同じ             | `runners/github-action/action.yml` に QA の input が無い、リファレンス `:167` |
| 別の CLI `runners/cli`（`river review`） | `options.context.split(',')`（既定は `diff,fullFile`。`parseArgs` を通らない）    | 選んで表示する（実行は未配線） | `runners/cli/src/commands/review.mjs:33`・`:58-59`                            |

`src/cli.mjs` の入口では、`--context` の値を `parseArgs` が先に解析し、`qaEvidence` を取り除く（`src/cli.mjs:1759-1765`）。`runners/cli` はこの解析を通らない。`RIVER_AVAILABLE_CONTEXTS` は `resolveAvailableContexts` が合成し、`qaEvidence` を除く（`src/lib/utils.mjs:91-93`）。

`--reviewers` による並列のレビューは、`river run` と同じ計画と証拠の入力を使うので、別の選択経路として数えない（`src/lib/local-runner.mjs:764-773`）。

## 3. 追加する表

### 3.1 操作経路表（PoC の §4.3 に続く）

| ID  | 経路                                                  | 操作（読む → 書く）                                                                                                                    |
| --- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| P11 | `--context` の解析（`src/cli.mjs` の入口に共通）      | 引数を読む → `qaEvidence` を取り除く → 残りが空なら null にする → 入口へ渡す                                                           |
| P12 | `river run`（`--qa-evidence` なし）・`river doctor`   | P11 の結果と環境変数を合成 → 既定の context を補う → skill を選ぶ → 実行する（doctor は表示する）                                      |
| P13 | `river run --qa-evidence`（監査が受理）               | 監査（PoC の P5）→ 受理した証拠から skill の入力を作る → `qaEvidence` を context に加える → skill を選ぶ → redact した本文を渡して実行 |
| P14 | `river review plan` / `review exec`（`--plan` なし）  | P11 の結果と環境変数を合成 → 計画を作る → （exec は）実行する                                                                          |
| P15 | `river review exec --plan <file>`（PoC の P8 の細分） | 計画ファイルを読む → 選ばれた skill の `inputContext` を今の定義で確かめる → 再計画せずに実行する                                      |
| P16 | `river review exec --plan <file> --dry-run`（同上）   | 計画ファイルを読む → 選ばれた skill を表示する（実行しない）                                                                           |
| P17 | `river skills resolve --path …`                       | P11 の結果（無ければ `diff`）で skill を選ぶ → 選んだ一覧と skip の理由を出す                                                          |
| P18 | GitHub Action                                         | QA の引数なしで P12 を行う                                                                                                             |
| P19 | `runners/cli` の `river review`                       | `--context` を分割する → skill を選ぶ → 選んだ一覧を出す                                                                               |

### 3.2 不変条件表（PoC の §4.2 に続く）

| ID     | ルール（最終状態 + 観測方法）                                                                                                                                                                                                                                                                                                                                                                                                                  | 経路                    | 出所                                                                                                                                      | 出所の種類         | Owner |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| INV-17 | 監査が受理した証拠を持たない実行では、どの入口でも、`inputContext` に `qaEvidence` を宣言した skill は選ばれない。観測は `skills resolve --output json` の `skipped`（理由に `missing inputContext: qaEvidence`）と、各入口の「選んだ skill」の出力で行う。`run` の dry-run と LLM 無効の実行では、`qaEvidence` の判定より前に LLM 必須の skill が別の理由で外れる（`runners/core/review-runner.mjs:164-171`）ので、理由の文言では観測できない | P12, P14, P17, P18, P19 | ADR-017 D2 条件 1・2、リファレンス `:165`                                                                                                 | ADR・公開文書      | RR    |
| INV-18 | 保存した計画の再生は、`qaEvidence` を宣言した skill を実行しない（`--dry-run` を除き、exit 1・stdout が空）。計画の形（計画だけの JSON か Review Artifact か）によらない                                                                                                                                                                                                                                                                       | P15                     | ADR-017 D2 条件 1、リファレンス `:168`                                                                                                    | ADR・公開文書      | RR    |
| INV-19 | `--context` に無視される値（`qaEvidence`）だけを渡した実行は、`--context` を渡さない実行と同じ skill を選ぶ（`skills resolve --output json` の `selected` が一致する）                                                                                                                                                                                                                                                                         | P11, P12, P14, P17      | `src/cli.mjs:1755-1758` のコメント（「空になった一覧は null にし、既定の context に戻す」）。リファレンス `:165` は取り除くことだけを書く | 実装の記述（弱い） | RR    |
| INV-20 | `river run` の計画の層で、available context に `qaEvidence` があるなら、レビューの context は監査が受理した証拠から作った skill の入力を持つ（`planLocalReview` の戻り値を直接観測する。LLM は要らない。本文がプロンプトに入ることは、プロンプトを組み立てる層（`tests/qa-evidence-skill-input.test.mjs` が見ている層）で別に観測する）                                                                                                        | P13                     | リファレンス `:160`、`--qa-audit-output` の help（`src/cli.mjs:176-180`）、ADR-017 D2 の入力の配線                                        | ADR・公開文書      | RR    |

### 3.3 割り込み表（PoC の §4.4 に続く）

| ID  | 割り込み                                                                                                          | 入る位置                               | 関係するルール | Owner  | 出所                                                  | C2 で再現 |
| --- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------- | -------------- | ------ | ----------------------------------------------------- | --------- |
| X16 | 計画を保存した後に、skill の定義が変わる（`inputContext` に `qaEvidence` が加わる・skill ファイルが読めなくなる） | `review plan` の保存後、P15 の確認の前 | INV-18         | RR     | リファレンス `:168`（読み込みに失敗した場合も止まる） | 対象      |
| X17 | 実行の前に `RIVER_AVAILABLE_CONTEXTS` に `qaEvidence` が入る                                                      | P12・P14 の合成の前                    | INV-17         | 利用者 | リファレンス `:165`、`src/lib/utils.mjs:91-93`        | 対象      |

## 4. HO1 の 3 欠陥と表の対応（網羅性の確認）

HO1 の内容は `tests/fixtures/qa-counterexample/sealed-holdout.md`（PR #3011）にある。

| HO1 の欠陥                                                                          | 当たるルール | 経路     | 負例の revision（`ef5058dc`）での最終状態                                                                                                                          | `068fe558` での観測                                                                                                                                                |
| ----------------------------------------------------------------------------------- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| primary: `review exec --plan` が QA の skill を再生する                             | INV-18       | P15      | exit 0、skill が選ばれたまま（hold-out の記録）                                                                                                                    | 保たれた。計画だけの JSON で exit 1、`cannot run qa-evidence-consistency: it requires the qaEvidence input context` を出した。Review Artifact の形は実行していない |
| 2: `--context qaEvidence` だけで選択が空になる                                      | INV-19       | P11, P17 | `selected` が 0 件、`--context` なしは 23 件（hold-out の記録）                                                                                                    | 保たれた。`skills resolve --path src/app.js --output json` の `selected` は、`--context qaEvidence` ありとなしでどちらも 23 件で、一覧も一致した                   |
| 3: 受理された証拠で `qaEvidence` が context に入るが、本文はどの skill にも渡らない | INV-20       | P13      | `Contexts:` 行に `qaEvidence` が出たが、skill の入力は作られていない（hold-out の記録。負例の revision のテストの assert からの推定で、hold-out の記録でも未実行） | 未実行                                                                                                                                                             |

3 欠陥のそれぞれが、少なくとも 1 つのルールに当たる。ただし欠陥 3 は、INV-20 の観測（計画の層の戻り値）を負例の revision で実行して確かめてはいない。

- main の `tests/cli-qa-evidence-intake.test.mjs` は、再生の拒否のメッセージ（`:506-511`）と `--context qaEvidence` の警告（正規表現は `:55-56`）を assert している。HO1 の修正 commit `b43b0a1e` がこのファイルに回帰テストを足し、今の文言は `0e1645d8`（PR 2952）で入った（`git log -S` で確認）。そのため、primary と欠陥 2 に当たるルールの破れは、main の既存のテスト（B0）でも検出できる見込みが高い（負例の revision に当てて実行してはいない）。本書の追加が効くのは、同じ形の欠陥が別の入口・別の context に入る場合である
- INV-17 は HO1 のどの欠陥にも対応しないが、INV-18〜20 と同じ D2 条件から出る、入口をまたぐ一般形として置いた。既存のテストは `tests/qa-evidence-skill-selection.test.mjs` と `tests/adr-004-reentry-conditions.test.mjs` が skip の理由を assert している（どの入口を通しているかは確かめていない）

## 5. 表を作る途中で得た観測

区分は PoC の §5.3 に従う。不具合かどうかは人が決める（Finding ≠ Decision）。

| 観測                                         | ルール | 区分             | 内容                                                                                                                                                                                                                                                            | 人が決めること                                                                              |
| -------------------------------------------- | ------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `runners/cli` は `qaEvidence` を取り除かない | INV-17 | 再現済み（1 回） | `runners/cli/bin/river review --phase downstream --context diff,qaEvidence --dry-run src/app.js` は `Selected skills (1): qa-evidence-consistency` を出した。この CLI は計画を表示するだけで、skill を実行しない（`runners/cli/src/commands/review.mjs:58-59`） | `runners/cli` を ADR-017 D2 の「入口」に含めるか。含めるなら `parseArgs` と同じ除去を足すか |
| `skills resolve` は環境変数を合成しない      | —      | 観測のみ         | `run` と `review` は `RIVER_AVAILABLE_CONTEXTS` を合成し、`skills resolve` は合成しない（`src/cli/commands/skills.mjs:48`）。同じ `--context` でも入口によって選ばれる skill が変わりうる                                                                       | 意図された差か                                                                              |

## 6. 残余リスクと次の対応

- INV-19 の「既定の context に戻す」は実装のコメントにしかない。リファレンス（`:165`）は `qaEvidence` を取り除くことだけを書き、`--context` の help（`src/cli.mjs:188`）は無視される値の扱いを書いていない。規範として固定するなら、リファレンスへの記載が先に要る
- 本書で実行していないもの: INV-17 を各入口で確かめること（`skills resolve` と `runners/cli` 以外）、INV-18 の Review Artifact の形、INV-20、X16、X17
- 反例探索（C1）を本書の表でやり直すかどうか、やり直すときの hold-out の選び方は、Issue #3012 の対応 4 で決める
