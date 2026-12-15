import { Component, OnDestroy, OnInit } from '@angular/core';
import { ScoreboardComponent } from './scoreboard.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ScoreboardComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly designWidth = 1920;
  private readonly designHeight = 1080;
  ngOnInit(): void { this.fitScoreboard(); window.addEventListener('resize', this.fitScoreboard); }
  ngOnDestroy(): void { window.removeEventListener('resize', this.fitScoreboard); }
  private readonly fitScoreboard = (): void => {
    const scale = Math.min(window.innerWidth / this.designWidth, window.innerHeight / this.designHeight);
    const left = (window.innerWidth - this.designWidth * scale) / 2;
    const top = (window.innerHeight - this.designHeight * scale) / 2;
    const root = document.documentElement.style;
    root.setProperty('--scoreboard-scale', String(scale));
    root.setProperty('--scoreboard-left', `${left}px`);
    root.setProperty('--scoreboard-top', `${top}px`);
  };
}
