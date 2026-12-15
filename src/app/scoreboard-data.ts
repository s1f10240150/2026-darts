export const FORM_SHEET_NAME = 'フォームの回答 1';
export const AWARD_NAMES = [
  'LOW TON', 'HAT TRICK', 'HIGH TON', '3 IN A BED', '3 IN THE BLACK', 'TON 80'
] as const;

export type GameCode = 'CU' | 'BB';
export type AwardName = typeof AWARD_NAMES[number];

const AWARD_HEADER_ALIASES: Record<AwardName, readonly string[]> = {
  'LOW TON': ['LOW TON'],
  'HAT TRICK': ['HAT TRICK'],
  'HIGH TON': ['HIGH TON'],
  '3 IN A BED': ['THREE IN A BED', '3 IN A BED'],
  '3 IN THE BLACK': ['THREE IN THE BLACK', '3 IN THE BLACK'],
  'TON 80': ['TON 80']
};

export interface ScoreRecord {
  sourceRow: number;
  submittedAt: number;
  game: GameCode;
  name: string;
  score: number;
  awards: Partial<Record<AwardName, number>>;
}

export interface RankingEntry {
  rank: number;
  name: string;
  score: number;
}

export interface RecentEntry extends RankingEntry {
  game: GameCode;
  awardLabel: string;
}

export interface AwardEntry {
  rank: number;
  name: string;
  count: number;
  award: AwardName;
}

export interface ScoreboardView {
  version: 1;
  recordCount: number;
  countUp: RankingEntry[];
  bigBull: RankingEntry[];
  latest: RecentEntry[];
  lowTon: AwardEntry[];
  otherAwards: AwardEntry[];
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.normalize('NFKC').replace(/,/g, '').trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function submittedAt(value: unknown, sourceRow: number): number {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.getTime();
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round((value - 25569) * 86_400_000);
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return sourceRow;
}

function gameCode(value: unknown): GameCode | null {
  const text = String(value ?? '').trim();
  if (text === 'カウントアップ' || text === 'CU') return 'CU';
  if (text === 'ビッグブル' || text === 'BB') return 'BB';
  return null;
}

interface FormColumns {
  timestamp: number;
  name: number;
  game: number;
  countUpScore: number;
  bigBullScore: number;
  awards: Record<AwardName, number[]>;
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function findHeaderIndexes(header: readonly unknown[], aliases: readonly string[]): number[] {
  const normalizedAliases = aliases.map(normalizeHeader);
  return header.flatMap((value, index) => {
    const text = normalizeHeader(value);
    return normalizedAliases.some(alias => text === alias || text.includes(alias)) ? [index] : [];
  });
}

function findHeaderIndex(header: readonly unknown[], aliases: readonly string[]): number {
  return findHeaderIndexes(header, aliases)[0] ?? -1;
}

function resolveFormColumns(header: readonly unknown[]): FormColumns {
  const timestamp = findHeaderIndex(header, ['タイムスタンプ']);
  const name = findHeaderIndex(header, ['ニックネーム']);
  const game = findHeaderIndex(header, ['プレイしたルール', 'ゲーム']);
  const scoreColumnCandidates = findHeaderIndexes(header, ['SCORE', 'スコア']);
  const exactScoreColumns = scoreColumnCandidates.filter(index => {
    const text = normalizeHeader(header[index]);
    return text === 'SCORE' || text === 'スコア';
  });
  const scoreColumns = exactScoreColumns.length > 0 ? exactScoreColumns : scoreColumnCandidates;
  const awards = {} as Record<AwardName, number[]>;
  const missing: string[] = [];

  if (timestamp < 0) missing.push('タイムスタンプ');
  if (name < 0) missing.push('ニックネーム');
  if (game < 0) missing.push('プレイしたルール');
  if (scoreColumns.length === 0) missing.push('SCORE');
  for (const award of AWARD_NAMES) {
    awards[award] = findHeaderIndexes(header, AWARD_HEADER_ALIASES[award]);
  }
  if (missing.length > 0) {
    throw new Error(`「${FORM_SHEET_NAME}」シートに必要な見出しがありません: ${missing.join(', ')}`);
  }
  return {
    timestamp,
    name,
    game,
    countUpScore: scoreColumns[0],
    bigBullScore: scoreColumns.at(-1)!,
    awards
  };
}

/** Googleフォームの回答シートを見出し名で解析する。計算シートのキャッシュは使わない。 */
export function parseFormResponseRows(rows: readonly (readonly unknown[])[]): ScoreRecord[] {
  const header = rows[0] ?? [];
  const columns = resolveFormColumns(header);

  const records: ScoreRecord[] = [];
  for (let index = 1; index < rows.length; index++) {
    const row = rows[index];
    const game = gameCode(row[columns.game]);
    const scoreColumn = game === 'BB' ? columns.bigBullScore : columns.countUpScore;
    const score = asNumber(row[scoreColumn]);
    if (!game || score === null || score < 0 || !Number.isInteger(score)) continue;

    const awards: ScoreRecord['awards'] = {};
    AWARD_NAMES.forEach(award => {
      const values = columns.awards[award].map(column => row[column]);
      const count = asNumber(values.filter(value => value !== null && value !== undefined && String(value).trim() !== '').at(-1));
      if (count !== null && Number.isInteger(count) && count > 0) awards[award] = count;
    });
    const name = String(row[columns.name] ?? '').trim() || `Guest ${index}`;
    records.push({
      sourceRow: index + 1,
      submittedAt: submittedAt(row[columns.timestamp], index + 1),
      game,
      name,
      score,
      awards
    });
  }
  if (records.length === 0) throw new Error('有効なスコアが見つかりませんでした。');
  return records;
}

function scoreRanks(records: ScoreRecord[], game: GameCode): Map<number, number> {
  const scores = records.filter(record => record.game === game).map(record => record.score).sort((a, b) => b - a);
  const ranks = new Map<number, number>();
  scores.forEach((score, index) => {
    if (!ranks.has(score)) ranks.set(score, index + 1);
  });
  return ranks;
}

function awardLabel(record: ScoreRecord): string {
  return AWARD_NAMES.flatMap(award => {
    const count = record.awards[award] ?? 0;
    return count > 0 ? [`${award}${count > 1 ? ` ×${count}` : ''}`] : [];
  }).join(' / ');
}

export function buildScoreboard(records: ScoreRecord[]): ScoreboardView {
  const ranks = { CU: scoreRanks(records, 'CU'), BB: scoreRanks(records, 'BB') };
  const ranking = (game: GameCode): RankingEntry[] => records
    .filter(record => record.game === game)
    .sort((a, b) => b.score - a.score || a.sourceRow - b.sourceRow)
    .slice(0, 15)
    .map(record => ({ rank: ranks[game].get(record.score)!, name: record.name, score: record.score }));

  const latest = [...records]
    .sort((a, b) => b.submittedAt - a.submittedAt || b.sourceRow - a.sourceRow)
    .slice(0, 20)
    .map(record => ({
      rank: ranks[record.game].get(record.score)!, game: record.game,
      name: record.name, score: record.score, awardLabel: awardLabel(record)
    }));

  const totals = new Map<string, AwardEntry>();
  for (const record of records) {
    for (const award of AWARD_NAMES) {
      const count = record.awards[award] ?? 0;
      if (count <= 0) continue;
      const key = `${award}\u0000${record.name}`;
      const entry = totals.get(key) ?? { rank: 0, name: record.name, count: 0, award };
      entry.count += count;
      totals.set(key, entry);
    }
  }
  const awardRanking = (award: AwardName): AwardEntry[] => {
    const entries = [...totals.values()].filter(entry => entry.award === award)
      .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    entries.forEach((entry, index) => {
      entry.rank = 1 + entries.filter(other => other.count > entry.count).length;
    });
    return entries;
  };
  const lowTon = awardRanking('LOW TON').slice(0, 15);
  const otherAwards = AWARD_NAMES.slice(1).flatMap(award => awardRanking(award)).slice(0, 15);
  return { version: 1, recordCount: records.length, countUp: ranking('CU'), bigBull: ranking('BB'), latest, lowTon, otherAwards };
}

export function isScoreboardView(value: unknown): value is ScoreboardView {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<ScoreboardView>;
  return data.version === 1 && Array.isArray(data.countUp) && Array.isArray(data.bigBull) &&
    Array.isArray(data.latest) && Array.isArray(data.lowTon) && Array.isArray(data.otherAwards);
}
