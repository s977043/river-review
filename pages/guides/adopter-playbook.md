# 導入プレイブック（Integration modes と段階導入）

River Review を新しいリポジトリやチームへ導入するとき、機能そのものより先に「どの経路で導入するか」「どこから gate 化するか」「観点をどう自前 skill に昇格するか」で迷いやすいです。このガイドは How-to として、その初期判断をまとめます。

このガイドは導入初期の運用判断にフォーカスします。各経路の具体的なセットアップ手順は、それぞれのガイド（[GitHub Actions](./github-actions.md) / [Skill Pack を使う](./use-skill-packs.md) / [2 段構えレビューゲート](./two-stage-review-gate.md)）を参照してください。

## 1. Integration modes（導入経路）を選ぶ

River Review は単一の導入経路ではなく、目的に応じて複数の経路があります。`.river-review.json` がどの経路で読まれるかは経路ごとに異なるため、注意が必要です。

| Mode                             | 意味                                                            |                       `.river-review.json` を読むか                       | 向いている用途                                |
| -------------------------------- | --------------------------------------------------------------- | :-----------------------------------------------------------------------: | --------------------------------------------- |
| GitHub Actions                   | CI 上で River Review runner を実行する                          |                    Yes（runner が repo root から読む）                    | PR 時点の自動レビュー                         |
| CLI / `river run`                | ローカルや任意の CI から CLI を直接実行する                     |                    Yes（runner が repo root から読む）                    | PR 前セルフレビュー、headless 実行            |
| Plugin（Claude Code / Codex 等） | エージェントのレビュー能力を skill で強化する                   | No（エージェントが skill を適用。repo ルールは `.river/rules.md` を参照） | 対話的なレビュー、エージェント駆動開発        |
| Skill adoption only              | 本体を導入せず、レビュー観点だけを自前の agent skill へ移植する |                         No（移植先の運用に従う）                          | 既存の社内 review workflow に観点だけ取り込む |

判断の目安:

- まず PR 自動レビューが欲しい → **GitHub Actions**
- 対話的にエージェントへレビューさせたい → **Plugin**
- 既存の社内 skill / workflow があり、観点だけ取り込みたい → **Skill adoption only**

> **`.river-review.json` の読まれ方**: 設定ファイルは `river run` / CLI / Action runner の経路で repo root から読まれます（`.river-review.json` / `.river-review.yaml` / `.river-review.yml` の順で探索）。Plugin 経路ではエージェントが skill を適用するため、設定ファイルは読まれません。「設定ファイルを置いたが反映されない」を避けるため、自分の経路がどちらかを先に確認してください。
>
> **`.river/rules.md` の読まれ方**: リポジトリ固有ルールの `.river/rules.md` / `.river/rules.d/*.md` は、Plugin、GitHub Actions、`river run` のどの経路でも読まれます（CLI と Action は `src/lib/local-runner.mjs` が `loadProjectRules` で読み込み、Plugin は skill の手順で読みます）。読まないのは `river skills` だけです（[リポジトリ全体レビュー](./repo-wide-review.md) 参照）。

### LLM の呼び方と課金先

経路によって、API キーの要否、課金先、使えるプロバイダが異なります。

| 経路           | LLM 用の API キー                                                         | 課金先                                             | 既定で LLM を呼ぶか                                    | 使えるプロバイダ                                          |
| -------------- | ------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| Plugin         | 不要                                                                      | ホストエージェント（Claude Code / Codex 等）の契約 | 呼ぶ（ホストのモデルがレビューする）                   | ホストが使うモデル                                        |
| GitHub Actions | `dry_run: false` のとき `OPENAI_API_KEY`（または `RIVER_OPENAI_API_KEY`） | キーを発行したプロバイダのアカウント               | 呼ばない（`dry_run` の既定は `true`）                  | OpenAI 互換の Chat Completions API のみ                   |
| `river run`    | `OPENAI_API_KEY`（または `RIVER_OPENAI_API_KEY`）                         | キーを発行したプロバイダのアカウント               | キーがあれば呼ぶ（`--dry-run` / `--offline` で止まる） | OpenAI 互換の Chat Completions API のみ                   |
| `river skills` | モデルに応じて `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GOOGLE_API_KEY`  | モデルのプロバイダのアカウント                     | いずれかのキーがあれば呼ぶ（`--dry-run` で止まる）     | OpenAI / Anthropic / Google（モデル名の接頭辞で振り分け） |

GitHub Actions と `river run` は同じレビューエンジン（`src/lib/review-engine.mjs`）を使います。`ANTHROPIC_API_KEY` や `GOOGLE_API_KEY` だけを設定しても LLM は呼ばれず、決定論的なヒューリスティックだけで結果を出します。接続先は `RIVER_OPENAI_BASE_URL` で OpenAI 互換の別エンドポイントへ変えられます。既定モデルは `gpt-4o-mini` です（`src/config/default.mjs`）。

`river skills` はスキルごとのモデル名で `src/ai/factory.mjs` がクライアントを選びます（`gpt-*` / `o1-*` → OpenAI、`claude-*` → Anthropic、`gemini-*` → Google）。費用の見積もり方は [コスト見積もりと最適化ガイド](./cost-estimation.md) を参照してください。

次の図は、目的から経路を選ぶ順序を示します。観点だけ欲しいなら Skill adoption only、対話レビューなら Plugin、PR ごとの自動実行なら GitHub Actions、ローカルで Claude や Gemini を使いたいなら `river skills`、それ以外は `river run` です。

```mermaid
flowchart TD
  Q0{"本体を入れず<br/>観点だけ欲しい?"} -->|はい| SA["Skill adoption only"]
  Q0 -->|いいえ| Q1{"エージェントと<br/>対話でレビュー?"}
  Q1 -->|はい| P["Plugin<br/>キー不要"]
  Q1 -->|いいえ| Q2{"PR ごとに<br/>CI で自動実行?"}
  Q2 -->|はい| A["GitHub Actions<br/>OpenAI 互換のみ"]
  Q2 -->|いいえ| Q3{"Claude / Gemini<br/>を使いたい?"}
  Q3 -->|はい| S["river skills"]
  Q3 -->|いいえ| R["river run<br/>OpenAI 互換のみ"]
```

### CLI の入手方法

River Review は npm パッケージを公開していません（`package.json` が `private: true`）。CLI を使うときは、River Review のリポジトリを clone して Node 22 で依存を入れ、レビューしたいリポジトリのパスを渡します。

```bash
git clone https://github.com/s977043/river-review.git
cd river-review
npm ci
npm run river -- run /path/to/your-repo --dry-run
```

`.river-review.json` と `.river/rules.md` は、渡したリポジトリのルートから読まれます。

v1.142.0 以降のプラグインには、CLI のバンドルとランチャー `scripts/plugin-river.mjs` が同梱されています。プラグインを入れていれば、clone せずに `node "<plugin root>/scripts/plugin-river.mjs" run .` でも実行できます（[プラグインから QA の証拠を監査する](./plugin/qa-evidence.md) 参照）。

## 2. Rollout policy（段階導入）

最初から blocking gate にすると、false positive で開発速度が落ちやすいです。経路ごとに次の順で段階的に締めるのが安全です。

**GitHub Actions**: Action には `fail-on` / `warn-on` の入力がありません。締め方は `dry_run` と `gate` の 2 つです（`runners/github-action/action.yml`）。

1. **既定（`dry_run: true`、`gate: false`）**: LLM を呼ばず、決定論的なヒューリスティックの結果を PR コメントに出す。ジョブは失敗しない。
2. **LLM レビュー（`dry_run: false`、`gate: false`）**: `OPENAI_API_KEY` を渡して LLM レビューを有効にする。ジョブはまだ失敗しない。ノイズ量と有用性を観察する。
3. **blocking gate（`dry_run: false` のまま `gate: true`）**: ゲート判定を終了コードにする。`GO` / `GO_WITH_OBSERVATION` は 0、`NO_GO` は 1、`ESCALATE` は 3 で、0 以外ならジョブが失敗する。必須チェックにするとマージを止められる。`dry_run: true` のまま `gate: true` にすると、レビューが実行されないため判定は `NO_GO`（`NOT_EXECUTED`）になり、毎回失敗する。

**CLI（`river run`）**: フラグを付けなければ、指摘があっても終了コードは 0 です。重大度で止めるときは `--warn-on` / `--fail-on` を足します。

1. **フラグなし**: 結果を見るだけ。終了コードは常に 0。
2. **`--warn-on major`**: `major` の指摘で終了コード 2 を返す。`--fail-on` を省いても既定の `critical` が効くため、`critical` の指摘があれば終了コード 1 になる。CI では 2 も失敗扱いになるため、`major` を警告に留めたいなら終了コード 2 だけを許容し、1 は失敗のまま扱う分岐を書く。
3. **`--fail-on critical`**: `critical` の指摘で終了コード 1 を返す。`--warn-on` を省いても既定の `major` が効くため、`major` の指摘があれば終了コード 2 になる（2 の `--warn-on major` だけを付けたときと同じ結果）。`critical` だけで止めたいなら、ここでも終了コード 2 を許容する分岐が要る。`--warn-on` と併用でき、`--gate` を足すとゲート判定も終了コードに反映される（厳しい方が優先）。

**Plugin**: 対話的なレビューのため、ジョブを止める仕組みはありません。CI で止めたい場合は GitHub Actions か CLI を併用します。

ノイズを抑える初期設定の例:

- 対象スキルを小さな公式 [Skill Pack](./use-skill-packs.md) から始める（`--skill-set` で限定）。
- 変更に関係するアーティファクト・ファイルにだけ当てる（[リポジトリ全体レビュー](./repo-wide-review.md) のチューニング）。
- ラベルによる実行制御（`prLabelsToIgnore`）で対象 PR を絞る。
- まず [2 段構えレビューゲート](./two-stage-review-gate.md) の「PR 前ローカル + PR 後ラベル付き自動実行」から始める。

## 3. 観点を skill / fixture / suppression へ昇格する

導入後の運用では、レビュー結果を次の単位で資産化すると陳腐化を防げます。

- **accepted（有用だった指摘）**: 繰り返し出したい観点なら skill として明文化する（[スキルを追加する](./add-new-skill.md)）。
- **false positive（誤検出）**: 決定論で判定できる誤検出は skill の fixture（false-positive guard ケース）として固定し、回帰を防ぐ。プロジェクト固有の抑制は [suppression memory](./repo-wide-review.md#false-positive-suppression-memory)（`suppression-feedback` の運用）で扱う。
- **missed issue（見逃し）**: 拾えなかった観点は新しい fixture（happy path）と skill 観点に落とす。

この昇格ループにより、AI レビューの判断を「再現可能な検査」へコード化していきます。判断単位の詳細は [スキルの選択と組み合わせ](./choose-skills.md) と [スキル作成ガイド](./write-a-skill.md) を参照してください。

## 4. Skill adoption only の drift 検知

観点を自前 skill へ移植する「Skill adoption only」では、上流（River Review）が skill を改善しても移植先が気づけず、時間とともに陳腐化します。これを機械的に検知する足場が2つあります。

- **skill manifest**: `docs/data/skill-manifest.json` に各 skill の `id` / `path` / `checksum`（内容ハッシュ）が記録される。移植元 skill の checksum を自分のコピーと突き合わせれば、上流が変わったかを CI で自動検知できる。
- **release notes の "Skills changed"**: 各リリースのノートに、前リリースから変わった skill（Changed / Added / Removed）が列挙される。どの観点を見直すべきかをリリース単位で追える。

ローカルでも `npm run skills:changelog -- --base <前タグ> --head <タグ>` で同じ差分を確認できます。

## よくある失敗と対処

| 失敗                                                    | 原因                                                | 対処                                                                         |
| ------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------- |
| 設定ファイルを置いたが反映されない                      | Plugin 経路では `.river-review.json` を読まない     | 経路を確認し、Plugin 経路では `.river/rules.md` を使う（§1）                 |
| gate 化が早すぎて開発が止まる                           | 最初から blocking                                   | comment-only から段階導入する（§2）                                          |
| 社内 skill と観点が重複する                             | 責務分界が未定義                                    | Skill adoption only か Plugin かを決め、重複観点はどちらかに寄せる（§1, §3） |
| Action に `ANTHROPIC_API_KEY` を渡したが LLM が動かない | Action と `river run` は OpenAI 互換 API だけを呼ぶ | `OPENAI_API_KEY` を渡す。Claude を使うなら Plugin か `river skills`（§1）    |
| `gate: true` にしたらジョブが毎回失敗する               | `dry_run: true` のままでレビューが実行されていない  | `dry_run: false` にしてから `gate: true` にする（§2）                        |

## 関連

- [GitHub Actions で River Review をセットアップする](./github-actions.md)
- [Skill Pack を使う](./use-skill-packs.md)
- [2 段構えレビューゲート（PR 前 + PR 後）](./two-stage-review-gate.md)
- [リポジトリ全体を踏まえたレビューの導入とチューニング](./repo-wide-review.md)
- [スキルの選択と組み合わせ](./choose-skills.md)
