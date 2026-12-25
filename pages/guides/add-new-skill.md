---
title: スキルを追加する（最短手順）
---

River Review に新しいスキル（`skills/**/*.md`）を追加して、検証し、ローカルで動かすまでの **最短パス** をまとめます。

より詳しい書き方（アンチパターン、Evidence、Non-goals、誤検知ガードなど）は `pages/guides/write-a-skill.md` を参照してください。

## 0) どちらの作業かを選ぶ

このページの手順は River Review 本体（このリポジトリ）の `skills/` にスキルを足すコントリビュート向けです。自チームのリポジトリでレビュー観点を足したいだけなら、本体へのスキル追加は要りません。

```mermaid
flowchart TD
  Q{観点を足す先} -->|River Review 本体| A["このページの手順<br/>skills/ に追加して PR"]
  Q -->|自チームのリポジトリ| B{書きたいもの}
  B -->|チームのルール文| C[".river/rules.md"]
  B -->|Agent Skills の SKILL.md| D["river skills import<br/>→ river skills"]
```

自チームのリポジトリでは、書きたいものに応じて `.river/rules.md` か `river skills import` を使います。

### 自チームのリポジトリで観点を足す場合

- **チームのルールを文章で足す**: `.river/rules.md`（と `.river/rules.d/*.md`）に書く。`river run`（GitHub Action を含む）はこのファイルを読み、レビューのプロンプトに含める。書く内容は [チームで使う準備](./plugin/team-setup.md) を参照する。
- **Agent Skills 形式の `SKILL.md` を持っている**: `river skills import` で `.agents/skills` / `.github/skills` / `.claude/skills` から River Review 形式に変換する。書き出し先の既定は `skills/agent-skills/` である。
  - サブコマンドを付けない `river skills` は、対象リポジトリの `skills/` 配下を読み込んで差分をレビューする。
  - 手順は [スキルを import / export / list する](./manage-skills-cli.md) を参照する。

`river run` が選ぶスキルは River Review 同梱の `skills/` に限られます。自チームのリポジトリに `skills/` を置いても、`river run` のスキル選択には入りません。

## 1) 配置ディレクトリを選ぶ

前提として Node.js が必要です（このリポは `node --test` を使用する）。依存を入れていない場合は `npm ci` を実行します。

スキルは `skills/<category>/<skill-id>/SKILL.md` に置きます。`<category>` はスキルの `category` フィールドと同じ値（`core` / `upstream` / `midstream` / `downstream`）にします（例: `category: midstream` → `skills/midstream/<skill-id>/SKILL.md`）。

特定の外部ライブラリやフレームワークを対象にしたスキル、コアメンテナー以外から提供されたスキルも、同じディレクトリに置きます。区別は `tags` に `community` を付けて表します（例: `skills/midstream/nextjs-app-router-boundary/SKILL.md`）。推奨セットに入れるかどうかは `skills/registry.yaml` の `recommended` で決めます（基準: `pages/guides/governance/skill-policy.md`）。

## 2) ひな形からスキルを作る

1. `skills/_template.md` をコピーして、選んだディレクトリに `SKILL.md` として置く。`npm run create:skill` で対話しながら生成してもよい（`upstream` / `midstream` / `downstream` のみ。`prompt/` や `eval/` も作られる）。
   - 例: `skills/midstream/my-skill/SKILL.md`
2. YAML frontmatter を最低限埋める（必須フィールドは `schemas/skill.schema.json` を参照する）。
   - `id`: 一意な ID（例: `my-skill`）
   - `name`: スキル名
   - `description`: 何を検知/指摘するか（短く）
   - `category`: `core` / `upstream` / `midstream` / `downstream` のいずれか（ルーティングの第一キー）
   - `applyTo`: 対象ファイルの glob（まずは狭めるのが推奨）。`files` / `path_patterns` も別名として利用可能。
   - `phase`: 後方互換が必要な場合のみ併記する（新規スキルでは `category` のみで十分）

メタデータの詳細定義は `pages/reference/metadata-fields.md` を参照してください。

## 3) スキーマ検証を通す

```bash
npm run skills:validate
```

失敗したら、エラーメッセージに出るフィールド（必須欠落/enum 不一致など）を修正して再実行します。validator が判定する項目は [スキル作成ガイドの「validator が見るもの」](./write-a-skill.md#validator-が見るもの) を参照してください。

## 4) `skills/registry.yaml` に登録する

`skills/registry.yaml` の `skills:` に、新しいスキルのエントリを足します。同じカテゴリの既存エントリを 1 件コピーし、`id` と `path`（例: `skills/midstream/my-skill/SKILL.md`）、手で管理するフィールド（`recommended` と `description`）を書き換えます。

`id` / `version` / `name` / `category` / `phase` / `tags` / `severity` は SKILL.md の frontmatter から生成されるフィールドです。手で合わせずに、次のコマンドで同期します。

```bash
npm run skills:registry
```

生成コマンドは、frontmatter にあるフィールドの行がエントリに無いと失敗します。既存エントリをコピーするのはそのためです。

続いて、スキル manifest（`docs/data/skill-manifest.json`。スキルを個別に取り込んだ利用者が上流の変更を検知するための一覧）を更新します。

```bash
npm run skills:manifest
```

`skills/**/*.md` をコミットすると、lint-staged が上の 2 つのコマンドを実行し、生成物をコミットに含めます。CI と同じ確認は次のとおりです。

```bash
npm run skills:validate          # registry の path と id が SKILL.md と一致するかも検査する
npm run skills:registry:check    # registry の生成フィールドが古くないか
npm run skills:manifest:check    # skill manifest が古くないか
```

registry に登録していない SKILL.md は、`npm run skills:validate` で `⚠️ ... SKILL.md exists but is not listed in skills/registry.yaml` という警告になります。

## 5) スキルが選ばれるか確かめる（LLM なし）

`skills resolve` は、指定したパスとフェーズでどのスキルが選ばれ、どのスキルがなぜ外れたかを表示します。git と LLM は使いません。

```bash
node src/cli.mjs skills resolve --path src/foo.ts --phase midstream
```

ポイント:

- `applyTo` が `--path` にマッチしないと、そのスキルは `applyTo did not match any changed file` で外れる。
- `inputContext` を付けている場合、`--context` に含まれないとスキップされる（`skills resolve` の既定は `diff` のみ）。
  - 迷う場合は、まず `inputContext: [diff]` から始めるのが安全である。
- `river run --dry-run` は、ヒューリスティック実装のあるスキルだけを実行する。新しく書いたスキルは `dry-run: LLM必須スキル（ヒューリスティック未対応）` で外れるため、選ばれるかどうかの確認には使えない。

外れる理由の読み方は [スキルルーティングのデバッグ](./debug-skill-routing.md) を参照してください。

## 6) PR に含める最小チェック

- `npm run skills:validate`
- `npm run skills:registry:check` と `npm run skills:manifest:check`
- `npm test`
- 可能なら、誤検知ガード/Non-goals の確認観点（何を言わないか）
