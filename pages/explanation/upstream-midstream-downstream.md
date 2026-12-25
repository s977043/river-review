# 上流、中流、下流

River Review は、ソフトウェアデリバリーの自然な流れを反映しています。

- **Upstream（上流）**: アイデア、要件、設計上の決定。チェックは明確さ、トレーサビリティ、および実現可能性に焦点を当てる。
- **Midstream（中流）**: 実装とリファクタリング。チェックは正しさ、コードの健全性、および変更が上流の計画と整合しているかどうかに焦点を当てる。
- **Downstream（下流）**: テスト、リリースの準備完了状態、可観測性。チェックは検証、回復力、およびユーザーへの影響に焦点を当てる。

各スキルはそのフェーズを宣言するため、ランナーは変更に関連するガイダンスのみを読み込むことができる。迷った場合は、フィードバックを迅速に保つために、問題を検出できる最も早いフェーズを選択する。

フェーズごとの代表スキルと、そのスキルが読む入力（`SKILL.md` の `inputContext`）を次の表にまとめる。全スキルは [Skills Catalog](../reference/skills-catalog.md) にある。

| フェーズ | 代表スキル（id）                                 | 主な入力（`inputContext`）    |
| -------- | ------------------------------------------------ | ----------------------------- |
| 上流     | `plan-review-gate`、`adr-decision-quality`       | `diff`、`fullFile`            |
| 中流     | `security-basic`、`existing-pattern-conformance` | `diff`                        |
| 下流     | `test-plan-review`、`qa-evidence-consistency`    | `diff`、`tests`、`qaEvidence` |

既定のランナーは、`diff` に加えて、PR 本文があれば `prDescription`、全文を取得できれば `fullFile` を渡す。`tests` は `--context` か `RIVER_AVAILABLE_CONTEXTS` で供給したときだけ、`qaEvidence` は `river run --qa-evidence` で QA 証跡を渡したときだけ使える。宣言した入力がそろわないスキルは実行されない。

これら 3 つのフェーズは、SDLC の流れを表す軸にあたり、プロダクトの 3 主軸（capability pack / Skill Registry / review team）とは区別する。3 主軸はどのフェーズにも適用できる。Skill Registry の観点別スキルが各フェーズへ配られ、review team がそれを capability pack として動かす。review team は `agents/river-review.md` と `src/lib/reviewer-orchestrator.mjs` の観点別レビュアーロールを並列実行し、結果を connected-components でマージする。

なお、いずれのフェーズでも River Review の役割は **レビュー**（問題点・リスク・不足情報の指摘）にとどまる。findings と verdict は判定素材であり、進行を **止める / 通す** 判定は PlanGate と人間（HITL）が担う。その判定はリスク階層で配分される（崖＝人間承認必須／丘＝期限付き観測／原っぱ＝自律収束と事後監査）。

ただし、ゲート判定を CI のジョブ結果として機械的に強制することはできる。GitHub Action の `gate: true`（CLI では `--gate`）を指定すると、ゲート判定が `NO_GO` なら終了コード 1、`ESCALATE` なら 3 になり、ジョブが失敗する。既定の `gate: false` では指摘を報告するだけで、指摘を理由にジョブは失敗しない。ゲート判定の導出は [ループ収束コントラクト](../reference/loop-convergence-contract.md) を参照。
