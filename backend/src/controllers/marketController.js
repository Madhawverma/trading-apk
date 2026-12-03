const { loadDb, saveDb, recalculateAllAccounts } = require('../store/db');

const FMP_API_KEY = process.env.FMP_API_KEY || 'msdKxjIX5sTSFzfw7jrOc0iyyWsJ7ds1';
const FMP_BASE_URL = process.env.FMP_BASE_URL || 'https://financialmodelingprep.com/stable';

function mapTimeframeToFmp(tf) {
  switch (tf) {
    case '1m': return '1min';
    case '5m': return '5min';
    case '15m': return '15min';
    case '30m': return '30min';
    case '1h': return '1hour';
    case '4h': return '4hour';
    case '1D': return '1day';
    default: return '5min';
  }
}

function mapSymbolToFmp(symbolId) {
  const clean = symbolId.toUpperCase().replace('/', '');
  if (clean === 'USTEC') return 'QQQ';
  if (clean === 'USOIL') return 'CLUSD';
  return clean;
}

function generateFallbackCandles(symbol, timeframe = '5m', count = 60) {
  const candles = [];
  const basePrice = symbol ? symbol.bid : 100.0;
  const digits = symbol ? symbol.digits : 4;
  let currentClose = basePrice;
  const now = Date.now();

  const intervalMs = timeframe === '1m' ? 60000 :
                     timeframe === '5m' ? 300000 :
                     timeframe === '15m' ? 900000 :
                     timeframe === '30m' ? 1800000 :
                     timeframe === '1h' ? 3600000 :
                     timeframe === '4h' ? 14400000 : 86400000;

  for (let i = count; i >= 0; i--) {
    const timeMs = now - (i * intervalMs);
    const dateObj = new Date(timeMs);
    const timeStr = timeframe === '1D'
      ? `${dateObj.getMonth() + 1}-${dateObj.getDate()}`
      : dateObj.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    const volatility = basePrice * 0.0015;
    const delta = (Math.random() - 0.495) * volatility;
    const open = Number(currentClose.toFixed(digits));
    const close = Number((open + delta).toFixed(digits));
    const high = Number((Math.max(open, close) + Math.random() * volatility * 0.8).toFixed(digits));
    const low = Number((Math.min(open, close) - Math.random() * volatility * 0.8).toFixed(digits));
    const vol = Math.floor(Math.random() * 450 + 50);

    candles.push({
      time: timeStr,
      o: open,
      h: high,
      l: low,
      c: close,
      vol,
      isUp: close >= open,
    });

    currentClose = close;
  }
  return candles;
}

// GET /api/market/symbols
exports.getSymbols = (req, res) => {
  const { category, search } = req.query;
  const db = loadDb();
  let list = db.symbols || [];

  if (category && category !== 'All') {
    list = list.filter(s => s.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const q = search.toUpperCase();
    list = list.filter(s =>
      s.id.toUpperCase().includes(q) ||
      s.name.toUpperCase().includes(q) ||
      s.fullName.toUpperCase().includes(q)
    );
  }

  return res.json({
    success: true,
    count: list.length,
    symbols: list,
  });
};

// GET /api/market/symbols/:id
exports.getSymbolById = (req, res) => {
  const { id } = req.params;
  const db = loadDb();
  const cleanId = id.toUpperCase().replace('/', '');
  const sym = db.symbols.find(s => s.id.toUpperCase().replace('/', '') === cleanId);

  if (!sym) {
    return res.status(404).json({ success: false, message: `Symbol ${id} not found` });
  }

  return res.json({
    success: true,
    symbol: sym,
  });
};

// GET /api/market/candles/:symbol
exports.getCandles = async (req, res) => {
  const { symbol } = req.params;
  const { timeframe = '5m' } = req.query;
  const db = loadDb();
  const cleanId = symbol.toUpperCase().replace('/', '');
  const foundSymbol = db.symbols.find(s => s.id.toUpperCase().replace('/', '') === cleanId);

  try {
    const fmpSymbol = mapSymbolToFmp(cleanId);
    const fmpTf = mapTimeframeToFmp(timeframe);
    const url = `${FMP_BASE_URL}/historical-chart/${fmpTf}?symbol=${fmpSymbol}&apikey=${FMP_API_KEY}`;

    const fetchRes = await fetch(url);
    if (fetchRes.ok) {
      const data = await fetchRes.json();
      if (Array.isArray(data) && data.length > 0) {
        const sorted = [...data].reverse();
        const candles = sorted.map(c => {
          let timeStr = '';
          if (c.date && c.date.includes(' ')) {
            timeStr = c.date.split(' ')[1].substring(0, 5);
          } else if (c.date) {
            timeStr = c.date.substring(5);
          }
          return {
            o: c.open,
            h: c.high,
            l: c.low,
            c: c.close,
            vol: c.volume || Math.floor(Math.random() * 200 + 50),
            time: timeStr,
            isUp: c.close >= c.open,
          };
        });

        return res.json({
          success: true,
          symbol: cleanId,
          timeframe,
          source: 'FMP_LIVE',
          candles,
        });
      }
    }
  } catch (err) {
    console.warn(`[Market] FMP candle fetch fallback for ${cleanId}:`, err.message);
  }

  const fallbackCandles = generateFallbackCandles(foundSymbol, timeframe);
  return res.json({
    success: true,
    symbol: cleanId,
    timeframe,
    source: 'SYNTHETIC_FALLBACK',
    candles: fallbackCandles,
  });
};

// GET /api/market/top-movers
exports.getTopMovers = (req, res) => {
  const db = loadDb();
  const sorted = [...db.symbols].sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));

  const gainers = [...db.symbols].filter(s => s.changePercent > 0).sort((a, b) => b.changePercent - a.changePercent).slice(0, 5);
  const losers = [...db.symbols].filter(s => s.changePercent < 0).sort((a, b) => a.changePercent - b.changePercent).slice(0, 5);
  const mostVolatile = sorted.slice(0, 5);

  return res.json({
    success: true,
    gainers,
    losers,
    mostVolatile,
  });
};

// POST /api/market/refresh
exports.refreshQuotes = async (req, res) => {
  const db = loadDb();
  let updatedCount = 0;

  try {
    const urls = [
      `${FMP_BASE_URL}/batch-forex-quotes?apikey=${FMP_API_KEY}`,
      `${FMP_BASE_URL}/batch-crypto-quotes?apikey=${FMP_API_KEY}`,
      `${FMP_BASE_URL}/batch-commodity-quotes?apikey=${FMP_API_KEY}`,
    ];

    const responses = await Promise.allSettled(urls.map(u => fetch(u).then(r => r.json())));
    const quoteMap = new Map();

    for (const r of responses) {
      if (r.status === 'fulfilled' && Array.isArray(r.value)) {
        for (const item of r.value) {
          if (item && item.symbol && item.price) {
            quoteMap.set(item.symbol.toUpperCase().replace('/', ''), item);
          }
        }
      }
    }

    if (quoteMap.size > 0) {
      for (const sym of db.symbols) {
        const clean = sym.id.toUpperCase().replace('/', '');
        let q = quoteMap.get(clean);
        if (!q && clean === 'USOIL') q = quoteMap.get('CLUSD');
        if (!q && clean === 'XAUUSD') q = quoteMap.get('GCUSD') || quoteMap.get('XAUUSD');

        if (q && q.price) {
          const digits = sym.digits;
          const newBid = Number(Number(q.price).toFixed(digits));
          const spreadDiff = sym.spread * (10 ** -digits);
          const newAsk = Number((newBid + spreadDiff).toFixed(digits));

          sym.bid = newBid;
          sym.ask = newAsk;
          if (typeof q.changesPercentage === 'number') {
            sym.changePercent = Number(q.changesPercentage.toFixed(2));
          }
          if (q.dayHigh) sym.high24h = Number(q.dayHigh.toFixed(digits));
          if (q.dayLow) sym.low24h = Number(q.dayLow.toFixed(digits));
          sym.sparkline = [...sym.sparkline.slice(1), newBid];
          updatedCount++;
        }
      }
      saveDb();
      recalculateAllAccounts();
    }
  } catch (err) {
    console.warn('[Market] FMP live refresh error:', err.message);
  }

  return res.json({
    success: true,
    updatedCount,
    symbols: db.symbols,
  });
};

