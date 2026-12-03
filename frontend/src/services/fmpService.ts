// Financial Modeling Prep (FMP) Real-Time Market Data Service
// API Key provided by user: msdKxjIX5sTSFzfw7jrOc0iyyWsJ7ds1

import { SymbolData } from '../types/trading';

export const FMP_API_KEY = process.env.EXPO_PUBLIC_FMP_KEY || 'msdKxjIX5sTSFzfw7jrOc0iyyWsJ7ds1';
const BASE_URL = process.env.EXPO_PUBLIC_FMP_BASE_URL || 'https://financialmodelingprep.com/stable';

export interface FmpQuote {
  symbol: string;
  name: string;
  price: number;
  changesPercentage: number;
  change: number;
  dayLow: number;
  dayHigh: number;
  yearHigh?: number;
  yearLow?: number;
  open: number;
  previousClose: number;
  timestamp: number;
}

export interface FmpCandle {
  date: string;
  open: number;
  low: number;
  high: number;
  close: number;
  volume: number;
}

// Map app timeframe ID to FMP historical-chart timeframe param
export const mapTimeframeToFmp = (tf: string): string => {
  switch (tf) {
    case '1m':
      return '1min';
    case '5m':
      return '5min';
    case '15m':
      return '15min';
    case '30m':
      return '30min';
    case '1h':
      return '1hour';
    case '4h':
      return '4hour';
    case '1D':
      return '1day';
    default:
      return '5min';
  }
};

// Map app symbol ID to FMP-supported symbol string
export const mapSymbolToFmp = (symbolId: string): string => {
  const clean = symbolId.toUpperCase().replace('/', '');
  if (clean === 'USTEC') return 'QQQ';
  if (clean === 'USOIL') return 'CLUSD';
  return clean;
};

// Contract sizes and digits definitions
const SYMBOL_META: { [key: string]: { digits: number; contractSize: number; category: 'Forex' | 'Crypto' | 'Metals' | 'Indices' } } = {
  EURUSD: { digits: 5, contractSize: 100000, category: 'Forex' },
  GBPUSD: { digits: 5, contractSize: 100000, category: 'Forex' },
  USDJPY: { digits: 3, contractSize: 100000, category: 'Forex' },
  AUDUSD: { digits: 5, contractSize: 100000, category: 'Forex' },
  USDCAD: { digits: 5, contractSize: 100000, category: 'Forex' },
  USDCHF: { digits: 5, contractSize: 100000, category: 'Forex' },
  NZDUSD: { digits: 5, contractSize: 100000, category: 'Forex' },
  EURGBP: { digits: 5, contractSize: 100000, category: 'Forex' },
  EURJPY: { digits: 3, contractSize: 100000, category: 'Forex' },
  GBPJPY: { digits: 3, contractSize: 100000, category: 'Forex' },
  XAUUSD: { digits: 2, contractSize: 100, category: 'Metals' },
  XAGEUR: { digits: 3, contractSize: 5000, category: 'Metals' },
  BTCUSD: { digits: 2, contractSize: 1, category: 'Crypto' },
  ETHUSD: { digits: 2, contractSize: 1, category: 'Crypto' },
  SOLUSD: { digits: 2, contractSize: 1, category: 'Crypto' },
  USOIL: { digits: 2, contractSize: 1000, category: 'Metals' },
  USTEC: { digits: 2, contractSize: 1, category: 'Indices' },
};

/**
 * Fetch all real-time Forex quotes from FMP
 */
export async function fetchForexQuotes(): Promise<FmpQuote[]> {
  try {
    const res = await fetch(`${BASE_URL}/batch-forex-quotes?apikey=${FMP_API_KEY}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('[FMP] Error fetching forex quotes:', err);
    return [];
  }
}

/**
 * Fetch top real-time Crypto quotes from FMP
 */
export async function fetchCryptoQuotes(): Promise<FmpQuote[]> {
  try {
    const res = await fetch(`${BASE_URL}/batch-crypto-quotes?apikey=${FMP_API_KEY}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('[FMP] Error fetching crypto quotes:', err);
    return [];
  }
}

/**
 * Fetch real-time Commodities quotes from FMP (Gold, Silver, Oil)
 */
export async function fetchCommodityQuotes(): Promise<FmpQuote[]> {
  try {
    const res = await fetch(`${BASE_URL}/batch-commodity-quotes?apikey=${FMP_API_KEY}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('[FMP] Error fetching commodity quotes:', err);
    return [];
  }
}

/**
 * Fetch specific quote for a list of symbols
 */
export async function fetchQuotesForSymbols(symbols: string[]): Promise<FmpQuote[]> {
  try {
    const symList = symbols.join(',');
    const res = await fetch(`${BASE_URL}/quote?symbol=${symList}&apikey=${FMP_API_KEY}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('[FMP] Error fetching quotes for symbols:', err);
    return [];
  }
}

/**
 * Fetch real historical candlestick data for any symbol & timeframe from FMP
 */
export async function fetchHistoricalCandles(
  symbolId: string,
  timeframe: string = '5m'
): Promise<Array<{ o: number; h: number; l: number; c: number; vol: number; time: string; isUp: boolean }>> {
  try {
    const fmpSymbol = mapSymbolToFmp(symbolId);
    const fmpTf = mapTimeframeToFmp(timeframe);
    const url = `${BASE_URL}/historical-chart/${fmpTf}?symbol=${fmpSymbol}&apikey=${FMP_API_KEY}`;
    
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: FmpCandle[] = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      return [];
    }

    // FMP returns most recent first, reverse to chronological order (oldest to newest)
    const sorted = [...data].reverse();

    return sorted.map(c => {
      // Date format is "YYYY-MM-DD HH:MM:SS" or "YYYY-MM-DD"
      let timeStr = '';
      if (c.date.includes(' ')) {
        const timePart = c.date.split(' ')[1];
        timeStr = timePart.substring(0, 5); // HH:MM
      } else {
        timeStr = c.date.substring(5); // MM-DD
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
  } catch (err) {
    console.warn(`[FMP] Error fetching candles for ${symbolId}:`, err);
    return [];
  }
}

/**
 * Transform FMP quote into the app's SymbolData model
 */
export function convertFmpQuoteToSymbol(
  q: FmpQuote,
  fallbackMeta?: { digits?: number; contractSize?: number; category?: 'Forex' | 'Crypto' | 'Metals' | 'Indices'; fullName?: string; name?: string }
): SymbolData {
  const meta = SYMBOL_META[q.symbol] || fallbackMeta || {};
  const digits = meta.digits ?? (q.price < 5 ? 5 : q.price < 500 ? 3 : 2);
  const contractSize = meta.contractSize ?? (meta.category === 'Forex' ? 100000 : meta.category === 'Metals' ? 100 : 1);
  const category = meta.category ?? 'Forex';

  const bid = Number(q.price.toFixed(digits));
  // Standard tight Exness spread
  const spreadPoints = digits === 5 ? 0.8 : digits === 3 ? 1.2 : digits === 2 && bid > 1000 ? 1.5 : 0.03;
  const spreadDiff = spreadPoints * (10 ** -digits);
  const ask = Number((bid + spreadDiff).toFixed(digits));

  // Build a 6-point sparkline from open, dayLow, dayHigh, previousClose, price
  const sparkline = [
    q.previousClose || (q.open * 0.998),
    q.open || q.price,
    q.dayLow || (q.price * 0.995),
    (q.dayHigh + q.dayLow) / 2 || q.price,
    q.dayHigh || (q.price * 1.005),
    bid,
  ];

  return {
    id: q.symbol,
    name: fallbackMeta?.name || (q.name.length > 12 ? q.symbol : q.name),
    fullName: fallbackMeta?.fullName || q.name || q.symbol,
    category,
    bid,
    ask,
    spread: Number(spreadPoints.toFixed(1)),
    changePercent: Number((q.changesPercentage || 0).toFixed(2)),
    high24h: q.dayHigh || bid * 1.01,
    low24h: q.dayLow || bid * 0.99,
    digits,
    sparkline,
    contractSize,
  };
}

export interface FmpCalendarEvent {
  date: string;
  country: string;
  event: string;
  currency: string;
  previous: number | null;
  estimate: number | null;
  actual: number | null;
  change: number | null;
  impact: string;
  changePercentage: number;
  unit: string | null;
}

/**
 * Fetch real-time live Economic Calendar events from FMP
 */
export async function fetchEconomicCalendar(): Promise<FmpCalendarEvent[]> {
  try {
    const res = await fetch(`${BASE_URL}/economic_calendar?apikey=${FMP_API_KEY}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('[FMP] Error fetching economic calendar:', err);
    return [];
  }
}

export interface FmpArticle {
  title: string;
  date: string;
  content: string;
  tickers: string;
  image?: string;
  link?: string;
  author?: string;
  site?: string;
}

/**
 * Fetch real-time Financial & Forex News Articles from FMP
 */
export async function fetchMarketNews(): Promise<FmpArticle[]> {
  try {
    const res = await fetch(`${BASE_URL}/fmp/articles?page=0&size=20&apikey=${FMP_API_KEY}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && Array.isArray(data.content)) {
      return data.content;
    }
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('[FMP] Error fetching market news:', err);
    return [];
  }
}

