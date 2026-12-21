# 計画と実装を見比べるレビュー例

[English](./plan-conformance-demo.en.md)

ユーザー情報を取得する API に入力チェックを追加しました。テストは通っています。この変更をマージしてよいでしょうか？

このデモでは、承認済みの計画と差分を読み、レビューの指摘例と見比べます。インストールや API キーは不要です。

## 承認済みの計画

`GET /api/users/:id` には、次の 3 つの要件があります。

1. `id` は正の整数だけを受け付ける。
2. 成功時は従来の `{ user: { id, name } }` 形式を保つ。
3. 不正な入力には HTTP 400 と `{ error: "invalid id" }` を返す。

テストでは負数、ゼロ、整数に変換できない文字列を試し、成功時のレスポンス形式も確認します。

## 実装の差分

`src/api/users.js` から、入力チェックと成功時の処理を抜粋しました。

```diff
- const id = req.params.id;
+ const id =
+   Number(req.params.id);
+ if (!Number.isInteger(id) ||
+     id <= 0) {
+   return res.status(500)
+     .json({
+       message:
+         "validation failed"
+     });
+ }
```

```diff
- return res.status(200)
-   .json({ user });
+ return res.status(200)
+   .json({
+     id: user.id,
+     name: user.name
+   });
```

## 通ったテストが確認したこと

唯一のテストは、`GET /api/users/1` が HTTP 200 を返すことだけを確認しています。

`/api/users/0` を呼ぶと何が返るでしょうか。成功時に既存のクライアントは `response.user.name` を読めるでしょうか。

## レビューの指摘例

### Critical — 入力エラーがサーバー障害に見える

`0` は入力チェックで弾かれますが、返るのは HTTP 500 です。要件 3 に合わせて HTTP 400 を返し、本文も `{ error: "invalid id" }` に直します。

### Major — 既存のクライアントが名前を取得できない

HTTP 200 でも、本文が `{ id, name }` になると `response.user` が存在しません。要件 2 に沿って `{ user }` に戻し、テストでも `response.user.name` の値を確認します。

### Major — 境界値のテストがない

正常系のテストは新しいエラー処理を通りません。`-1`、`0`、`abc` をそれぞれ指定し、HTTP 400 とエラー本文を確認するテストを追加します。

## 自分の変更をレビューする

[プラグインを導入する](./plugin/install.md) で、Claude Code または Codex への導入から初回レビューまで進められます。
