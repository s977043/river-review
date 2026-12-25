---
id: use-cases-index
title: ユースケース集
sidebar_label: ユースケース集
description: River Review をよくある課題ごとに使うためのレシピ集です。各レシピは実在のスキルと runnable デモに紐づきます。
keywords:
  - AIコードレビュー ユースケース
  - River Review use cases
---

River Review を「よくある課題」ごとに使う方法をまとめたユースケース集です。各レシピは、対処に使う実在のスキルと、可能なものは runnable なデモへの導線を示します。

## レシピ一覧

- [計画（plan）に反した実装を検出する](./enforce-plan-conformance.md) — 承認済みの計画から実装が逸脱するドリフトを、upstream ゲートと midstream 照合で捉える。
- [設計・ADR を上流でレビューする](./review-design-adrs-upstream.md) — コードになる前の設計・ADR 段階で、抜けやリスクを検出する。
- [ブレる／誤検出の AI レビュー指摘を抑制する](./suppress-flaky-review-comments.md) — Riverbed Memory の抑制で、既知の誤検出を再発させない。
- [AI 保守変更を Evidence でレビューする](./maintenance-evidence-review.md)（検証中: proposed / report-only）— 不要コードや古いフラグの削除などの保守変更を、反証と停止条件で確かめる。必須ゲートではない。

はじめての方は [River Review とは](../explanation/what-is-river-review.md) と [クイックスタート](../guides/quickstart.md) もあわせてご覧ください。
