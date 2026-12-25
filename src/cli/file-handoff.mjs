import { buildHumanDecisionSurface, formatHumanDecisionSurfaceMarkdown } from './render.mjs';

function safe(value) {
  return String(value ?? '未指定')
    .replace(/[\p{Cc}\p{Cf}]/gu, (c) =>
      JSON.stringify(c)
        .slice(1, -1)
        .replace(/[\p{Cc}\p{Cf}]/gu, '�')
    )
    .replace(/[^\p{L}\p{N} ./_-]/gu, (c) => '&#' + c.codePointAt(0) + ';');
}

export function formatHandoff(report, input = {}) {
  const { rows, unmatchedFindings, unmatchedQuestions } = report;
  const findings = rows.flatMap((r) => r.findings).concat(unmatchedFindings);
  const questions = rows.flatMap((r) => r.questions).concat(unmatchedQuestions);
  const remaining = rows.filter((r) => r.execution !== 'observed');
  const surface = buildHumanDecisionSurface({
    artifact: input,
    result: {
      ...input,
      plan: {
        ...input.plan,
        riskAssessment: input.plan?.riskAssessment ?? input.summary?.riskSummary,
      },
    },
  });
  if (surface.coverageStatus) surface.coverageStatus = safe(surface.coverageStatus);
  const lines = [
    formatHumanDecisionSurfaceMarkdown(surface) ?? '',
    '### 変更別の確認記録（観測専用）',
    '変更 ' +
      rows.length +
      ' 件 / 動作未確認 ' +
      remaining.length +
      ' 件 / 質問 ' +
      questions.length +
      ' 件。詳細は同じ入力の JSON を参照。',
  ];
  if (!report.complete || !report.scopeComplete) lines.push('変更一覧または選択台帳が不完全です。');
  if (report.unmatchedBindings.length)
    lines.push('対象外の証跡参照 ' + report.unmatchedBindings.length + ' 件');
  lines.push('', '#### 指摘の再現（元のレビューを参照）');
  for (const f of findings) lines.push('- ' + [f.path, f.id, f.severity].map(safe).join(' / '));
  lines.push('', '#### 担当者への確認');
  const groups = new Map();
  for (const { path, owner, reason, impact, step, options } of questions) {
    const text = [owner, reason, impact, step, options].map(safe).join(' / ');
    if (!groups.has(text)) groups.set(text, new Set());
    groups.get(text).add(path);
  }
  for (const [text, paths] of groups)
    lines.push('- ' + text + ' → ' + [...paths].map(safe).join('、'));
  lines.push('', '#### 動作未確認（対象別の実行記録を確認）');
  for (const row of remaining)
    lines.push('- ' + [row.path, row.selection, row.execution].map(safe).join(' / '));
  return lines.join('\n');
}
