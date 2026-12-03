const WebSocket = require('ws');
const { loadDb, saveDb, recalculateAllAccounts } = require('../store/db');

// Binance public WebSocket feed URL (no API key required, zero-latency 24/7 real stream)
const BINANCE_WS_URL = 'wss://stream.binance.com:9443/ws/!miniTicker@arr';

let binanceWs = null;
let reconnectTimer = null;

// Map backend symbol IDs to Binance ticker symbols
const BINANCE_SYMBOL_MAP = {
  'BTCUSD': 'BTCUSDT',
  'ETHUSD': 'ETHUSDT',
  'SOLUSD': 'SOLUSDT',
  'XRPUSD': 'XRPUSDT',
};

// Reverse map for fast incoming lookup
const REVERSE_MAP = {
  'BTCUSDT': 'BTCUSD',
  'ETHUSDT': 'ETHUSD',
  'SOLUSDT': 'SOLUSD',
  'XRPUSDT': 'XRPUSD',
};

/**
 * Connect to live Binance market stream bridge
 * Streams real institutional crypto ticks directly into Exness engine
 */
function initBinanceBridge(onTickBroadcast) {
  if (binanceWs) {
    try {
      binanceWs.removeAllListeners();
      binanceWs.terminate();
    } catch (e) {}
  }

  console.log('[Binance Bridge] Connecting to institutional stream:', BINANCE_WS_URL);

  try {
    binanceWs = new WebSocket(BINANCE_WS_URL);

    binanceWs.on('open', () => {
      console.log('[Binance Bridge] Live real-market stream CONNECTED');
    });

    binanceWs.on('message', (data) => {
      try {
        const miniTickers = JSON.parse(data.toString());
        if (!Array.isArray(miniTickers)) return;

        const db = loadDb();
        const updatedSymbols = [];

        for (const ticker of miniTickers) {
          const appSymbolId = REVERSE_MAP[ticker.s];
          if (!appSymbolId) continue;

          const sym = db.symbols.find(s => s.id === appSymbolId);
          if (!sym) continue;

          const lastPrice = parseFloat(ticker.c);
          if (isNaN(lastPrice) || lastPrice <= 0) continue;

          const digits = sym.digits;
          const spreadDiff = sym.spread * (10 ** -digits);

          const newBid = Number(lastPrice.toFixed(digits));
          const newAsk = Number((newBid + spreadDiff).toFixed(digits));

          // Calculate 24h high/low from Binance
          if (ticker.h) sym.high24h = Number(parseFloat(ticker.h).toFixed(digits));
          if (ticker.l) sym.low24h = Number(parseFloat(ticker.l).toFixed(digits));

          // 24h change %
          if (ticker.o) {
            const openPrice = parseFloat(ticker.o);
            if (openPrice > 0) {
              sym.changePercent = Number((((lastPrice - openPrice) / openPrice) * 100).toFixed(2));
            }
          }

          sym.bid = newBid;
          sym.ask = newAsk;
          sym.sparkline = [...sym.sparkline.slice(1), newBid];

          updatedSymbols.push({
            id: sym.id,
            bid: sym.bid,
            ask: sym.ask,
            spread: sym.spread,
            high24h: sym.high24h,
            low24h: sym.low24h,
            changePercent: sym.changePercent,
            sparkline: sym.sparkline,
          });
        }

        if (updatedSymbols.length > 0) {
          saveDb();
          recalculateAllAccounts();

          const activeAccount = db.accounts.find(a => a.accountNumber === db.activeAccountId);
          const activePositions = db.positions.filter(p => p.accountId === db.activeAccountId);

          if (typeof onTickBroadcast === 'function') {
            onTickBroadcast('TICK_UPDATE', {
              symbols: updatedSymbols,
              account: activeAccount,
              positions: activePositions,
              source: 'BINANCE_REAL_STREAM',
            });
          }
        }
      } catch (err) {
        // silent parse error
      }
    });

    binanceWs.on('error', (err) => {
      console.warn('[Binance Bridge] Stream warning:', err.message);
    });

    binanceWs.on('close', () => {
      console.log('[Binance Bridge] Stream closed. Auto-reconnecting in 5 seconds...');
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => initBinanceBridge(onTickBroadcast), 5000);
    });
  } catch (err) {
    console.warn('[Binance Bridge] Init error:', err.message);
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => initBinanceBridge(onTickBroadcast), 5000);
  }
}

module.exports = {
  initBinanceBridge,
};

