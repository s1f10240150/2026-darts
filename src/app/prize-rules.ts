export type PrizeNumber = 1 | 2 | 3 | 4 | 5;
export const PRIZES: Record<PrizeNumber, string> = {
  1: 'お食事券 ×1 ＋ ステッカー ×1', 2: 'マスカラ・ボールペンから1つ ＋ ステッカー ×1', 3: 'ステッカー ×1 ＋ お菓子 ×2', 4: 'お菓子 ×2', 5: 'お菓子 ×1'
};
export function judgePrize(game: 'CU' | 'BB', score: number, sb: number, lowTon: boolean, otherAward: boolean, threeInTheBlack = false, repeatedOverride?: boolean) {
  if (!Number.isInteger(score) || score < 0 || score > (game === 'CU' ? 1440 : 1680)) return null;
  if (game === 'BB' && (!Number.isInteger(sb) || sb < 0 || sb > 24)) return null;
  const base = score >= 650 ? 10 : score >= 600 ? 6 : score >= 500 ? 5 : score >= 400 ? 3 : score >= 300 ? 2 : 1;
  const repeated = repeatedOverride ?? /^(\d)\1+$/.test(String(score));
  const points = base + (repeated ? 3 : 0) + (lowTon ? 2 : 0) + (otherAward ? 3 : 0) + (threeInTheBlack ? 10 : 0);
  const number: PrizeNumber = game === 'BB'
    ? score >= 1200 && sb >= 2 ? 1 : score >= 900 ? 2 : score >= 700 ? 3 : score >= 400 ? 4 : 5
    : points >= 10 ? 1 : points >= 5 ? 2 : points >= 3 ? 3 : points === 2 ? 4 : 5;
  return { number, prizes: PRIZES[number], points, base, repeated };
}
