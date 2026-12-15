import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { AWARD_NAMES, AwardName } from './scoreboard-data';

interface Throw { label: string; score: number }
const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

@Component({
  selector: 'app-score-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './score-input.component.html',
  styleUrls: ['./score-input.component.css', './score-input.mobile.css', './score-input.theme.css', './score-input.result.css', './score-input.players.css']
})
export class ScoreInputComponent {
  readonly playerOptions = [1, 2, 3, 4];
  playerCount = 1;
  selectedPlayerCount = 1;
  started = false;
  private playerThrows: Throw[][] = [[]];
  private turnIndex = 0;
  get playerIndex(): number { return this.turnIndex % this.playerCount; }
  get playerName(): string { return `P${this.playerIndex + 1}`; }
  get roundIndex(): number { return Math.floor(this.turnIndex / this.playerCount); }
  get throws(): Throw[] { return this.playerThrows[this.playerIndex]; }
  set throws(value: Throw[]) { this.playerThrows[this.playerIndex] = value; }
  get hasThrows(): boolean { return this.playerThrows.some(throws => throws.length > 0); }
  startGame(count: number): void {
    if (!this.playerOptions.includes(count)) return;
    this.playerCount = count;
    this.playerThrows = Array.from({ length: count }, () => []);
    this.turnIndex = 0;
    this.started = true;
  }
  get players() {
    return this.playerThrows.map((throws, index) => ({
      name: `P${index + 1}`, total: this.roundTotal(throws),
      awards: this.countAwards(throws)
    }));
  }
  get results() {
    return this.players.map(player => ({ ...player,
      rank: 1 + this.players.filter(other => other.total > player.total).length
    })).sort((a, b) => b.total - a.total);
  }
  get nextPlayerName(): string { return `P${(this.playerIndex + 1) % this.playerCount + 1}`; }
  rule: 'CU' | 'BB' = 'CU';
  get bullScore(): number { return 50; }
  get centerBullScore(): number { return this.rule === 'BB' ? 70 : 50; }
  setRule(rule: 'CU' | 'BB'): void { if (!this.hasThrows) this.rule = rule; }
  readonly maxRounds = 8;
  get currentRound(): Throw[] { return this.throws.slice(this.roundIndex * 3); }
  get roundComplete(): boolean { return this.currentRound.length === 3; }
  get gameComplete(): boolean { return this.roundIndex === this.maxRounds - 1 && this.playerIndex === this.playerCount - 1 && this.roundComplete; }
  nextRound(): void { if (this.roundComplete && !this.gameComplete) this.turnIndex++; }
  readonly numbers = NUMBERS.map((value, index) => ({ value, ...this.point(226, index * 18) }));
  get segments() { return NUMBERS.flatMap((value, index) => [
    { inner: 24, outer: 112, multiplier: 1, name: 'シングル' },
    { inner: 112, outer: 130, multiplier: 3, name: 'トリプル' },
    { inner: 130, outer: 180, multiplier: 1, name: 'シングル' },
    { inner: 180, outer: 202, multiplier: 2, name: 'ダブル' }
  ].map(ring => ({
    path: this.wedge(ring.inner, ring.outer, index * 18 - 9, index * 18 + 9),
    score: this.rule === 'BB' && ring.outer === 112 ? 50 : value * ring.multiplier,
    label: this.rule === 'BB' && ring.outer === 112 ? 'ビッグブル' : `${value} ${ring.name}`,
    fill: ring.multiplier === 1 ? (index % 2 ? '#f4f4f2' : '#202124') : (index % 2 ? '#3435b3' : '#b92d3a')
  }))); }

  get total(): number { return this.throws.reduce((sum, item) => sum + item.score, 0); }
  get rounds(): Throw[][] {
    return Array.from({ length: Math.ceil(this.throws.length / 3) }, (_, index) => this.throws.slice(index * 3, index * 3 + 3));
  }
  roundTotal(round: Throw[]): number { return round.reduce((sum, item) => sum + item.score, 0); }
  roundAward(round: Throw[]): AwardName | null {
    if (this.rule !== 'CU' || round.length !== 3) return null;
    const sameLabel = round.every(hit => hit.label === round[0].label);
    if (sameLabel && round[0].label === 'ブル（中心）') return '3 IN THE BLACK';
    if (round.every(hit => hit.label === 'ブル（中心）' || hit.label === 'ブル（外側）')) return 'HAT TRICK';
    if (sameLabel && round[0].label === '20 トリプル') return 'TON 80';
    if (sameLabel && /^\d+ (ダブル|トリプル)$/.test(round[0].label)) return '3 IN A BED';
    const score = this.roundTotal(round);
    if (score >= 151) return 'HIGH TON';
    if (score >= 100) return 'LOW TON';
    return null;
  }
  get awardCounts(): { name: AwardName; count: number }[] {
    return this.countAwards(this.throws);
  }
  private countAwards(throws: Throw[]): { name: AwardName; count: number }[] {
    const awards = Array.from({ length: Math.floor(throws.length / 3) }, (_, index) =>
      this.roundAward(throws.slice(index * 3, index * 3 + 3)));
    return AWARD_NAMES.map(name => ({ name, count: awards.filter(award => award === name).length }));
  }
  add(label: string, score: number): void {
    if (this.started && !this.roundComplete && !this.gameComplete) this.throws = [...this.throws, { label, score }];
  }
  undo(): void {
    if (!this.hasThrows) return;
    if (!this.currentRound.length && this.turnIndex > 0) this.turnIndex--;
    this.throws = this.throws.slice(0, -1);
  }
  newGame(): void {
    this.playerThrows = Array.from({ length: this.playerCount }, () => []);
    this.turnIndex = 0;
    this.started = false;
  }
  reset(): void {
    if (this.hasThrows && window.confirm('全員の合計点と投げた記録をリセットしますか？')) {
      this.newGame();
    }
  }
  private point(radius: number, degrees: number): { x: number; y: number } {
    const radians = degrees * Math.PI / 180;
    return { x: 250 + radius * Math.sin(radians), y: 250 - radius * Math.cos(radians) };
  }
  private wedge(inner: number, outer: number, start: number, end: number): string {
    const a = this.point(outer, start), b = this.point(outer, end);
    const c = this.point(inner, end), d = this.point(inner, start);
    return `M ${a.x} ${a.y} A ${outer} ${outer} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${inner} ${inner} 0 0 0 ${d.x} ${d.y} Z`;
  }
}
