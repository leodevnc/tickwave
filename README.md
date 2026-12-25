# Tickwave

Browser-based charting for crypto and macro markets. The interface includes candlestick and line charts, monthly intervals, drawing tools, moving averages, log scale, a watchlist including WLD and ZEC/USDT, and a separate macro section for the Federal Reserve balance sheet (WALCL) the U.S. Dollar Index (DXY), and COMEX gold futures (GOLD, GC=F in USD per troy ounce). GOLD follows the futures series and can show contract roll effects.

## Run locally

```sh
node scripts/build.mjs
node scripts/dev.mjs
```

Open http://127.0.0.1:8000. Use Node.js 22 or later. Rebuild and restart after editing the app or local snapshots. The crypto chart can request Binance's public market-data endpoint when local snapshots are absent. Availability depends on your browser and network.

## Data and deployment

This repository contains the chart application, not the hosted site's settings or historical data snapshots. For full offline history, provide authorized `dist/WALCL.json`, `dist/DXY.json` and `dist/GOLD.json`. WALCL uses rows of `[timeMs, valueInTrillionUSD]`; DXY and GOLD use `[timeMs, open, high, low, close, volume]`. Optional cached crypto candles use the same six-column form in files such as `dist/BTC1d.json`. All timestamps are Unix milliseconds. Keep observations ordered oldest to newest.

The GitHub repository does not deploy changes to the hosted site automatically.

## Development checks

Run `npm test` with Node.js 22 or newer. No packages or credentials are required. The checks cover script loading order, monthly WALCL observations, DXY weekly candles, drawing coordinates across weekends and any locally available snapshots.

Use `node tests/check.mjs --full` to require all 77 local datasets before a complete release. Keep local market files, credentials and Sites configuration outside version control. Review staged changes with `git diff --cached` before publishing.

For a browser smoke test, switch from BTC to WLD monthly, draw a trend line and reload. With macro data available, open WALCL and DXY separately and verify their date labels and supported intervals.


## Macro refresh

The same-origin Worker checks the Federal Reserve H.4.1 total assets series every six hours and Yahoo Finance DX-Y.NYB and GC=F daily bars every 15 minutes while the dashboard is active. These are polling intervals. The Fed publishes weekly. DXY daily values may change before close. Inactive tabs check on return. No background scheduler is required.

The app merges observations by UTC date and retains previously loaded history in local storage. On failure it displays the saved data and retries after five minutes. The server only accepts the five fixed feed names. Generated server bundles include any local snapshots and must stay out of version control.

## Quarterly charts

Choose 3개월 or open `/?symbol=BTC&tf=3M`. UTC calendar quarters start in January, April, July and October. Crypto uses monthly candles with summed volume. DXY and GOLD use daily bars. WALCL uses the last available observation in each quarter. The initial and current quarters can be partial.

## Bitcoin dominance

Open `/?symbol=BTC.D` for Bitcoin's percentage of total crypto market capitalization as reported by CoinMarketCap. Changes are percentage points. This line series uses daily UTC samples, with the latest available intraday reading for today. Weekly, monthly and quarterly views take the last available sample. The Worker checks the feed every 15 minutes while active. Optional `dist/BTC.D.json` contains sorted [UTC day in ms, percentage] pairs. The hosted snapshot uses the first valid hourly observation on seven dates with missing or zero midnight readings. Coverage and methodology can differ across providers.

## Total crypto market capitalization

Open `/?symbol=TOTAL` to chart CoinMarketCap's aggregate USD market cap in trillions. Each point is a sample, with the last available value used for weekly, monthly and calendar-quarter views. The active dashboard checks for updates every 15 minutes. An optional `dist/TOTAL.json` contains UTC day timestamps in milliseconds paired with USD trillions. The private snapshot begins on 2013-04-29 and uses the first available hourly reading on 2022-05-13 and 2023-01-05.

## License

The original project code is licensed under the [MIT License](LICENSE). Third-party market data, feeds, trademarks, and service terms are not covered by this license. The license does not grant rights to redistribute provider data.
