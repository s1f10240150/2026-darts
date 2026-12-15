import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { judgePrize } from './prize-rules';
interface Player { score: number | null; repeatedScore: boolean; lowTon: boolean; otherAward: boolean; threeInTheBlack: boolean; centerBull: boolean; nearNextBorder: boolean; }
interface ScoreOption { label: string; value: number; }
@Component({
  selector: 'app-prize-calculator', standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './prize-calculator.component.html', styleUrls: ['./prize-calculator.base.css', './calculator.rows.css', './calculator.mobile.css']
})
export class PrizeCalculatorComponent {
  game: 'CU' | 'BB' = 'CU';
  readonly lotteryBorderMargin = 20;
  players: Player[] = Array.from({ length: 4 }, () => this.emptyPlayer());
  readonly cuScoreOptions: ScoreOption[] = [
    { label: '650点以上', value: 650 }, { label: '600〜649点', value: 600 },
    { label: '500〜599点', value: 500 }, { label: '400〜499点', value: 400 },
    { label: '300〜399点', value: 300 }, { label: '299点以下', value: 0 }
  ];
  readonly bbScoreOptions: ScoreOption[] = [
    { label: '1200点以上', value: 1200 }, { label: '900〜1199点', value: 900 },
    { label: '700〜899点', value: 700 }, { label: '400〜699点', value: 400 },
    { label: '399点以下', value: 0 }
  ];
  get scoreOptions(): ScoreOption[] { return this.game === 'CU' ? this.cuScoreOptions : this.bbScoreOptions; }
  selectScore(player: Player, value: number): void { player.score = player.score === value ? null : value; }
  setGame(game: 'CU' | 'BB'): void {
    if (this.game === game) return;
    this.game = game;
    this.players.forEach(player => this.reset(player));
  }
  result(player: Player) {
    return player.score === null ? null : judgePrize(this.game, player.score, player.centerBull ? 2 : 0, player.lowTon, player.otherAward, player.threeInTheBlack, player.repeatedScore);
  }
  reset(player: Player): void { Object.assign(player, this.emptyPlayer()); }
  resetAll(): void { this.players.forEach(player => this.reset(player)); }
  private emptyPlayer(): Player { return { score: null, repeatedScore: false, lowTon: false, otherAward: false, threeInTheBlack: false, centerBull: false, nearNextBorder: false }; }
}
