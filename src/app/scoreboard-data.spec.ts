import { buildScoreboard, parseFormResponseRows } from './scoreboard-data';

const header = [
  'タイムスタンプ', 'ニックネーム（任意）', 'プレイしたルール', 'SCORE',
  'ONE BULL の回数（0〜8）', 'LOW TON の回数（0〜8）', 'HAT TRICK の回数（0〜8）',
  'THREE IN A BED の回数（0〜8）', 'HIGH TON の回数（0〜8）', 'TON 80 の回数（0〜8）',
  'WHITE HORSE の回数（0〜8）', 'THREE IN THE BLACK の回数（0〜8）', 'SCORE'
];

describe('フォーム回答の集計', () => {
  it('空行を飛ばし、匿名名・同点順位・アワードを計算する', () => {
    const records = parseFormResponseRows([
      header,
      ['2025-11-03 10:00:00', 'A', 'カウントアップ', 500, 0, 2, 1],
      [null, null, null, null],
      ['2025-11-03 10:02:00', '', 'カウントアップ', 500, 0, 1],
      ['2025-11-03 10:03:00', 'B', 'カウントアップ', 300],
      ['2025-11-03 10:04:00', 'A', 'ビッグブル', '', '', '', '', '', '', '', '', '', 900]
    ]);
    const view = buildScoreboard(records);
    expect(records.map(record => record.name)).toEqual(['A', 'Guest 3', 'B', 'A']);
    expect(view.countUp.map(entry => entry.rank)).toEqual([1, 1, 3]);
    expect(view.bigBull[0].score).toBe(900);
    expect(view.latest.find(item => item.name === 'A' && item.game === 'CU')?.awardLabel)
      .toBe('LOW TON ×2 / HAT TRICK');
    expect(view.lowTon[0]).toEqual({ rank: 1, name: 'A', count: 2, award: 'LOW TON' });
    expect(view.otherAwards[0]).toEqual({ rank: 1, name: 'A', count: 1, award: 'HAT TRICK' });
  });

  it('直近は20件に制限する', () => {
    const rows = [header, ...Array.from({ length: 25 }, (_, index) => [
      `2025-11-03 10:${String(index).padStart(2, '0')}:00`, `P${index}`, 'ビッグブル',
      '', '', '', '', '', '', '', '', '', 100 + index
    ])];
    const view = buildScoreboard(parseFormResponseRows(rows));
    expect(view.latest.length).toBe(20);
    expect(view.latest[0].name).toBe('P24');
    expect(view.latest[19].name).toBe('P5');
  });

  it('作り直したアワード列を読み、以前の回答も残す', () => {
    const updatedHeader = [...header, 'LOW TON の回数（0〜8）'];
    const oldRow: unknown[] = ['2026-10-11', '旧回答', 'カウントアップ', 500, '', 2];
    const newRow: unknown[] = ['2026-10-11', '新回答', 'カウントアップ', 600];
    newRow[13] = '3';
    const records = parseFormResponseRows([updatedHeader, oldRow, newRow]);
    expect(records.map(record => record.awards['LOW TON'])).toEqual([2, 3]);
  });

  it('削除したアワード項目があってもスコアを集計する', () => {
    const records = parseFormResponseRows([
      ['タイムスタンプ', 'ニックネーム', 'ゲーム', 'SCORE', 'LOW TON の回数'],
      ['2026-10-11', 'A', 'CU', 500, '2']
    ]);
    expect(records[0].awards).toEqual({ 'LOW TON': 2 });
  });

  it('ニックネーム説明のスコアボードを得点列と誤認しない', () => {
    const records = parseFormResponseRows([
      ['タイムスタンプ', 'ニックネーム（任意）\nスコアボードに反映されます', '今回プレイしたゲームを選んでください', 'SCORE', 'LOW TON の回数', 'SCORE'],
      ['2026-10-11', '', 'カウントアップ', '451', '1'],
      ['2026-10-11', 'BB', 'ビッグブル', '', '', '1000']
    ]);
    expect(records.map(record => record.score)).toEqual([451, 1000]);
  });

  it('半角・全角・混在した数字と桁区切りを同じ得点として集計する', () => {
    const records = parseFormResponseRows([
      ['タイムスタンプ', 'ニックネーム', 'ゲーム', 'SCORE', 'LOW TON の回数'],
      ...['1500', '１５００', '１5０0', '１，５００', '　１５００　'].map((score, index) =>
        ['2026-10-16', `P${index}`, index % 2 ? 'BB' : 'CU', score, '２']),
      ['2026-10-16', '不正', 'CU', '５００点', '１'],
      ['2026-10-16', '空欄', 'CU', '　', '１']
    ]);
    expect(records.length).toBe(5);
    expect(records.map(record => record.score)).toEqual([1500, 1500, 1500, 1500, 1500]);
    expect(records.every(record => record.awards['LOW TON'] === 2)).toBeTrue();
    const view = buildScoreboard(records);
    expect(view.countUp.every(record => record.rank === 1)).toBeTrue();
    expect(view.bigBull.every(record => record.rank === 1)).toBeTrue();
  });

  it('違う列構成のファイルを拒否する', () => {
    expect(() => parseFormResponseRows([['名前', '点数']])).toThrowError(/必要な見出し/);
  });
});
