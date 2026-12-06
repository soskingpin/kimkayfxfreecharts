import type { DataProvider, BarRange, SymbolDescriptor, OHLCV } from '@luxalgo/vela';

const APP_ID = '1089'; // Public example app ID; register your own Deriv app ID for production.
const ENDPOINT = `wss://ws.derivws.com/websockets/v3?app_id=${APP_ID}`;

const SYMBOLS: SymbolDescriptor[] = [
  ['frxEURUSD', 'EUR / USD'], ['frxGBPUSD', 'GBP / USD'], ['frxUSDJPY', 'USD / JPY'],
  ['frxAUDUSD', 'AUD / USD'], ['frxUSDCAD', 'USD / CAD'], ['frxUSDCHF', 'USD / CHF'],
  ['frxNZDUSD', 'NZD / USD'], ['frxEURGBP', 'EUR / GBP'], ['frxEURJPY', 'EUR / JPY'],
  ['frxGBPJPY', 'GBP / JPY'], ['frxXAUUSD', 'Gold / USD'], ['frxXAGUSD', 'Silver / USD']
].map(([ticker, description]) => ({ ticker, description, type: 'forex' }));

type Candle = { epoch: number; open: string | number; high: string | number; low: string | number; close: string | number; volume?: string | number };

function toBar(c: Candle): OHLCV {
  return { time: Number(c.epoch) * 1000, open: Number(c.open), high: Number(c.high), low: Number(c.low), close: Number(c.close), volume: Number(c.volume ?? 0) };
}

function granularity(timeframe: string): number {
  const tf = timeframe.toUpperCase();
  if (tf === 'D' || tf === '1D') return 86400;
  if (tf === 'W' || tf === '1W') return 604800;
  if (tf === 'M' || tf === '1M') return 2592000;
  const minutes = Number.parseInt(tf, 10);
  return Number.isFinite(minutes) && minutes > 0 ? Math.min(minutes * 60, 86400) : 3600;
}

function connect(): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(ENDPOINT);
    const timeout = window.setTimeout(() => { socket.close(); reject(new Error('Deriv connection timed out')); }, 12000);
    socket.addEventListener('open', () => { window.clearTimeout(timeout); resolve(socket); }, { once: true });
    socket.addEventListener('error', () => { window.clearTimeout(timeout); reject(new Error('Could not connect to Deriv')); }, { once: true });
  });
}

export class DerivProvider implements DataProvider {
  info() {
    return { displayName: 'Deriv', supportedTimeframes: ['1', '5', '15', '30', '60', '120', '240', 'D', 'W', 'M'], capabilities: { enumerate: true, stream: true, symbolInfo: true } };
  }

  async listSymbols(): Promise<SymbolDescriptor[]> { return SYMBOLS; }

  async getSymbolInfo(ticker: string) {
    return { ticker, timezone: 'Etc/UTC', session: '24x7', timeframes: { finest: '1', default: '60' }, volume: true };
  }

  async getBars(ticker: string, timeframe: string, range: BarRange): Promise<OHLCV[]> {
    const socket = await connect();
    try {
      const request: Record<string, unknown> = {
        ticks_history: ticker, style: 'candles', granularity: granularity(timeframe),
        count: Math.max(1, Math.min(range.limit ?? 500, 5000)),
        end: range.to ? Math.floor(range.to / 1000) : 'latest'
      };
      if (range.from) request.start = Math.floor(range.from / 1000);
      return await new Promise((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error('Deriv history request timed out')), 15000);
        socket.addEventListener('message', (event) => {
          const payload = JSON.parse(String(event.data)) as { error?: { message?: string }; candles?: Candle[] };
          if (payload.error) { window.clearTimeout(timer); reject(new Error(payload.error.message ?? 'Deriv history error')); return; }
          if (payload.candles) {
            window.clearTimeout(timer);
            const bars = payload.candles.map(toBar).filter((bar) => Number.isFinite(bar.time)).sort((a, b) => a.time - b.time);
            resolve(bars.filter((bar, index) => index === 0 || bars[index - 1]!.time !== bar.time));
          }
        });
        socket.send(JSON.stringify(request));
      });
    } finally { socket.close(); }
  }

  subscribe(ticker: string, timeframe: string, onBar: (bar: OHLCV) => void): () => void {
    let socket: WebSocket | undefined;
    let stopped = false;
    void connect().then((ws) => {
      socket = ws;
      if (stopped) { ws.close(); return; }
      ws.addEventListener('message', (event) => {
        const payload = JSON.parse(String(event.data)) as { error?: { message?: string }; ohlc?: Candle };
        if (payload.ohlc) onBar(toBar(payload.ohlc));
        if (payload.error) console.warn('[KimKayFX] Deriv stream:', payload.error.message);
      });
      ws.send(JSON.stringify({ ticks_history: ticker, style: 'candles', granularity: granularity(timeframe), count: 1, end: 'latest', subscribe: 1 }));
    }).catch((error: unknown) => console.warn('[KimKayFX] Deriv stream unavailable:', error));
    return () => { stopped = true; socket?.close(); };
  }
}