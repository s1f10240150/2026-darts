import { judgePrize } from './prize-rules';

describe('マニュアル11ページの景品判定', () => {
  it('CUの各境界を判定する', () => {
    for (const [score, number] of [[0,5],[299,5],[300,4],[399,4],[400,3],[499,3],[500,2],[599,2],[600,2],[649,2],[650,1]] as const) {
      expect(judgePrize('CU', score, 0, false, false)?.number).withContext(String(score)).toBe(number);
    }
  });
  it('CUの合計ptを新しい景品番号の境界で判定する', () => {
    expect(judgePrize('CU', 111, 0, false, false)?.number).toBe(3); // 4pt
    expect(judgePrize('CU', 400, 0, true, false)?.number).toBe(2); // 5pt
  });
  it('ゾロ目と獲得条件を合算する', () => {
    expect(judgePrize('CU', 111, 0, false, false)?.points).toBe(4);
    expect(judgePrize('CU', 555, 0, true, true)?.points).toBe(13);
    expect(judgePrize('CU', 100, 0, true, false)?.number).toBe(3);
    expect(judgePrize('CU', 10, 0, false, false)?.repeated).toBeFalse();
    expect(judgePrize('CU', 0, 0, false, false)?.repeated).toBeFalse();
  });
  it('Three in the Blackは10ptを加算する', () => {
    const result = judgePrize('CU', 150, 0, false, false, true);
    expect(result?.points).toBe(11);
    expect(result?.number).toBe(1);
  });
  it('BBは1200点以上かつSB2本以上だけを1番にする', () => {
    for (const [score, sb, number] of [[399,0,5],[400,0,4],[699,0,4],[700,0,3],[899,0,3],[900,0,2],[1199,2,2],[1200,1,2],[1200,2,1],[1400,0,2]] as const) {
      expect(judgePrize('BB', score, sb, true, true)?.number).withContext(`${score}/${sb}`).toBe(number);
    }
  });
  it('未定義のスコアを景品判定しない', () => {
    for (const score of [-1, 0.5, NaN, Infinity, 1681]) expect(judgePrize('BB', score, 0, false, false)).toBeNull();
    expect(judgePrize('CU', 1441, 0, false, false)).toBeNull();
    expect(judgePrize('BB', 1200, 2.5, false, false)).toBeNull();
  });
});
