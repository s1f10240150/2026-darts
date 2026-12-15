import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { judgePrize, PRIZES, PrizeNumber } from './prize-rules';

@Component({
  selector: 'app-prize-tool', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './prize-tool.component.html', styleUrls: ['./prize-tool.component.css']
})
export class PrizeToolComponent {
  game: 'CU' | 'BB' = 'CU';
  score: number | null = null;
  sb: number | null = 0;
  lowTon = false;
  otherAward = false;
  readonly numbers: PrizeNumber[] = [1, 2, 3, 4, 5];
  readonly prizes = PRIZES;
  get result() { return this.score === null || (this.game === 'BB' && this.sb === null) ? null : judgePrize(this.game, this.score, this.sb ?? 0, this.lowTon, this.otherAward); }
  reset(game = this.game): void { this.game = game; this.score = null; this.sb = 0; this.lowTon = false; this.otherAward = false; }
}
