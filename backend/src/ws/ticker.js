const { WebSocketServer } = require('ws');
const { loadDb, saveDb, recalculateAllAccounts } = require('../store/db');
const { initBinanceBridge } = require('./binanceBridge');
const { initFmpBridge } = require('./fmpBridge');

let wss = null;
let tickerInterval = null;

function setupWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    // Send immediate snapshot on connect
    try {
      const db = loadDb();
      recalculateAllAccounts();
      const activeAccount = db.accounts.find(a => a.accountNumber === db.activeAccountId);
      const activePositions = db.positions.filter(p => p.accountId === db.activeAccountId);

      ws.send(JSON.stringify({
        type: 'INIT_SNAPSHOT',
        symbols: db.symbols,
        account: activeAccount,
        positions: activePositions,
        timestamp: Date.now(),
      }));
    } catch (err) {
      console.warn('[WS] Error sending snapshot:', err.message);
    }

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.action === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        }
      } catch (e) {
        // ignore non-json
      }
    });

    ws.on('error', (err) => {
      console.warn('[WS] Client error:', err.message);
    });
  });

  // Background ticker loop (for Forex/Metals/Indices smoothing)
  startTickerLoop();

  // Initialize Institutional Live Binance Real-Market Stream Bridge
  // Binance bridge disabled — using FMP API & FMP WebSocket for market data
  // initBinanceBridge(broadcast);
  initFmpBridge(broadcast);

  console.log('[WS] WebSocket Server initialized on path /ws');
  return wss;
}

function broadcast(type, payload) {
  if (!wss) return;
  const message = JSON.stringify({
    type,
    payload,
    timestamp: Date.now(),
  });

  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(message);
    }
  });
}

function startTickerLoop() {
  if (tickerInterval) clearInterval(tickerInterval);

  tickerInterval = setInterval(() => {
    if (!wss || wss.clients.size === 0) return;

    const db = loadDb();
    const updatedSymbols = [];

    // Simulate micro-ticks on 3 random non-crypto symbols (Forex/Metals/Indices) to keep feed organic
    const nonCrypto = db.symbols.filter(s => s.category !== 'Crypto');
    const candidates = [...nonCrypto].sort(() => 0.5 - Math.random()).slice(0, 3);

    for (const sym of candidates) {
      const digits = sym.digits;
      const pip = 10 ** -digits;
      const deltaPips = (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 2) + 1);
      const newBid = Number((sym.bid + (deltaPips * pip)).toFixed(digits));
      const spreadDiff = sym.spread * pip;
      const newAsk = Number((newBid + spreadDiff).toFixed(digits));

      sym.bid = newBid;
      sym.ask = newAsk;
      sym.high24h = Math.max(sym.high24h, newAsk);
      sym.low24h = Math.min(sym.low24h, newBid);
      sym.sparkline = [...sym.sparkline.slice(1), newBid];

      updatedSymbols.push({
        id: sym.id,
        bid: sym.bid,
        ask: sym.ask,
        spread: sym.spread,
        high24h: sym.high24h,
        low24h: sym.low24h,
        sparkline: sym.sparkline,
      });
    }

    if (updatedSymbols.length > 0) {
      saveDb();
      recalculateAllAccounts();

      const activeAccount = db.accounts.find(a => a.accountNumber === db.activeAccountId);
      const activePositions = db.positions.filter(p => p.accountId === db.activeAccountId);

      broadcast('TICK_UPDATE', {
        symbols: updatedSymbols,
        account: activeAccount,
        positions: activePositions,
        source: 'EXNESS_SMOOTH_FEED',
      });
    }
  }, 2000);
}

module.exports = {
  setupWebSocket,
  broadcast,
};
