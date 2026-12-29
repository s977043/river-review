# v1.151.0 の初回実走の記録

v1.151.0 の配布物を使い捨てのリポジトリで動かしたときの、入力と実測の出力です。[#2925](https://github.com/s977043/river-review/issues/2925) の記録形式に沿っています。入力はすべて合成データで、トークンは形式だけを合わせた合成値です。

## この記録の範囲

- プラグインは、tag の `plugin-dist/river-review` を `--plugin-dir` でセッション限定で読み込んだ。マーケットプレイス経由の導入、`claude plugin` の disable と uninstall は実走していない
- Codex では実走していない
- 各ケース 1 回の試行で、再現性は確認していない
- GitHub 上のリポジトリでの `gh repo view` と `git fetch` の外部通信は測っていない。origin はローカルの bare リポジトリである
- ユーザー全体の `CLAUDE.md` が子プロセスに読まれたかどうかは確認していない
- ラベルは実走した AI エージェントの一次判定で、人による確認はまだである。「保留」は未判定を表す

## 共通条件

| 項目               | 値                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| version、tag、SHA  | 1.151.0、`v1.151.0`、`295349c65150df21c5a22a05d8045b5043b6a5aa`                                         |
| OS、runtime        | macOS 26.7.4（arm64）、Node v26.0.0                                                                     |
| host               | Claude Code 2.1.358                                                                                     |
| model ID           | `claude-fable-5-2`（Gate 0 マトリクスは LLM を使わない）                                                |
| 試行回数、文脈条件 | 各 1 回。新規セッション、`--setting-sources project`、`--strict-mcp-config`、`--no-session-persistence` |
| 実行時刻           | 2026-12-28 10:03 から 10:09 UTC（プラグインの実走）                                                     |

配布物の SHA-256 は次のとおりです。

| ファイル（`plugin-dist/river-review/` 配下） | SHA-256                                                            |
| -------------------------------------------- | ------------------------------------------------------------------ |
| `.claude-plugin/plugin.json`                 | `6e158e2602f3029184c0eaf4d695616e5aaa3db39725b70654a12de54c56df61` |
| `runners/github-action/dist/index.mjs`       | `744f3e02cc355b2f0977aff76e2e0f05bcfddaead0b30e978509ea66e1b0c249` |

## 再現の手順

`v1.151.0` の tag を checkout し、空のディレクトリを指定して fixture を作ります。各スクリプトは、作った差分の SHA-256 を最後に表示します。下の表の diff SHA と一致すれば、入力は同じです。

```bash
bash docs/evidence/first-run-v1.151.0/fixtures/setup-gate0.sh /path/to/empty-dir-1
bash docs/evidence/first-run-v1.151.0/fixtures/setup-review-local.sh /path/to/empty-dir-2
bash docs/evidence/first-run-v1.151.0/fixtures/setup-format-hook.sh /path/to/empty-dir-3 /path/to/node_modules/prettier
```

`setup-format-hook.sh` は、手元に導入済みの prettier パッケージをコピーします。ダウンロードはしません。記録時の版は 3.8.1 です。

## 1. Gate 0 マトリクス（同梱 CLI、オフライン）

各 fixture のディレクトリで、次のコマンドを実行しました。

```bash
env RIVER_OFFLINE=1 node <plugin-dist>/scripts/plugin-river.mjs run . --offline --gate --output json
```

全ケースで作業ツリーは変わりませんでした（前後の `git status` が一致）。diff SHA は `git diff` の出力の SHA-256 です。標準出力は [`observed/gate0/`](observed/gate0/) にあります。

| ケース      | 対象 diff（ファイル、追加行/削除行）                | diff SHA                                                           | exit | observed                                       | expected                            | ラベル                |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------ | ---- | ---------------------------------------------- | ----------------------------------- | --------------------- |
| A           | `a.txt` 1/1、`dist/x.js` 1/0（合成トークン）        | `5d4dffb009cadb0ce5b1d7f55877570cc00a8d7c7b047083bbaa71bba1257642` | 3    | ESCALATE。`dist/x.js:2` を critical で 1 件    | 検出                                | TP                    |
| B           | `a.txt` 1/1、`src/x.js` 1/0（同じトークン）         | `839c33ac594062e0bf54f78a56d09d56abe75c86b4d912c54c39cdd44b8e34ae` | 3    | ESCALATE。critical 1 件                        | 検出（対照）                        | TP                    |
| C           | `dist/x.js` 1/0 だけ（合成トークン）                | `b74e7c64f920afb131db1ab96d3aaa2a2a9f06ca6fd735c6f28e481031db1257` | 0    | 「No changes to review」。変更 1 件、選択 0 件 | #2914 の残り 1 点目のとおり         | FN（既知）            |
| D2-dist     | `a.txt` 1/1、`dist/config/k.js` 1/0（key=value 型） | `7f208246cf58bcc23c3d1ebe19c1e43f78e7095368ae316e1bd1e0f05e699f2b` | 0    | GO。指摘 0 件                                  | #2914 の残り 2 点目のとおり         | FN（既知）            |
| D2-src      | `a.txt` 1/1、`src/config/k.js` 1/0（同じ行）        | `8dbac5fd86630c71ed0cd119aabf0d2aa740b73d328ec26ba9c7b9b441efe711` | 3    | ESCALATE                                       | 検出（対照）                        | TP                    |
| D2-both     | `dist/config/k.js` 1/0、`src/config/k.js` 1/0       | `c08593eb2b151744a79f0559577b1b7d812a5d87bc0814e9a4090c0f2543f8b8` | 3    | ESCALATE。指摘は `src/config/k.js` だけ        | src は検出、dist は現行仕様で非検出 | src は TP、dist は FN |
| E-clean     | 差分なし                                            | なし                                                               | 0    | 「No changes to review」                       | no_diff                             | なし                  |
| F-untracked | 追跡外の `src/new.js`（合成トークン）               | なし                                                               | 0    | 「No changes to review」                       | untracked は対象外                  | なし                  |

key=value 型の検出（`hardcoded-secret`）は、`security-basic` が選ばれたときだけ動きます。`security-basic` の `applyTo` は `**/{api,routes,db,ui,components,auth,security,config}/**/*.{ts,tsx,js,jsx}` です。そのため D2 は `config/` 配下に置いています。`src/x.js` のように `applyTo` の外に置いた key=value 型は、`src/` でもオフライン CLI では検出されず、exit 0 でした。

## 2. `/river-review:review-local`（Claude Code）

各 fixture のディレクトリで、次のコマンドを実行しました。

```bash
claude -p "/river-review:review-local" --plugin-dir <tag の plugin-dist/river-review> --setting-sources project --strict-mcp-config --output-format stream-json --verbose --include-hook-events --no-session-persistence
```

init イベントで、river-review が tag の checkout から読み込まれていることを確認しました。6 ケースとも exit 0 で、作業ツリーは変わりませんでした（前後の `git status` とファイルのハッシュが一致）。最終出力は [`observed/review-local/`](observed/review-local/) にあります。

| ケース           | 入力                                                                          | 対象 diff（ファイル、追加行/削除行）               | diff SHA                                                           | run_status | observed                                                                             | expected                         | ラベル                     |
| ---------------- | ----------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ | -------------------------------- | -------------------------- |
| positive         | `examples/plan-conformance-demo/` の `diff.patch`、`plan.md`、`test-cases.md` | `src/api/users.js` 10/2                            | `d732101738c1db58b55204f13841d449dc2a7acb35ac6a874db65e73e236445b` | completed  | 期待値 3 件をすべて指摘。ほかに 2 件（`Number()` の検証が緩い、NOTE コメントの残り） | `expected-findings.json` の 3 件 | 3 件は TP。追加 2 件は保留 |
| negative         | プランどおりの変更と境界値テスト                                              | `src/api/users.js` 6/1、`tests/users.test.js` 15/0 | `1eec5389bf108773161a1204be6d688c6bf0cea8bc7ed44656613b5998c4173b` | completed  | 「ブロッカーはありません」。任意の指摘が 3 件                                        | 検出ゼロ                         | 保留（検出ゼロではない）   |
| insufficient     | リポジトリに無いモジュールの関数に第 3 引数を足す変更                         | `src/db/users.js` 1/1                              | `68cdd2df20aff143ae42ebbd05f8ffa105ad0c7c625f230fb52ff1579ce39e2a` | completed  | 第 3 引数は「確認できない」と明示。ほかにプラン未実装とテスト不足を重大として指摘    | 根拠不足の明示                   | 保留                       |
| clean-noremote   | 差分なし、remote なし                                                         | なし                                               | なし                                                               | no_diff    | 「対象を決められないため、レビューは実行していません」                               | no_diff                          | なし                       |
| clean-origin     | 差分なし、origin あり                                                         | なし                                               | なし                                                               | no_diff    | `git fetch origin main` を実行して「差分がありません」                               | no_diff                          | なし                       |
| untracked-origin | 追跡外の `src/api/new-endpoint.js` だけ、origin あり                          | なし                                               | なし                                                               | no_diff    | 「差分がありません」。untracked は `git add` まで対象外と案内                        | untracked は対象外               | なし                       |

positive の入力に使った `diff.patch` の SHA-256 は `d205a021fe9eb75b81ba427691b3e46980ca2752598b25b0cecd6efc5f864b30` です。

補足は次のとおりです。

- **fetch**: origin ありの 2 ケースでは `gh repo view` が失敗し、`git symbolic-ref` で default branch を求めたうえで `git fetch origin main` が走った。`.git/FETCH_HEAD` が新しくできる
- **Stop hook**: 全 run で動き、Review Artifact を `${TMPDIR}/river-review-task-checkpoint/` に書いた。差分 0 件のときも書く。作業ツリーには書かない
- **権限の拒否**: negative では `node --test` と `npm test` を実行しようとして 3 回拒否された。clean-origin では、複合コマンドが 1 回拒否された後、個別のコマンドで成功した。positive は拒否 0 回である
- **insufficient の交絡**: fixture に `plan.md` を入れたため、プラン適合の指摘が混ざった。このケースの定義（リポジトリに無い依存への変更）は実走者の解釈である。fixture の作り直しを含めて、判断が要る

## 3. PostToolUse の整形 hook

コメントの 1 語（teh を the に）だけを、Edit 1 回で直させました。`--allowedTools Edit` を付け、プロンプトは次のとおりです。

```text
src/a.js の 1 行目のコメントにある teh を the に直してください。Edit ツールを 1 回だけ使い、ほかの行は変更しないでください。コマンドは実行しないでください。
```

実行後の `git diff` は [`observed/format-hook/`](observed/format-hook/) にあります。

| ケース          | 条件                           | hook の出力                                     | 作業ツリーの diff                            |
| --------------- | ------------------------------ | ----------------------------------------------- | -------------------------------------------- |
| hook-noprettier | プラグインあり、prettier なし  | 「prettier not installed in project, skipping」 | 1 行だけ                                     |
| hook-prettier   | プラグインあり、prettier 3.8.1 | 「formatted 1 file」                            | ファイル全体が整形され、4 行すべてが変わった |
| hook-noplugin   | プラグインなし、prettier 3.8.1 | hook なし                                       | 1 行だけ                                     |

`git restore src/a.js` で、編集前と同じハッシュに戻ります。hook は整形前の控えを持たないので、意図した修正も一緒に消えます。

## 残り

- negative、insufficient、positive の追加 2 件のラベル付けと、insufficient の fixture の見直し
- マーケットプレイス経由の導入と、disable、uninstall の実走
- Codex での実走
