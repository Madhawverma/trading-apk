const WebSocket = require('ws');
const { loadDb, recalculateAllAccounts } = require('../store/db');

const FMP_API_KEY = process.env.FMP_API_KEY || 'msdKxjIX5sTSFzfw7jrOc0iyyWsJ7ds1';
const FMP_FOREX_WS = 'wss://forex.financialmodelingprep.com';
const FMP_CRYPTO_WS = 'wss://crypto.financialmodelingprep.com';

let forexWs = null;
let cryptoWs = null;

function connectStream(url, label, subscribeTickers, onTickBroadcast) {
  try {
    const ws = new WebSocket(url);

    ws.on('open', () => {
      console.log(`[FMP WS:${label}] Connected. Authenticating...`);
      ws.send(JSON.stringify({ event: 'login', data: { apiKey: FMP_API_KEY } }));
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.event === 'login' && msg.status === 200) {
          console.log(`[FMP WS:${label}] Authenticated. Subscribing to ${subscribeTickers.length} tickers...`);
          ws.send(JSON.stringify({ event: 'subscribe', data: { ticker: subscribeTickers } }));
          return;
        }
        if (msg.event === 'login' && msg.status !== 200) {
          console.warn(`[FMP WS:${label}] Auth failed (plan may not include WebSocket):`, msg.message || msg);
          ws.close();
          return;
        }

        // Tick payload: { s: 'eurusd', lp: 1.0845, bp: 1.0845, ap: 1.0846, ... }
        if (msg.s && (msg.lp || msg.bp || msg.ap)) {
          const cleanId = String(msg.s).toUpperCase().replace('/', '');
          const db = loadDb();
          const sym = db.symbols.find((s) => s.id.toUpperCase() === cleanId);
          if (sym) {
            const digits = sym.digits || 4;
            const rawPrice = Number(msg.bp || msg.lp || msg.ap);
            if (!Number.isNaN(rawPrice) && rawPrice > 0) {
              sym.bid = Number(rawPrice.toFixed(digits));
              sym.ask = msg.ap
                ? Number(Number(msg.ap).toFixed(digits))
                : Number((sym.bid + sym.spread * (10 ** -digits)).toFixed(digits));
              recalculateAllAccounts();
              if (onTickBroadcast) {
                onTickBroadcast({
                  type: 'MARKET_TICK',
                  symbol: sym.id,
                  bid: sym.bid,
                  ask: sym.ask,
                  timestamp: Date.now(),
                });
              }
            }
          }
        }
      } catch {
        // Ignore malformed frames
      }
    });

    ws.on('error', (err) => {
      console.warn(`[FMP WS:${label}] Error:`, err.message);
    });

    ws.on('close', () => {
      console.log(`[FMP WS:${label}] Disconnected.`);
    });

    return ws;
  } catch (err) {
    console.warn(`[FMP WS:${label}] Init failed:`, err.message);
    return null;
  }
}

function initFmpBridge(onTickBroadcast) {
  forexWs = connectStream(
    FMP_FOREX_WS,
    'Forex',
    ['eurusd', 'gbpusd', 'usdjpy', 'audusd', 'usdcad', 'usdchf', 'nzdusd', 'xauusd'],
    onTickBroadcast
  );
  cryptoWs = connectStream(
    FMP_CRYPTO_WS,
    'Crypto',
    ['btcusd', 'ethusd', 'solusd', 'xrpusd'],
    onTickBroadcast
  );
}

module.exports = { initFmpBridge, forexWs, cryptoWs };
