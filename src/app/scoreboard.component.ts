import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { isScoreboardView, RankingEntry, ScoreboardView } from './scoreboard-data';
import { readLiveConfig, readLiveScoreboard } from './live-scoreboard';

@Component({
  selector: 'app-scoreboard', standalone: true, imports: [CommonModule],
  templateUrl: './scoreboard.component.html'
})
export class ScoreboardComponent implements OnInit, OnDestroy {
  view: ScoreboardView | null = null;
  error = '';
  live = false;
  updatedAt = new Date();
  readonly rankingSlots = Array.from({ length: 15 }, (_, index) => index);
  readonly latestSlots = Array.from({ length: 20 }, (_, index) => index);
  private refreshTimer: number | null = null;
  private refreshing = false;

  rankingRank(entries: RankingEntry[], index: number): number | null { return entries[index]?.rank ?? null; }
  async toggleFullscreen(): Promise<void> {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }

  async ngOnInit(): Promise<void> {
    await this.refresh();
    const config = await readLiveConfig().catch(() => null);
    if (config) {
      this.refreshTimer = window.setInterval(() => void this.refresh(), config.refreshMs);
    }
  }

  ngOnDestroy(): void {
    if (this.refreshTimer !== null) window.clearInterval(this.refreshTimer);
  }

  async refresh(): Promise<void> {
    if (this.refreshing) return;
    this.refreshing = true;
    try {
      const config = await readLiveConfig();
      if (config) {
        this.view = await readLiveScoreboard(config.appsScriptUrl);
        this.live = true;
      } else {
        this.view = await this.readSnapshot();
      }
      this.updatedAt = new Date(); this.error = '';
    } catch (cause) {
      try { this.view = await this.readSnapshot(); this.live = false; this.error = 'ライブ接続に失敗したため、保存済みデータを表示中'; }
      catch { this.error = cause instanceof Error ? cause.message : 'スコアボードを読み込めませんでした。'; }
    } finally { this.refreshing = false; }
  }

  private async readSnapshot(): Promise<ScoreboardView> {
    const response = await fetch('assets/scoreboard-snapshot.json', { cache: 'no-store' });
    const value: unknown = await response.json();
    if (!response.ok || !isScoreboardView(value)) throw new Error('保存済みスコアボードを読み込めませんでした。');
    return value;
  }
}
