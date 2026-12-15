import { ScoreInputComponent } from './score-input.component';

describe('CUアワード', () => {
  let component: ScoreInputComponent;
  beforeEach(() => { component = new ScoreInputComponent(); component.startGame(1); });
  const hit = (label: string, score: number) => ({ label, score });

  it('3投完了前は判定しない', () => {
    expect(component.roundAward([hit('ブル（中心）', 50), hit('ブル（中心）', 50)])).toBeNull();
  });
  it('得点の境界でLOW TONとHIGH TONを判定する', () => {
    const round = (score: number) => [hit('ブル（外側）', 50), hit('20 トリプル', 60), hit('その他', score)];
    expect(component.roundAward([hit('ブル（外側）', 50), hit('20 ダブル', 40), hit('9 シングル', 9)])).toBeNull();
    expect(component.roundAward([hit('ブル（外側）', 50), hit('20 ダブル', 40), hit('10 シングル', 10)])).toBe('LOW TON');
    expect(component.roundAward(round(40))).toBe('LOW TON');
    expect(component.roundAward(round(41))).toBe('HIGH TON');
  });
  it('特別アワードを優先し、二重計上しない', () => {
    expect(component.roundAward(Array(3).fill(hit('ブル（中心）', 50)))).toBe('3 IN THE BLACK');
    expect(component.roundAward([hit('ブル（中心）', 50), hit('ブル（外側）', 50), hit('ブル（外側）', 50)])).toBe('HAT TRICK');
    expect(component.roundAward(Array(3).fill(hit('20 トリプル', 60)))).toBe('TON 80');
    expect(component.roundAward(Array(3).fill(hit('19 トリプル', 57)))).toBe('3 IN A BED');
    expect(component.roundAward(Array(3).fill(hit('20 ダブル', 40)))).toBe('3 IN A BED');
    expect(component.roundAward(Array(3).fill(hit('20 シングル', 20)))).toBeNull();
  });
  it('取り消しと新しいゲームで回数が更新され、BBは計上しない', () => {
    for (let i = 0; i < 3; i++) component.add('ブル（外側）', 50);
    expect(component.awardCounts.find(award => award.name === 'HAT TRICK')?.count).toBe(1);
    component.nextRound();
    component.undo();
    expect(component.roundIndex).toBe(0);
    expect(component.awardCounts.every(award => award.count === 0)).toBeTrue();
    component.add('ブル（外側）', 50);
    component.newGame();
    expect(component.awardCounts.every(award => award.count === 0)).toBeTrue();
    component.startGame(1);
    component.setRule('BB');
    for (let i = 0; i < 3; i++) component.add('ブル（中心）', 70);
    expect(component.awardCounts.every(award => award.count === 0)).toBeTrue();
  });
});

describe('複数人の交代と結果', () => {
  for (const count of [1, 2, 3, 4]) {
    it(`${count}人全員が8ラウンド終わるまで終了しない`, () => {
      const game = new ScoreInputComponent();
      game.startGame(count);
      for (let turn = 0; turn < count * 8; turn++) {
        expect(game.playerIndex).toBe(turn % count);
        expect(game.roundIndex).toBe(Math.floor(turn / count));
        for (let dart = 0; dart < 3; dart++) game.add('ブル（外側）', 50);
        expect(game.gameComplete).toBe(turn === count * 8 - 1);
        game.nextRound();
      }
      expect(game.players.every(player => player.total === 1200)).toBeTrue();
      expect(game.players.every(player => player.awards.find(award => award.name === 'HAT TRICK')?.count === 8)).toBeTrue();
      expect(game.results.every(player => player.rank === 1)).toBeTrue();
      game.undo();
      expect(game.gameComplete).toBeFalse();
      expect(game.players[count - 1].total).toBe(1150);
    });
  }
  it('交代直後の取り消しは前の人に戻り、他の人の記録を保持する', () => {
    const game = new ScoreInputComponent(); game.startGame(2);
    for (let dart = 0; dart < 3; dart++) game.add('20 トリプル', 60);
    game.nextRound(); game.add('10 シングル', 10); game.undo(); game.undo();
    expect(game.playerName).toBe('P1');
    expect(game.players.map(player => player.total)).toEqual([120, 0]);
    game.add('20 トリプル', 60); game.nextRound();
    for (let dart = 0; dart < 3; dart++) game.add('10 シングル', 10);
    game.nextRound();
    expect(game.roundIndex).toBe(1); expect(game.playerName).toBe('P1');
    game.undo();
    expect(game.roundIndex).toBe(0); expect(game.playerName).toBe('P2');
    expect(game.players.map(player => player.total)).toEqual([180, 20]);
    game.newGame(); expect(game.started).toBeFalse();
    game.startGame(4); expect(game.players.length).toBe(4);
    expect(game.hasThrows).toBeFalse();
  });
});
