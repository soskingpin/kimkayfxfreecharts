# KimKayFX Free Charts

A responsive charting website branded as **KimKayFX Free Charts**, powered by the Vela charting engine.

## Features
- Light theme by default.
- Deriv public market data for supported forex pairs, gold and silver.
- Candlesticks, indicators and drawing tools from Vela.
- Browser-local persistence for chart settings and drawings.
- GitHub Pages deployment.

## Run locally
```bash
npm install
npm run dev
``

## Build
```bash
npm run build
``

## Data and saving
The Deriv adapter uses public market data and does not request your Deriv account password or trading token. It uses Deriv's public example application ID; register your own Deriv app ID and replace `APP_ID` in `src/deriv-provider.ts` for production. Symbol availability depends on Deriv.

Drawings and chart state are stored in this browser on this device. They remain after refresh but do not automatically sync to another device. Firebase/Google sign-in can be added later for cloud sync.

## Upstream and licence
The charting engine is Vela by LuxAlgo, distributed under Apache License 2.0. The chart displays Vela attribution as required by its NOTICE. See https://github.com/LuxAlgo/Vela and https://www.apache.org/licenses/LICENSE-2.0.
