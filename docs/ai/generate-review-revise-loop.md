# River Review in the Generate → Review → Revise Loop

本 doc は、River Review を generate → review → revise の改善ループにおける **review ステージ** として位置づけ、未充足の **Agent 層 / Loop 駆動 / Review Team** を設計する。#976（[review-gates-design.md](../development/review-gates-design.md)）と #1148（plan-review-gate）を土台とし、[eos-overview.md](./eos-overview.md) の EOS 5 層に接続する。

新規 top-level command は追加しない（#1024 / #976 の方針を継承）。既存の findings / verdict / Agent Handoff / memory-context を**ループ部品として束ねる**ことに徹する。

## TL;DR

- River Review の中核価値は「賢いプロンプト集」ではなく、generate → review → revise ループに差し込める **verdict 付き critic** である。
- このループに必要な 3 部品（機械可読 critic 出力 / 収束ゲート / 回帰メモリ）に加え、並列 review orchestrator も**既存実装が存在する**。
- 欠けているのは、それらを束ねる **Agent 層の契約**（critic API / merge 契約 / 収束シグナル / caller 責務の明文化）であり、ゼロからの新規実装ではない。
- #976 は「ステージ別ゲート + verdict」を、#1148 は「plan 高度のゲート」を埋めた。本 doc は**そこに "ループ反復" と "エージェントチーム" の軸**を足す。

## review ステージの 3 要件

自律エージェントが回すループの review ステージは、人間向けレビューと異なる 3 要件を持つ。各要件は既存資産で再利用できる。

- 機械可読 critic 出力: revise する AI が次アクションへ変換できる構造。`findings` / `verdict` / Agent Handoff（`agentHandoff` config）が素地。
- 収束ゲート: ループ停止条件。`deriveVerdict` の 3 値（auto-approve / human-review-recommended / human-review-required）を起点とする。ただし後述のとおり verdict 単独では停止条件にならない。
- 回帰メモリ: 振動（fix A により break B、次周で B が再出現）の検知。`computeFingerprint`（`src/lib/finding-factory.mjs`、ruleId + file + message 先頭）と run history が基盤。`suppression` は false positive / accepted risk の除外機構であり**回帰追跡とは別責務**として扱う（混ぜると再発を検知する前に finding が消える）。

3 要件とも素地は既にあるため、欠けているのは束ね役の Agent 層のみです。なお既存資産の所在は次のとおりで、本 doc は新規実装でなく**既存実装の契約化・連携**が主眼です。

| 部品                  | 既存実装                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 並列 reviewer + dedup | `src/lib/reviewer-orchestrator.mjs`（bug-hunter / security-scanner / test-gap、fan-out + `deduplicateFindings`） |
| finding 同一性        | `src/lib/finding-factory.mjs`（line を意図的に除外）                                                             |
| verdict / score       | `src/lib/scoring/engine.mjs`（`deriveVerdict` / `scoreReview`）                                                  |
| reviewer 同意メタ     | `schemas/review-artifact.schema.json` の `agreement`（多数決に使わない、severity は evidence で決定）            |

## 同じループの 2 altitude

generate → review → revise は適用高度が違うだけの同一ループです。Agent 層を 1 つ設計すれば 2 インスタンスを賄え、二重実装を避けられます。

| 対象 | generate  | review                       | revise    |
| ---- | --------- | ---------------------------- | --------- |
| 計画 | plan 作成 | plan-review-gate（#1148）    | plan 修正 |
| 差分 | 実装      | code review（既存 skill 群） | diff 修正 |

## 収束制御

review を自律ループへ置くと、#976 の単発ゲートには無い制御が要る。

**実行主体の境界（#976 の責務分界を維持）**: River Review は `loop advice` / `decision signal`（findings + verdict + 収束判定の素材）を**出すだけ**です。反復・停止・escalation の実行は caller（呼び出し側 agent / PlanGate）の責務とします。River Review が自らループを止める主体になると #976 の「River Review は助言、ブロックは PlanGate」という分界を後退させるため、これを明示的に避けます。

caller が使う収束シグナルは次のとおり。

- 停止条件: `verdict == auto-approve` 単独では停止条件にならない（`auto-approve` は HITL 非バイパスの助言で、minor / info finding が残存しても成立する）。**「blocking finding ゼロ かつ unresolved major / critical ゼロ」を満たし、許容対象の minor / info の扱いを明示**した複合条件とする。`human-review-required` は caller が即 escalate する。
- 発散ガード: max iterations 上限と「新規 finding ゼロが N 周連続（loop-until-dry）」。
- 振動検知: `computeFingerprint`（`src/lib/finding-factory.mjs`、ruleId + file + message 先頭、line は含めない）と run history（new / resolved / persisted）を基準とする。同一 fingerprint が resolved 後に再出現したら「revise が別問題を生んだ」と判定し caller へ escalate シグナルを返す。line 近傍は補助シグナルに留める（修正で行番号が動いただけの同一問題を見逃さないため）。
- コスト上限: 1 ループあたりのトークン予算とイテレーション予算（#921 cost control mode の接続点）。

## 反復レビューの最低検証機会（#3013・実験設計）

**Status: proposal / opt-in / observe-only.** 本節は既存の[ループ収束コントラクト](../../pages/reference/loop-convergence-contract.md)を変更しない。メンテナの「同一指示でも繰り返すと新しい指摘が得られる」という実践を検証可能な仮説として扱う。5回は初期実験候補であり、全PRの既定値や品質保証ではない。

### 反復の2種類

| 観点       | Fixed-snapshot repeated review | Iterative review                 |
| ---------- | ------------------------------ | -------------------------------- |
| 対象       | 同じ成果物・設定・指示         | caller が修正した成果物          |
| 目的       | 初回に見逃した問題の追加発見   | 指摘解消、回帰、修正後の品質検証 |
| 計数       | fresh な完走 review pass       | caller の review/revise cycle    |
| 指摘の消失 | 検出揺らぎ。解消の証拠ではない | #2322 の明示的な再検証が必要     |

Fixed-snapshot の探索では前回の finding を次の探索入力に混ぜず、集約・検証を別に行う。同一ロールを繰り返しても agreement / consensusLevel を増幅しない。実行を分離してもモデルの誤りが独立とは限らない。

Iterative review では従来の5ループを維持する運用を候補とし、指摘がない回も観測する。根拠のない修正はしない。修正が入った場合は snapshot を更新して最終成果物を改めて検証する。修正前の成功回数を修正後の品質証明に転用しない。

### caller が管理する計数と安全境界

- 最低成功 review pass 数（初期候補5）、実行試行の上限（失敗・timeout含む）、最大修正 cycle 数、時間・費用予算を分ける。現行の reference loop の既定5は最大 iteration 数、3回の REVISE は再計画助言であり、最低回数ではない。
- 1 pass は必要な review units がすべて実行されたレビュー全体を指す。unit・chunk・再試行を別 pass として数えない。snapshot、指示、Skill/role、実行設定、run/execution ID、coverage、LLM 実行根拠を照合する。
- 未実行・欠測・部分実行・結果の再利用・重複 execution・異なる snapshot は同一条件の完走回数に算入しない。実行根拠が不明なら unknown。既存 Layer 1 / Layer 2 の信号や gate opt-in の意味は変更しない。
- 申告の欠落は数えない側に倒す。cache の有無・snapshot digest・条件（指示・Skill・モデル・harness）を申告しない pass は算入しない。coverage が unknown の pass も算入しない。これは「unknown を不完全とみなさない」既存の `isIncompleteCoverageStatus` と逆向きの判断なので、同じ述語を流用せず、`complete` だけを数える別の判定にする。
- caller は既存の停止・承認条件を優先する。通常の収束シグナルを改変せず、許可された場合に限り追加の探索を行う。人間へのエスカレーション、振動に対する安全停止、権限、費用・時間上限は最低回数より優先。回数不足や未解決事項を明示して停止し、clean/GO に変換しない。
- 同一 snapshot 内の出現・消失・再出現を outer-loop の振動検知へ直接渡さない。既存の fingerprint は照合候補として用い、意味的な同一性は evidence と oracle で確認する。重大な未解決 finding は次回に出なくても消さない。
- RR は引き続き finding、検証根拠、判断材料を返す。自動修正・承認・マージの実行主体にはならない。

### 実験と採用判断

[#3013](https://github.com/s977043/river-review/issues/3013) を owner とする。再利用する既存資産は、#2701 の人間確認済み incident/revert ケース、#1574 の paired replay、#1978 の Finding Critic、#2322 の Resolution、#2378 の Human Attention とする。別の Gate、評価エンジン、finding 解消契約を作らない。

1. API-free fixture で次を検査する。late discovery（1〜4回指摘なし、5回目に有効な指摘）・全回 clean・重複・同一箇所の別原因・誤検知・timeout/未実行・重大指摘の消失・修正後の回帰・snapshot 変更・安全停止と予算不足。
2. 実験条件と予算を事前固定し、同一 trial の1/3/5回目までの累積結果を比較する。正解付き positive と clean のケースを含め、複数 trial でばらつきを記録する。別観点・別モデル比較は別因子として扱う。同一 trial の prefix は部分集合なので、累積の再現率は定義上下がらない。上昇そのものを効果の証拠にせず、prefix ごとの増分・誤検知・trial 間の幅と並べて読む。
3. oracle に一致した有効な新規指摘、重大見逃し、誤検知、重複対応、人間の確認負荷、実行時間・費用、欠測を比較する。fingerprint 数や完走回数を真の検出率へ置き換えない。
4. 実証結果を Keep / Adapt / Revert / Inconclusive の判断材料として残す。実 LLM 実行・製品への opt-in 実装・既定変更は、必要性・安全性・実行条件を別途確認してから行う。

#### 比較実験 A/B/C のプロトコル（準備のみ・実行は未承認）

| 条件 | 内容                                 | 状態                  |
| ---- | ------------------------------------ | --------------------- |
| A    | 同一条件 1 pass（trial の prefix 1） | 準備済み・未実行      |
| B    | 同一条件 3 pass（prefix 3）          | 準備済み・未実行      |
| C    | 同一条件 5 pass（prefix 5）          | 準備済み・未実行      |
| D〜F | 10 pass / 別視点 / 別モデル          | A〜C の結果を見て判断 |

- 固定するもの: 対象 snapshot と範囲、指示、Skill version、設定、harness、モデル、ツール条件、正解データと判定基準、予算と停止条件。
- 正解データはレビュアーに見せない。ラベル付けは実行後に、レビューに参加していない人が行う（`oracleId` または `oracleVerdict: 'false-positive'`）。ラベルの無い指摘は unjudged とし、有効と誤検知のどちらにも数えない。
- 不具合ありと不具合なしの両方のケースを含める。#2701 の incident/revert ケースを再利用できるかは、ケースごとに正解の確度を確認してから決める。
- 集計は `src/lib/repeated-review-ledger.mjs`（有効 pass の計数と集約）と `src/lib/repeated-review-eval.mjs`（prefix ごとの評価と trial 間の幅）で行う。どちらも API を呼ばない。
- 実 LLM での実行は費用と外部送信を伴うため、ユーザーの承認後に行う。承認時に、ケース数・trial 数・上限費用を確定する。

透明性: 各 pass の入力・実行根拠・指摘・未解決事項を記録する。検査: 固定条件で比較し、新規指摘の妥当性を確認する。適応: 実測結果に応じて回数、対象、検証手段を見直す。独立レビューと applicable CI の完了前に実装や効果を保証しない。

## マルチエージェント Review Team

並列 review team は**新規ではなく既に存在します**。`src/lib/reviewer-orchestrator.mjs` が bug-hunter / security-scanner / test-gap の役割を fan-out し、`deduplicateFindings` で統合します（CLI の `--reviewers` で利用可能）。Claude Code subagent `agents/river-review.md` が単一なのは別レイヤの話で、CLI 層には並列 orchestrator があります。したがって本 doc の狙いは「並列チームの新設」ではありません。**既存 orchestrator の契約化・schema 化・score / decision 連携・adversarial reviewer 追加**が主眼です。

```text
            ┌─ bug-hunter        (既存)
orchestrator┼─ security-scanner  (既存)
 (fan-out + ┼─ test-gap          (既存)
  merge)    └─ adversarial       (追加: 他 reviewer の finding を反証)
                  │ 並列実行
                  ▼
        mergeFindings()（契約化）→ scoreReview → 単一 verdict（advice）
```

- 既存 dedup の限界: `deduplicateFindings` は file / line±2 / message 類似で**最初の finding を残すだけ**で、別 reviewer が同一箇所を `major` と `critical` で出すと、残る側次第で verdict が変わる。severity と reviewer 同意の情報が失われる。
- `mergeFindings()` 契約の新設: `scoreReview` の**前段**に置く。canonical finding を確定し、deterministic merge rule を適用する。
  - severity は重複間の**最大値**を採る。
  - evidence は重複間の**union**を採る。
  - `agreement` には独立に同一 finding を出した reviewer ids を記録する（schema の注記どおり多数決には使わず、severity は evidence で決める）。
  - 低信頼の反証は破棄せず `validatedStatus`（dismissed 等）へ落とす。
- 統合スコア: `mergeFindings()` の出力を既存 `scoreReview` / `deriveVerdict` に渡す。スコアリング自体は流用し並立システムを作らないが、**merge を経ない生 findings を直接 `scoreReview` に渡さない**。
- adversarial 段: 他 reviewer の finding を反証し、false-positive を抑制する。

## EOS 5 層へのマッピング

| EOS 層                   | 本 doc の貢献                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| 1. Skills                | 既存（reviewer が読む観点）                                                                         |
| 2. Evaluation            | review team の統合品質を fixture 化し、ループ収束を回帰防止する                                     |
| 3. Metrics               | iteration 数 / 収束率 / 振動率を新規 KPI とする                                                     |
| 4-5. Governance / Memory | 振動検知に run history、escalate を governance へ接続する。suppression は除外専用で振動検知とは分離 |
| Agent（新設）            | critic API / review team orchestrator / 収束制御                                                    |

## 既存資産との重複・非重複

- `reviewer-orchestrator.mjs`: 並列 reviewer の fan-out と dedup は既出。本 doc は重複せず「merge 契約の厳密化（severity 最大 / evidence union / agreement）」と「adversarial 段」を追加する。
- #976 review-gates-design.md: ステージ別ゲートと verdict のパターンは既出。本 doc は重複せず「ループ反復」「収束 / 振動制御」「caller 責務の明文化」を追加する。実行主体の境界（River Review は助言、停止は caller）は #976 を後退させない。
- #1148 plan-review-gate: 本ループの plan 高度インスタンスとして内包する。
- #921 cost control: 収束制御のコスト上限の接続先とする。
- IMPROVEMENT_LOOP.md（9 ステップ）: あれは skill 改善の外側ループ（feedback → fixture → eval）である。本 doc は diff / plan を直す内側ループ（generate → review → revise）であり、二重ループ構造として両立する。

## Epic スライス案

実装は着手前に人間承認を要する。

S4（plan-review-gate）は #976 の pre-exec skill set で即時利用できるため S3 に依存させない。S2 は停止条件と振動検知に分割可能。S3 は diff review team の品質改善として独立させる。

| スライス | 内容                                                                                                                                                                                                                                                 | 依存         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| S1       | critic API: `river run` の verdict と handoff をループ消費可能な契約として固める                                                                                                                                                                     | 既存ほぼ完成 |
| S2a      | 停止条件の契約明文化（[pages/reference/loop-convergence-contract.md](../../pages/reference/loop-convergence-contract.md)）: blocking ゼロ / human-review-required 即エスカレ / oscillated 即エスカレの複合条件を docs ページとして確定（#1150 完了） | S1, S2b      |
| S2b      | 振動検知: `computeFingerprint`（`src/lib/finding-factory.mjs`）と run history による再発検知                                                                                                                                                         | S1           |
| S3       | review team の契約化: 既存 `reviewer-orchestrator.mjs` に `mergeFindings` + adversarial 追加                                                                                                                                                         | S1           |
| S4       | plan-review-gate（#1148）: 既存 skill set + verdict 契約で実装、S1 後に前倒し可。`deriveVerdict` の拡張を含む（下記）                                                                                                                                | S1           |

補足:

- S2a の「unresolved」判定は run history / fingerprint（S2b の基盤）を前提とするため、S2b を先行させる。
- S4 は #1148 で確定した human_approval policy を実装するため、`deriveVerdict` に `humanApprovalRequired` boolean を 1 個追加する。true なら axis スコアを汚染せず `human-review-required` へ短絡する。critical finding の emit で代替する案はスコアを 30〜50 点不当に減点するため不可。`deriveVerdict` は `scoreReview` 内部から呼ばれる。伝播経路は `finalizeArtifact` → `scoreReview(findings, { humanApprovalRequired })` → `deriveVerdict` の 3 段になる。call site 伝播は `docs/development/pipeline-params-checklist.md` に従う。詳細は #1148 のコメントを参照。

## 未確定事項

- Epic 起票時の #976 / #1148 / #921 との親子関係。
- review team をマルチエージェントで実装するか、軽量な逐次 fallback も残すか。
- `mergeFindings()` の置き場所: `reviewer-orchestrator.mjs` 内の純関数とするか、schema（`agreement` / `validatedStatus`）への書き込み主体をどこに置くか（S3 着手前に要決定）。
- いずれもアーキ変更であり、実装着手前に人間承認が必要である。
