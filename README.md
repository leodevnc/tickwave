# Tickwave

Browser-based charting for crypto and macro markets. The interface includes candlestick and line charts, monthly intervals, drawing tools, moving averages, log scale, a watchlist including WLD, and a separate macro section for the Federal Reserve balance sheet (WALCL) and the U.S. Dollar Index (DXY).

## Run locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000. There is no build step. The crypto chart can request Binance's public market-data endpoint when local snapshots are absent. Availability depends on your browser and network.

## Data and deployment

This repository contains the chart application, not the hosted site's settings or historical data snapshots. Macro charts need separately sourced, authorized `dist/WALCL.json` and `dist/DXY.json`. WALCL uses rows of `[timeMs, valueInTrillionUSD]`; DXY uses `[timeMs, open, high, low, close, volume]`. Optional cached crypto candles use the same six-column form in files such as `dist/BTC1d.json`. All timestamps are Unix milliseconds. Keep observations ordered oldest to newest.

The GitHub repository does not deploy changes to the hosted site automatically.
