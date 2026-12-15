/**
 * @OnlyCurrentDoc
 *
 * 回答先スプレッドシートに紐付ける Apps Script。
 * ウェブアプリとしてデプロイすると、表示に必要な集計結果だけを返す。
 */
const RESPONSE_SHEET = 'フォームの回答 1';
const AWARDS = ['LOW TON', 'HAT TRICK', 'HIGH TON', '3 IN A BED', '3 IN THE BLACK', 'TON 80'];
const AWARD_HEADER_ALIASES = {
  'LOW TON': ['LOW TON'],
  'HAT TRICK': ['HAT TRICK'],
  'HIGH TON': ['HIGH TON'],
  '3 IN A BED': ['THREE IN A BED', '3 IN A BED'],
  '3 IN THE BLACK': ['THREE IN THE BLACK', '3 IN THE BLACK'],
  'TON 80': ['TON 80']
};

function doGet() {
  let payload;
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(RESPONSE_SHEET);
    if (!sheet) throw new Error('「フォームの回答 1」シートが見つかりません。');
    payload = { ok: true, view: buildDartsScoreboard_(sheet.getDataRange().getValues()) };
  } catch (error) {
    payload = { ok: false, error: String(error && error.message || error) };
  }
  return ContentService
    .createTextOutput('window.dartsScoreboardReceive(' + JSON.stringify(payload) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function buildDartsScoreboard_(rows) {
  const header = rows[0] || [];
  const columns = resolveColumns_(header);

  const records = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const gameText = String(row[columns.game] || '').trim();
    const game = gameText === 'カウントアップ' || gameText === 'CU' ? 'CU' :
      gameText === 'ビッグブル' || gameText === 'BB' ? 'BB' : null;
    const scoreColumn = game === 'BB' ? columns.bigBullScore : columns.countUpScore;
    const score = number_(row[scoreColumn]);
    if (!game || score === null || score < 0 || !Number.isInteger(score)) continue;
    const awards = {};
    AWARDS.forEach(award => {
      const values = columns.awards[award].map(column => row[column]);
      const filled = values.filter(value => value !== null && value !== undefined && String(value).trim() !== '');
      const count = number_(filled[filled.length - 1]);
      if (count !== null && Number.isInteger(count) && count > 0) awards[award] = count;
    });
    const timestampValue = row[columns.timestamp];
    const timestamp = timestampValue instanceof Date ? timestampValue.getTime() : new Date(timestampValue).getTime();
    records.push({
      row: i + 1,
      timestamp: Number.isFinite(timestamp) ? timestamp : i + 1,
      game: game,
      name: String(row[columns.name] || '').trim() || 'Guest ' + i,
      score: score,
      awards: awards
    });
  }
  if (!records.length) throw new Error('有効なスコアが見つかりませんでした。');

  const ranks = { CU: rankMap_(records, 'CU'), BB: rankMap_(records, 'BB') };
  const ranking = game => records.filter(record => record.game === game)
    .sort((a, b) => b.score - a.score || a.row - b.row)
    .slice(0, 15)
    .map(record => ({ rank: ranks[game].get(record.score), name: record.name, score: record.score }));
  const latest = records.slice()
    .sort((a, b) => b.timestamp - a.timestamp || b.row - a.row)
    .slice(0, 20)
    .map(record => ({
      rank: ranks[record.game].get(record.score),
      game: record.game, name: record.name, score: record.score,
      awardLabel: AWARDS.filter(award => record.awards[award])
        .map(award => award + (record.awards[award] > 1 ? ' ×' + record.awards[award] : ''))
        .join(' / ')
    }));

  const totals = new Map();
  records.forEach(record => AWARDS.forEach(award => {
    const count = record.awards[award] || 0;
    if (!count) return;
    const key = award + '\u0000' + record.name;
    const entry = totals.get(key) || { rank: 0, name: record.name, count: 0, award: award };
    entry.count += count;
    totals.set(key, entry);
  }));
  const awardRanking = award => {
    const entries = Array.from(totals.values()).filter(entry => entry.award === award)
      .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    entries.forEach(entry => { entry.rank = 1 + entries.filter(other => other.count > entry.count).length; });
    return entries;
  };
  return {
    version: 1,
    recordCount: records.length,
    countUp: ranking('CU'),
    bigBull: ranking('BB'),
    latest: latest,
    lowTon: awardRanking('LOW TON').slice(0, 15),
    otherAwards: AWARDS.slice(1).flatMap(award => awardRanking(award)).slice(0, 15)
  };
}

function resolveColumns_(header) {
  const timestamp = findHeader_(header, ['タイムスタンプ']);
  const name = findHeader_(header, ['ニックネーム']);
  const game = findHeader_(header, ['プレイしたルール', 'ゲーム']);
  const scoreCandidates = findHeaders_(header, ['SCORE', 'スコア']);
  const exactScoreColumns = scoreCandidates.filter(index => {
    const text = normalizeHeader_(header[index]);
    return text === 'SCORE' || text === 'スコア';
  });
  const scoreColumns = exactScoreColumns.length ? exactScoreColumns : scoreCandidates;
  const awards = {};
  const missing = [];

  if (timestamp < 0) missing.push('タイムスタンプ');
  if (name < 0) missing.push('ニックネーム');
  if (game < 0) missing.push('プレイしたルール');
  if (!scoreColumns.length) missing.push('SCORE');
  AWARDS.forEach(award => {
    awards[award] = findHeaders_(header, AWARD_HEADER_ALIASES[award]);
  });
  if (missing.length) {
    throw new Error('回答シートに必要な見出しがありません: ' + missing.join(', '));
  }

  return {
    timestamp: timestamp,
    name: name,
    game: game,
    countUpScore: scoreColumns[0],
    bigBullScore: scoreColumns.length > 1 ? scoreColumns[scoreColumns.length - 1] : scoreColumns[0],
    awards: awards
  };
}

function findHeader_(header, aliases) {
  const indexes = findHeaders_(header, aliases);
  return indexes.length ? indexes[0] : -1;
}

function findHeaders_(header, aliases) {
  const normalizedAliases = aliases.map(normalizeHeader_);
  const indexes = [];
  header.forEach((value, index) => {
    const text = normalizeHeader_(value);
    if (normalizedAliases.some(alias => text === alias || text.includes(alias))) indexes.push(index);
  });
  return indexes;
}

function normalizeHeader_(value) {
  return String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function rankMap_(records, game) {
  const scores = records.filter(record => record.game === game).map(record => record.score).sort((a, b) => b - a);
  const ranks = new Map();
  scores.forEach((score, index) => { if (!ranks.has(score)) ranks.set(score, index + 1); });
  return ranks;
}

function number_(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.normalize('NFKC').replace(/,/g, '').trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}
