---
title: アーキテクチャ解説と日本語リファレンス
---

**チームの判断基準を、コードに。**

River Review（RR）は、AI 支援開発で生まれる成果物を、チームが所有する基準でレビューする OSS フレームワークです。このガイドでは、設計思想、実行経路、判断の責任境界、チーム固有の Skill の育て方を一続きに理解できます。

## 読む目的から選ぶ

- まず使う: [クイックスタート](../guides/quickstart.md) → [2 段構えレビューゲート](../guides/two-stage-review-gate.md)
- 設計を理解する: [コンセプト](./concept.md) → [Judgment Placement](./judgment-placement.md) → [アーキテクチャ](./river-architecture.md)
- 検証を運用する: [W チェック](../guides/w-check.md) → [QA Evidence（Experimental）](../guides/plugin/qa-evidence.md)
- チームの基準を作る: [代表スキルのショーケース](../guides/representative-skills.md) → [スキル作成ガイド](../guides/write-a-skill.md) → [スキルのライフサイクル](./skill-lifecycle.md)

このページは概念を結び付ける横断ガイドです。コマンドの引数、機能の安定性、スキーマ、対応環境はリンク先の正本に従います。

## なぜレビューを判断資産にするのか

AI によって実装が速くなっても、変更が要件を満たすか、設計上の制約を守るか、受け入れてよいかを確認する責務は残ります。同じ判断を毎回 PR コメントや会話で説明すると、判断の根拠が個人に依存し、次の変更で再利用できません。

RR の中核思想は **Review Judgment as Code** です。レビューの基準、適用条件、根拠、責任境界を Skill として明示し、バージョン管理し、評価します。目指すのは単に指摘数を増やすことではなく、チームが判断の品質を継続的に改善できる状態です。

RR は既存のテスト、静的解析、アーキテクチャ検査を置き換えません。責任を伴う設計判断や不可逆な操作の承認も代替しません。

## コアモデルと実行経路

レビュー対象は要件・設計・計画・差分・テスト・報告です。Skills はチームの判断基準を定め、Gates がその基準を適用します。Riverbed は過去の判断や指摘の抑制ルールを保持します。

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "padding": 12}}}%%
flowchart TD
  A["対象"] --> G["Gates<br/>判断基準を適用"]
  S["Skills"] --> G
  M["Riverbed"] -.-> G
  G --> E["Findings / Evidence<br/>Verdict"]
  E --> C["Caller / Human<br/>採否・反復・承認"]
```

図は責務を示す概念図であり、すべての実行経路が同じランタイムや記憶層を使うことを意味しません。実行面は次のように区別します。

- Claude Code / Codex の通常のプラグイン利用: ホストのモデルが同梱 Skill を適用する。RR 専用の追加 LLM API キーは不要である。
- CLI / GitHub Actions: CLI を正規実行面とし、Action はそのアダプターとなる。LLM を使うヘッドレス実行にはプロバイダーの API キーが必要である。dry-run やフォールバックは実際の LLM レビューとは区別する。
- Riverbed Memory: 過去の判断、抑制理由、前提を再利用する。v1 は実装済みであり、外部データストアを利用する v2 は計画段階である。

詳細は [アーキテクチャ](./river-architecture.md)、[プラグイン導入](../guides/plugin/install.md)、[Riverbed Memory](./riverbed-memory.md) を参照してください。

## 判断を適切な層に配置する

Judgment Placement は、判断の性質に応じて、再現性、説明可能性、安全性を維持できる評価層を選ぶ原則です。

- **Deterministic**: 型、テスト、スキーマ、依存方向など、機械的に検査できる事実。
- **Heuristic**: 明示ルールで検出できる一時対応や既知の危険パターン。
- **Agentic Review**: Plan と Diff の整合、設計意図など、意味や文脈が必要な判断。
- **Human Judgment**: 認可境界、個人情報、課金、不可逆な変更など、責任を伴う判断。

繰り返し発生する指摘は、条件を明示できる場合にテストや checker へ移すことを検討します。既存の checker が判定できる内容を LLM に再実装させません。安全性が後退する場合は移行しません。

リスクに応じた人間監督の詳細は [Human Judgment Focus](./human-judgment-focus.md) と [Judgment Placement](./judgment-placement.md) が正本です。

## レビューの流れと Skill の選択

ソフトウェア開発ライフサイクル（SDLC）のレビューは、上流（要件・設計・計画）、中流（実装・差分）、下流（テスト・運用・報告）に分かれます。CLI の `review plan`、`review exec`、`review verify` はこれとは別の実行契約です。

`river review verify` は引数を受け付け、出力形式を検証します。既存のレビューを再監査する処理は未実装です。正しい引数を指定しても W チェックは実行されず、終了コード `3` を返します。

```mermaid
flowchart TD
  D["CLI: Diff / Artifact"] --> R["phase / applyTo / context / dependencies"]
  R --> S["選択された Skill"]
  R --> X["除外された Skill と理由"]
  S --> P["Planner（任意）・Runner"]
  P --> F["Findings と実行記録"]
  F --> C["Caller が採否を判断"]
  F -.-> W["任意の W チェック<br/>review verify の実行処理は未実装"]
  W -.-> C
```

CLI の Review Team では、`--reviewers auto` を指定すると、差分とリスク信号を基に観点別レビュアーが選ばれます。ロールをカンマ区切りで明示することもできます。選ばれたロールは並列に実行され、指摘が統合されます。詳細は [Review Team](./river-architecture.md#review-team観点別レビュアーの並列実行) を参照してください。各ロールは判断材料を出すものであり、独立した承認主体ではありません。部分的な失敗や未実行を合格に数えないことが重要です。

Progressive Disclosure は必要な情報だけを読み込む設計方針です。メタデータ専用ローダーや本文・参照情報の明示的な分離には未完の項目もあります。設計上の理想形と現行実装は [Progressive Disclosure](./progressive-disclosure.md) で区別しています。

実行経路の詳細は [フェーズ別レビュー](../guides/run-phase-specific-review.md)、[スキルルーティングのデバッグ](../guides/debug-skill-routing.md)、[verify CLI 仕様](../reference/cli-review-verify-spec.md) を参照してください。

## レビューと QA を分離する

レビューは成果物の問題、根拠、リスクを提示します。QA 実行は受入条件に対する振る舞いを実際に確かめます。QA Evidence 監査は提示された証拠の不足や矛盾を調べます。これらを同じ合否として扱いません。

### Experimental な機能の境界

現行の [QA Evidence ガイド](../guides/plugin/qa-evidence.md) に記載された初版では、受入条件（AC）の母集団と QA 実行者の独立性を確認できません。そのため、どの AC も verified にならず、完了判定は `UNVERIFIED` などになります。artifact 参照の解決は macOS 11 以降に限られ、GitHub Action から QA 入力は渡されません。QA 監査と完了判定はレビューの score、gate、終了コードを変更しません。

Review Coverage も Experimental かつ observe-only です。指摘がないことは、必要なレビューがすべて完了したことを意味しません。

証拠を受理したこと、テストが PASS と報告されたこと、AC が verified になったこと、変更の承認は別の状態です。実行されなかった確認や取得できなかったログは、未確認として残します。

## 実践例—認可条件を変更する PR

以下は説明用の架空のシナリオであり、RR の実測結果ではありません。注文 API に「他の組織の注文を閲覧できない」という受入条件を追加するとします。

1. 上流: 対象 API、組織境界、変更しない範囲、受入条件と検証方法を Plan に記録する。
2. 中流: 既存テストや型チェックを実行し、RR で Plan と Diff の整合、認可条件、失敗パスの欠落をレビューする。
3. 下流: QA 実行で同一組織・他組織・未認証などの期待結果を確かめ、対象 revision とログを残す。
4. 証拠監査: 提示された証拠の不足や矛盾を確認する。実行結果を取得できない場合は PASS と扱わない。
5. 採否: Caller が指摘の採否と理由を記録し、認可境界の変更は人間の承認に戻す。

RR が返す verdict や gate の結果は、実行許可や merge の権限そのものではありません。判断材料を出す主体と、変更を受け入れる責任主体を分けます。

## Skill を理解し、育てる

実在する `logging-observability` は、例外が握りつぶされ、障害時に原因を追跡できなくなる問題を扱う Skill です。次はレビュー観点を説明するために単純化した差分です。

```diff
+ try {
+   await saveOrder(order);
+ } catch (error) {
+   // ignore
+ }
```

指摘の根拠は空の catch です。影響は障害を検知・追跡できなくなる可能性であり、最小の改善は文脈付きログと適切な例外処理です。一方、意図した無視が明示されている場合、ログや例外伝播がすでにある場合などは、抑制条件の対象です。実際の fixture と期待出力は [代表スキルのショーケース](../guides/representative-skills.md) を参照してください。

チームで新しい Skill を作る際は、既存の Skill と重複しない1つの観点を選びます。まず既存のテストや checker で検査できないかを確かめ、Skill が必要な場合は対象、指摘条件、抑制条件、扱わない範囲、根拠を明示します。

```mermaid
flowchart TD
  J["判断基準を定義"] --> T["fixture / golden: 検出例・非検出例"]
  T --> E["比較評価: WITH / WITHOUT または旧版 / 新版"]
  E --> O["誤検知・見逃し・重大な回帰・コスト"]
  O --> J
```

Skill が発火しただけでは有効性の証明にはなりません。同じ case、model、runtime、effort で比較し、候補が発火しない場合や比較ケースが不足する場合は `INCONCLUSIVE` とします。作成の手順は [スキル作成ガイド](../guides/write-a-skill.md)、評価は [スキルのライフサイクル](./skill-lifecycle.md) を参照してください。

## 日本語リファレンスへの入口

導入や運用時に迷ったら次の正本を参照してください。プラグイン配布 Skill と CLI が利用する詳細レビュー Skill は別の一覧です。変更される件数や完全な列挙はここに複製しません。

### 実行・導入

- [プラグイン導入](../guides/plugin/install.md): Claude Code / Codex の導入と配布範囲。
- [コマンド・エージェント・スキル](../guides/plugin/commands-and-skills.md): 実際に使えるプラグインの一覧。Codex には Claude Code のスラッシュコマンドとサブエージェントが配布されない。
- [Runner CLI リファレンス](../reference/runner-cli-reference.md): CLI のオプションと挙動。
- [GitHub Actions](../guides/github-actions.md): CI 実行に必要な設定。

### Skill・判断・証拠

- [Skills Catalog](../reference/skills-catalog.md): Skill ID、適用条件、Skill Pack。
- [スキルスキーマ](../reference/skill-schema.md): メタデータと定義。
- [Review Artifact](../reference/review-artifact.md): 構造化されたレビュー実行記録。
- [安定インターフェース](../reference/stable-interfaces.md): Stable / Beta / Internal などの契約と終了コード。
- [既知の制限](../reference/known-limitations.md): 現在の制約。
- [用語集](../reference/glossary.md): 用語の定義。

## このガイドの参照基準

初版は [v1.142.0 の main](https://github.com/s977043/river-review/tree/72f095d64ce18a9b8b6a25a88e03027580bb7526)（2026-12-07 確認）を基に編集しました。製品の最新仕様は各節の正本を参照してください。図は責務の概念図、実践例は説明用であり、実行済みの検証結果ではありません。

変更時は特に QA / Review Coverage の実装状態、プラグイン配布範囲、判断と承認の境界が正本と一致するか確認します。
