import { VelaWorkspace, type WorkspaceStorage } from '@luxalgo/vela/workspace';
import { DerivProvider } from './deriv-provider';

const storage: WorkspaceStorage = {
  get: (key) => window.localStorage.getItem('kimkayfx:' + key),
  set: (key, value) => window.localStorage.setItem('kimkayfx:' + key, value),
  remove: (key) => window.localStorage.removeItem('kimkayfx:' + key)
};

const workspace = new VelaWorkspace('#chart', {
  layout: '1',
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

void workspace.chart.ready().then(() => {
  console.info('[KimKayFX] Chart ready — Deriv market feed connected.');
}).catch((error: unknown) => {
  console.error('[KimKayFX] Chart initialization:', error);
});

(window as Window & { kimkayfx?: VelaWorkspace }).kimkayfx = workspace;