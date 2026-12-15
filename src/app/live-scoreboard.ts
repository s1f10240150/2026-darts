import { isScoreboardView, ScoreboardView } from './scoreboard-data';

interface LiveResponse {
  ok: boolean;
  view?: unknown;
  error?: string;
}

declare global {
  interface Window {
    dartsScoreboardReceive?: (response: LiveResponse) => void;
  }
}

export interface LiveConfig {
  appsScriptUrl: string;
  refreshMs: number;
}

export async function readLiveConfig(): Promise<LiveConfig | null> {
  const response = await fetch('assets/live-config.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('ライブ接続設定を読み込めませんでした。');
  const config: unknown = await response.json();
  if (!config || typeof config !== 'object') throw new Error('ライブ接続設定が正しくありません。');
  const value = config as Partial<LiveConfig>;
  if (!value.appsScriptUrl) return null;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(value.appsScriptUrl)) {
    throw new Error('Apps ScriptのウェブアプリURLを確認してください。');
  }
  return { appsScriptUrl: value.appsScriptUrl, refreshMs: Math.max(3000, Number(value.refreshMs) || 5000) };
}

/** Apps ScriptのレスポンスをCORS対応の通常のfetchで取得する。 */
export async function readLiveScoreboard(url: string): Promise<ScoreboardView> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${url}?t=${Date.now()}`, {
      cache: 'no-store',
      mode: 'cors',
      signal: controller.signal
    });
    if (!response.ok) throw new Error('スプレッドシートを読み込めませんでした。');
    const body = await response.text();
    const match = body.match(/^window\.dartsScoreboardReceive\(([\s\S]+)\);\s*$/);
    if (!match) throw new Error('スプレッドシートの応答形式が正しくありません。');
    const result = JSON.parse(match[1]) as LiveResponse;
    if (!result?.ok) throw new Error(result?.error || 'スプレッドシートを読み込めませんでした。');
    if (!isScoreboardView(result.view)) throw new Error('スプレッドシートの集計形式が正しくありません。');
    return result.view;
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') {
      throw new Error('スプレッドシートへの接続がタイムアウトしました。');
    }
    throw cause instanceof Error ? cause : new Error('スプレッドシートに接続できませんでした。');
  } finally {
    window.clearTimeout(timeout);
  }
}
