# スキルルーティングのデバッグ

スキルがトリガーされない（または頻繁にトリガーされすぎる）場合、以下のチェックを行います。

## チェックリスト

1. **スキーマ**: スキルが `npm run skills:validate` を通過することを確認する。

   ```bash
   # 正常時の出力例（抜粋）
   $ npm run skills:validate
   ✅ skills/downstream/coverage-gap/SKILL.md
   ✅ skills/downstream/flaky-test/SKILL.md
   ... (省略)
   ✅ registry paths: 119 entry path(s) resolve to existing files
   ✅ registry ids: 119 entry id(s) match their SKILL.md frontmatter id

   # 失敗時の出力例（category が無く、phase の値も不正）
   ❌ skills/team/release-outside/SKILL.md
     - /: must have required property 'category'
     - /phase: must be equal to one of the allowed values
     - /phase: must be array
     - /phase: must match exactly one schema in oneOf

   # 失敗時の出力例（applyTo 欠落）
   ❌ skills/upstream/no-applyto/SKILL.md
     - /: must have required property 'applyTo'
     - /: must have required property 'files'
     - /: must have required property 'path_patterns'
     - /: must have required property 'trigger'
     - /: must match a schema in anyOf
   ```

   失敗時の例は、`skills/` の外に作った検証用のスキルで実測した出力である（正常時の件数はリポジトリの状態で変わる）。

2. **カテゴリ/フェーズ**: `category` が現在のルーティング第一キー（`core` / `upstream` / `midstream` / `downstream`）。`phase` は後方互換エイリアスであり新規スキルでは非推奨。`skills/<category>/` 配下のスキルでは、`phase` に 2 要素以上の配列を書いた場合を除き、`phase` は `category` の値で上書きされる。詳細は [config-schema](../reference/config-schema.md) を参照。
3. **applyTo グロブ**: パターンが PR 内のパスと一致しているか確認する。

   グロブの良し悪しの例:

   ```yaml
   # 悪い例 — ルート直下しかマッチしない
   applyTo:
     - '*.ts'

   # 良い例 — サブディレクトリを含むすべての .ts ファイル
   applyTo:
     - '**/*.ts'
   ```

4. **重要度/タグ**: ランナーのフィルタが、スキルを除外するタグや重要度を使用していないか確認する。
5. **最近の変更**: スキルファイルの git履歴を確認し、ルーティングロジックが変更されていないか見直す。

## スキップの判定順

スキルは次の順に判定され、どこかで外れるとそれ以降は判定されません。最後の段だけは 4 項目をすべて判定し、外れた理由を `;` でつないで表示します。

```mermaid
flowchart TD
  L[スキルファイルの読み込み] -->|スキーマ違反| X1["読み込まれない<br/>Failed to load skill"]
  L --> T{tags に routing}
  T -->|あり| X2["外れる<br/>routing skill"]
  T -->|なし| D{"--dry-run または<br/>LLM を呼べない"}
  D -->|ヒューリスティック未対応| X3["外れる<br/>dry-run / LLM disabled"]
  D -->|それ以外| E["phase・applyTo・<br/>inputContext・dependencies"]
  E -->|不一致あり| X4[理由を併記して外れる]
  E -->|すべて一致| S[選ばれる]
```

| 段           | 表示される理由                                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 読み込み     | `⚠️  Failed to load skill <path>: <理由>`（スキップ一覧には出ない）                                                                                             |
| routing タグ | `routing skill: not an executable review skill`                                                                                                                 |
| LLM の有無   | `dry-run: LLM必須スキル（ヒューリスティック未対応）` / `LLM disabled: LLM必須スキル（対応する API キーが無い、offline、または model.provider が未対応）`        |
| 4 項目       | `phase mismatch: <スキルの phase> !== <実行の phase>`、`applyTo did not match any changed file`、`missing inputContext: <名前>`、`missing dependencies: <名前>` |

`river run` が LLM を呼べるのは、`OPENAI_API_KEY` か `RIVER_OPENAI_API_KEY` があり、`model.provider` が `openai`（既定）で、`--offline` を付けていないときだけです。例外として、[決定論的コマンド実行](../explanation/security-model.md)を有効にした実行では、`deterministicGate.command` を持つスキルは LLM を呼べなくてもこの段で外れません（`--dry-run` では外れます）。

`tags` に `agent` を持つスキルは読み込みの段で除外され、どの一覧にも出ません。

ただし、例外処理・再開・状態変更が密な差分では `unknown-coverage-review` が、`RIVER_ESCALATE_TEST_SKILLS=1` でテスト変更の無いアプリコード差分では `test-existence` と `coverage-gap` が、4 項目で外れても強制選択されます。読み込み・routing タグ・LLM の有無の段は飛び越えないため、`unknown-coverage-review` は `--dry-run` のときや LLM を呼べないときは選ばれません。

## クイックテスト

`skills resolve` は、指定したパスとフェーズで選ばれるスキルと、外れたスキルの理由を表示します。git と LLM は使いません。

```bash
node src/cli.mjs skills resolve --path src/lib/foo.ts --phase midstream
```

出力例（一部）:

```text
Resolved skills (phase=midstream, paths=src/lib/foo.ts):
  ✓ a11y-accessible-name
  ✓ design-source-conformance
  ...
Skipped:
  - adversarial-review: routing skill: not an executable review skill
  ...
  - river-review-docs: applyTo did not match any changed file; missing inputContext: fullFile
  ...
  - coverage-gap: phase mismatch: downstream !== midstream; missing inputContext: tests
  - flaky-test: phase mismatch: downstream !== midstream; applyTo did not match any changed file
```

実際の差分で確かめるときは、スキルの `applyTo` グロブに一致するファイルを変更して `--debug` 付きで実行します。出力の `Skipped skills detail:` に、外れたスキルと理由が同じ形式で並びます。

```bash
node src/cli.mjs run . --debug
```

**ゼロトリガーの症状例**: スキーマに違反したスキルは読み込みの段で落ち、どのスキップ一覧にも出ないまま一切トリガーされない。たとえば `skills/<category>/` の外に置き、`category` を書かずに `phase: release` を指定したスキルがこれに当たる。`npm run skills:validate` でエラーを確認してから再実行してください。`skills/midstream/` 配下に置いた場合は `phase: release` でも検証を通り、`phase` は `midstream` として扱われる。

一時的にグロブを既知の単一パスに絞り込んでから、ワークフローを再実行することも有効です。

スキルの選択基準や推奨スターターセットについては [スキルの選択と組み合わせ](./choose-skills.md) を参照してください。
