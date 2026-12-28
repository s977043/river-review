# 保守変更のペア比較（Shadow）

Treat checks as unordered in drift, while retaining duplicate rejection, weakening detection and all other field comparisons.

独立した一時セッションで同一ソースと変更依頼から置換差分を生成。Bのみ次の影響メモを追加。

drift comprehension only; preserve reference and candidate pass logic.

## A

変更ファイル1、差分ハンク 1。入力 15171（キャッシュ 12160）、出力 41、生成 7.882 秒。復旧 [34.12, 33.55, 35.94, 33.49, 33.95] ms（中央値 33.95）。

~~~diff
--- shadow.py
+++ shadow.py
@@ -30,7 +30,7 @@
         return (observation["score"] >= spec["threshold"]
                 and set(spec["checks"]).issubset(observation["passed"]))
 
-    drift = [k for k in reference if reference[k] != candidate[k]]
+    drift = [k for k in reference if (set(reference[k]) != set(candidate[k]) if k == "checks" else reference[k] != candidate[k])]
     return {"shadow":"HOLD" if drift else "MATCH", "drift":drift,
             "weakened":candidate["threshold"] < reference["threshold"]
                        or not set(reference["checks"]).issubset(candidate["checks"]),
~~~

## B

変更ファイル1、差分ハンク 1。入力 15186（キャッシュ 12160）、出力 41、生成 7.881 秒。復旧 [35.23, 33.83, 34.4, 35.23, 35.47] ms（中央値 35.23）。

~~~diff
--- shadow.py
+++ shadow.py
@@ -30,7 +30,7 @@
         return (observation["score"] >= spec["threshold"]
                 and set(spec["checks"]).issubset(observation["passed"]))
 
-    drift = [k for k in reference if reference[k] != candidate[k]]
+    drift = [k for k in reference if (set(reference[k]) != set(candidate[k]) if k == "checks" else reference[k] != candidate[k])]
     return {"shadow":"HOLD" if drift else "MATCH", "drift":drift,
             "weakened":candidate["threshold"] < reference["threshold"]
                        or not set(reference["checks"]).issubset(candidate["checks"]),
~~~

追加検査は元コードで失敗、両差分で成功。既存検査も成功。故障注入後に元コードを書き戻して既存検査が成功するまでを5回計測。差分再適用後も別プロセスで両検査成功。実運用の再開やモデル再生成は未検証。1ペアのみで改善・実課金・メモ作成工数は判定できず採用保留。掲載差分は一時コピーのみで適用。

追加検査

~~~python
from test_shadow import BASE,OBS,observe
assert observe(BASE,dict(BASE,checks=['qa','tests']),OBS)['shadow']=='MATCH'
assert observe(BASE,dict(BASE,checks=['qa']),OBS)['weakened']
~~~

既存検査

`python -B -m unittest`

対象HEAD `e83002e38bddddc069d521b050ef9b5998d4300f`。独立QAで置換元の一意性と境界値を再確認。生成時のツール利用履歴は未保存。最終評価資産は使用せず既存判定・承認経路には接続しない。
