import { PrizeCalculatorComponent } from './prize-calculator.component';

describe('PrizeCalculatorComponent', () => {
  it('福引券の対象は次のスコアボーダーまで20点以内', () => {
    const component = new PrizeCalculatorComponent();

    expect(component.lotteryBorderMargin).toBe(20);
  });

  it('選択済みのスコア範囲をもう一度押すと未選択に戻る', () => {
    const component = new PrizeCalculatorComponent();
    const player = component.players[0];

    component.selectScore(player, 650);
    expect(player.score).toBe(650);

    component.selectScore(player, 650);
    expect(player.score).toBeNull();
    expect(component.result(player)).toBeNull();
  });

  it('別のスコア範囲を押した場合は選択を切り替える', () => {
    const component = new PrizeCalculatorComponent();
    const player = component.players[0];

    component.selectScore(player, 650);
    component.selectScore(player, 600);

    expect(player.score).toBe(600);
  });

  it('クリア時に福引券の対象チェックも外す', () => {
    const component = new PrizeCalculatorComponent();
    const player = component.players[0];

    player.nearNextBorder = true;
    component.reset(player);

    expect(player.nearNextBorder).toBeFalse();
  });
});
