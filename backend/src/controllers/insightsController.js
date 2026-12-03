const { loadDb } = require('../store/db');

const FMP_API_KEY = process.env.FMP_API_KEY || 'msdKxjIX5sTSFzfw7jrOc0iyyWsJ7ds1';
const FMP_BASE_URL = 'https://financialmodelingprep.com/api/v3';

// GET /api/insights/calendar
exports.getCalendar = async (req, res) => {
  const db = loadDb();
  try {
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const from = today.toISOString().split('T')[0];
    const to = nextWeek.toISOString().split('T')[0];

    const url = `${FMP_BASE_URL}/economic_calendar?from=${from}&to=${to}&apikey=${FMP_API_KEY}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        const events = data.slice(0, 20).map((item, idx) => ({
          id: `cal_${idx}_${Date.now()}`,
          time: item.date ? item.date.split(' ')[1]?.substring(0, 5) || '12:00' : '12:00',
          date: item.date ? item.date.split(' ')[0] : from,
          currency: item.currency || 'USD',
          impact: (item.impact || 'Medium').toUpperCase(),
          title: item.event || 'Economic Event',
          actual: item.actual !== null && item.actual !== undefined ? String(item.actual) : '-',
          forecast: item.estimate !== null && item.estimate !== undefined ? String(item.estimate) : '-',
          previous: item.previous !== null && item.previous !== undefined ? String(item.previous) : '-',
        }));
        return res.json({
          success: true,
          source: 'FMP_LIVE',
          count: events.length,
          events,
        });
      }
    }
  } catch (err) {
    console.warn('[Insights] FMP calendar fallback:', err.message);
  }

  return res.json({
    success: true,
    source: 'LOCAL_FALLBACK',
    count: db.calendarEvents.length,
    events: db.calendarEvents,
  });
};

// GET /api/insights/news
exports.getNews = async (req, res) => {
  const db = loadDb();
  try {
    const url = `${FMP_BASE_URL}/fmp/articles?page=0&size=15&apikey=${FMP_API_KEY}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      const articles = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : []);
      if (articles.length > 0) {
        const news = articles.map((item, idx) => ({
          id: `news_${idx}_${Date.now()}`,
          title: item.title || 'Market Update',
          summary: (item.content || '').replace(/<[^>]*>?/gm, '').slice(0, 180) + '...',
          source: item.site || 'Financial Modeling Prep',
          time: item.date || new Date().toISOString(),
          category: item.tickers || 'Market',
          impact: 'HIGH',
          url: item.link || '',
        }));
        return res.json({
          success: true,
          source: 'FMP_LIVE',
          count: news.length,
          news,
        });
      }
    }
  } catch (err) {
    console.warn('[Insights] FMP news fallback:', err.message);
  }

  return res.json({
    success: true,
    source: 'LOCAL_FALLBACK',
    count: db.news.length,
    news: db.news,
  });
};

// GET /api/insights/signals
exports.getSignals = (req, res) => {
  const db = loadDb();
  // Generate dynamic signals based on current live symbol prices
  const dynamicSignals = (db.tradingSignals || []).map((sig) => {
    const sym = db.symbols.find((s) => s.id === sig.symbolId || s.name === sig.symbol);
    if (!sym) return sig;
    const isBuy = sig.type === 'BUY';
    const entry = isBuy ? sym.ask : sym.bid;
    const pip = 10 ** -sym.digits;
    const sl = Number((isBuy ? entry - 25 * pip : entry + 25 * pip).toFixed(sym.digits));
    const tp = Number((isBuy ? entry + 50 * pip : entry - 50 * pip).toFixed(sym.digits));
    return {
      ...sig,
      entry,
      sl,
      tp,
      currentPrice: entry,
    };
  });

  return res.json({
    success: true,
    count: dynamicSignals.length,
    signals: dynamicSignals,
  });
};

// GET /api/insights/overview
exports.getOverview = (req, res) => {
  const db = loadDb();
  return res.json({
    success: true,
    calendar: db.calendarEvents.slice(0, 3),
    news: db.news.slice(0, 3),
    signals: db.tradingSignals.slice(0, 3),
  });
};
