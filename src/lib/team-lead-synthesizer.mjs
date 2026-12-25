import { REVIEWER_ROLES } from './reviewer-orchestrator.mjs';
import { normalizeScope, SEVERITY_RANK } from './finding-factory.mjs';

const CONSENSUS_LEVEL_ORDER = { consensus: 3, multi: 2, single: 1 };

/** in-diff を上位に置くための順位。normalizeScope の語彙と 1:1 で対応する。 */
const SCOPE_ORDER = { 'in-diff': 1, 'pre-existing': 0 };

/**
 * consensusLevel → severity → scope の順に findings をソートして返す。
 * 同値の場合は元の順序を維持（stable sort）。
 *
 * scope を第 3 キーに置く理由（#1644 残件5）:
 *
 * - scope を第 1 キーにすると、単一ロールの `in-diff` minor が
 *   3 ロール合意の `pre-existing` critical を追い越して top3 の先頭に来る。
 *   「この差分の外にある」ことは「重要でない」ことではないので、これは誤り。
 * - 一方で第 3 キーは「効果が薄い置き場所」ではない。上位 2 キーの値域は
 *   consensusLevel が 3 種・severity が 4 種しかなく、実運用では大半の
 *   finding が `single` × `major` の 1 バケットに落ちる。top3 の打ち切りは
 *   そのバケットの中で起きるので、そこを従来の入力順ではなく scope で
 *   決めることが in-diff 優先の実効部分になる。
 *   例: `single`/`major` が 4 件（うち in-diff 2 件）なら、従来は入力順で
 *   pre-existing が top3 に入り得たが、この順序では in-diff の 2 件が必ず先に来る。
 * - 加えて、第 3 キーであれば「consensusLevel が severity より優先する」という
 *   既存の契約（schemas/output.schema.json の top3Findings）を変えない。
 *   scope は同順位群の中の並びを決めるだけで、上位 2 キーの判定を覆さない。
 *
 * scope 欠損・語彙外の値は normalizeScope の fail-safe により `in-diff` 扱い、
 * すなわち降格しない側に倒れる（finding-factory.mjs の DEFAULT_FINDING_SCOPE）。
 */
function sortFindingsByPriority(findings) {
  return [...findings].sort((a, b) => {
    const cl =
      (CONSENSUS_LEVEL_ORDER[b.consensusLevel] ?? 0) -
      (CONSENSUS_LEVEL_ORDER[a.consensusLevel] ?? 0);
    if (cl !== 0) return cl;
    const sev = (SEVERITY_RANK[b.severity] ?? -1) - (SEVERITY_RANK[a.severity] ?? -1);
    if (sev !== 0) return sev;
    return SCOPE_ORDER[normalizeScope(b.scope)] - SCOPE_ORDER[normalizeScope(a.scope)];
  });
}

/**
 * 実行されなかったレビュアーロールを blindSpots として返す。
 * 各 blindSpot には role キーと label (REVIEWER_ROLES[role].label) を含める。
 */
function detectBlindSpots(executedRoles) {
  const executedSet = new Set(executedRoles);
  return Object.entries(REVIEWER_ROLES)
    .filter(([role]) => !executedSet.has(role))
    .map(([role, def]) => ({ role, label: def.label }));
}

/**
 * 観点がカバーされたと言えるロールだけを「実行済み」とみなす（#1689 review W5）。
 *
 * 打ち切られた（`timedOut`）ロールと失敗した（`status: 'rejected'`）ロールを
 * 実行済みに数えると、そのロールが blindSpots から消え「GO かつ死角なし」という
 * 二重の誤報になる。判定は除外条件で書く: `status` を持たない呼び出し元
 * （既存テストや旧 reviewerResults）は従来どおり実行済みとして扱う。
 */
function isRoleCovered(entry) {
  if (entry == null) return false;
  if (entry.timedOut === true) return false;
  return entry.status !== 'rejected';
}

/**
 * consensusLevel の件数を集計して返す。
 * @returns {{ consensus: number, multi: number, single: number, total: number }}
 */
function buildConsensusSummary(findings) {
  const summary = { consensus: 0, multi: 0, single: 0, total: findings.length };
  for (const f of findings) {
    const level = f.consensusLevel ?? 'single';
    if (level in summary) summary[level]++;
  }
  return summary;
}

/**
 * Tech Lead 統合レポートを生成する。
 * LLM 呼び出しなし。全て deterministic な計算。
 *
 * @param {{ findings: object[], reviewerResults: object[], fileTypes?: object }} params
 * @returns {{ top3Findings: object[], highSeveritySingles?: object[], uncoveredAreas?: object[], blindSpots: object[], consensusSummary: object }}
 */
export function synthesizeTeamLeadReport({ findings = [], reviewerResults = [], fileTypes }) {
  const executedRoles = reviewerResults.filter(isRoleCovered).map((r) => r.role);
  const report = {
    ...rankFindings(findings),
    blindSpots: detectBlindSpots(executedRoles),
  };
  const uncovered = detectUncoveredAreas(fileTypes);
  if (uncovered.length > 0) report.uncoveredAreas = uncovered;
  return report;
}

// file-classifier の migration 分類は、`migrate` を名前に含むパスや db/ 配下を
// 広く拾う（レビュー深度の判定に使うため、そちらは変えない）。この欄では DB
// マイグレーションと言い切れるものだけに絞る: `migrations/` ディレクトリの下、
// または db/・database/ 直下の `migrate/`・`migration/`（Flyway の既定）・
// `<name>_migrate/`（Rails の複数 DB）の下。docs/・pages/ の下と .md/.mdx は
// 文書なので出さない。
const RE_DB_MIGRATION =
  /(?:^|\/)(?:migrations\/|(?:db|database)\/(?:migrate|migration|[^/]+_migrate)\/)/i;
const RE_DOCUMENT = /(?:(?:^|\/)(?:docs|pages)\/|\.mdx?$)/i;

/**
 * 抑制（`river suppression add`）を通した後の指摘で、指摘から決まる欄だけを作り直す。
 * blindSpots と uncoveredAreas は実行したロールと変更ファイルから決まるので、元のまま残す。
 *
 * @param {object|null|undefined} report - synthesizeTeamLeadReport の結果
 * @param {object[]} findings - 抑制後に残った指摘
 * @returns {object|null}
 */
export function resynthesizeTeamLeadReport(report, findings = []) {
  if (!report) return null;
  const rebuilt = { ...rankFindings(findings), blindSpots: report.blindSpots };
  if (report.uncoveredAreas) rebuilt.uncoveredAreas = report.uncoveredAreas;
  return rebuilt;
}

function rankFindings(findings) {
  const sorted = sortFindingsByPriority(findings);
  const ranked = {
    top3Findings: sorted.slice(0, 3),
    consensusSummary: buildConsensusSummary(findings),
  };
  const buried = sorted.slice(3).filter(isHighSeveritySingle);
  if (buried.length > 0) ranked.highSeveritySingles = buried;
  return ranked;
}

/**
 * 変更に含まれるのに、専門に見るロールが REVIEWER_ROLES に無い領域を返す（#3173）。
 * file-classifier の migration 分類のうち、DB マイグレーションのディレクトリにある
 * ファイルだけを使う（src/commands/migrate.mjs、db/seeds.rb、
 * resources/views/migrate/ などは出さない）。security-scanner が実行されても
 * DB を専門に見るロールではないので、出す。
 */
function detectUncoveredAreas(fileTypes) {
  const migrations = (fileTypes?.migration ?? []).filter((f) => {
    if (typeof f !== 'string') return false;
    const path = f.replaceAll('\\', '/');
    return RE_DB_MIGRATION.test(path) && !RE_DOCUMENT.test(path);
  });
  if (migrations.length === 0) return [];
  return [
    {
      area: 'database',
      files: [...migrations],
      reason: 'DB マイグレーションを専門に見るロールがありません',
    },
  ];
}

/**
 * top3 に入らなかった critical / major の single を別枠で見せるための判定（#3173）。
 * consensusLevel が severity より優先する top3 の順は変えない。
 */
function isHighSeveritySingle(f) {
  return (
    (f.consensusLevel ?? 'single') === 'single' &&
    (f.severity === 'critical' || f.severity === 'major')
  );
}
