import { VelaWorkspace, type WorkspaceStorage } from '@luxalgo/vela/workspace';
import { DerivProvider } from './deriv-provider';

const storage: WorkspaceStorage = {
  get: (key) => window.localStorage.getItem('kimkayfx:' + key),
  set: (key, value) => window.localStorage.setItem('kimkayfx:' + key, value),
  remove: (key) => window.localStorage.removeItem('kimkayfx:' + key)
};

const workspace = new VelaWorkspace('#chart', {
  layout: false,
  symbol: 'deriv:frxEURUSD',
  timeframe: '60',
  bars: 500,
  live: true,
  theme: 'light',
  autofocus: true,
  persist: 'kimkayfx-main',
  storage,
  providers: { deriv: () => new DerivProvider() },
  drawings: true,
  timezone: 'Etc/UTC'
});

const message = document.querySelector<HTMLDivElement>('#chart-message');
void workspace.chart.ready().then(() => {
  message?.remove();
  console.info('[KimKayFX] Chart ready.');
}).catch((error: unknown) => {
  console.error('[KimKayFX] Chart initialization:', error);
  const host = document.querySelector<HTMLElement>('#chart');
  if (host) {
    const panel = document.createElement('div');
    panel.id = 'chart-message';
    panel.className = 'error';
    panel.textContent = 'Deriv chart could not load: ' + (error instanceof Error ? error.message : String(error));
    if (message) { message.className = 'error'; message.textContent = panel.textContent; } else host.append(panel);
  }
});

(window as Window & { kimkayfx?: VelaWorkspace }).kimkayfx = workspace;