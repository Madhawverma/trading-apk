const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../../data/db.json');

const INITIAL_SYMBOLS = [
  {
    id: 'EURUSD',
    name: 'EUR/USD',
    fullName: 'Euro vs US Dollar',
    category: 'Forex',
    bid: 1.08452,
    ask: 1.08460,
    spread: 0.8,
    changePercent: -0.32,
    high24h: 1.08910,
    low24h: 1.08310,
    digits: 5,
    sparkline: [1.088, 1.087, 1.085, 1.086, 1.08452],
    contractSize: 100000,
  },
  {
    id: 'GBPUSD',
    name: 'GBP/USD',
    fullName: 'Great Britain Pound vs USD',
    category: 'Forex',
    bid: 1.29840,
    ask: 1.29851,
    spread: 1.1,
    changePercent: 0.15,
    high24h: 1.30210,
    low24h: 1.29650,
    digits: 5,
    sparkline: [1.297, 1.298, 1.300, 1.2975, 1.29840],
    contractSize: 100000,
  },
  {
    id: 'USDJPY',
    name: 'USD/JPY',
    fullName: 'US Dollar vs Japanese Yen',
    category: 'Forex',
    bid: 152.420,
    ask: 152.432,
    spread: 1.2,
    changePercent: 0.42,
    high24h: 153.100,
    low24h: 151.800,
    digits: 3,
    sparkline: [151.9, 152.1, 152.0, 152.5, 152.420],
    contractSize: 100000,
  },
  {
    id: 'AUDUSD',
    name: 'AUD/USD',
    fullName: 'Australian Dollar vs USD',
    category: 'Forex',
    bid: 0.65420,
    ask: 0.65430,
    spread: 1.0,
    changePercent: -0.21,
    high24h: 0.65750,
    low24h: 0.65310,
    digits: 5,
    sparkline: [0.656, 0.655, 0.6538, 0.65420],
    contractSize: 100000,
  },
  {
    id: 'USDCAD',
    name: 'USD/CAD',
    fullName: 'US Dollar vs Canadian Dollar',
    category: 'Forex',
    bid: 1.38540,
    ask: 1.38552,
    spread: 1.2,
    changePercent: 0.28,
    high24h: 1.38900,
    low24h: 1.38350,
    digits: 5,
    sparkline: [1.383, 1.384, 1.385, 1.38540],
    contractSize: 100000,
  },
  {
    id: 'USDCHF',
    name: 'USD/CHF',
    fullName: 'US Dollar vs Swiss Franc',
    category: 'Forex',
    bid: 0.86650,
    ask: 0.86662,
    spread: 1.2,
    changePercent: 0.12,
    high24h: 0.86900,
    low24h: 0.86400,
    digits: 5,
    sparkline: [0.865, 0.866, 0.8662, 0.86650],
    contractSize: 100000,
  },
  {
    id: 'NZDUSD',
    name: 'NZD/USD',
    fullName: 'New Zealand Dollar vs USD',
    category: 'Forex',
    bid: 0.59820,
    ask: 0.59832,
    spread: 1.2,
    changePercent: -0.45,
    high24h: 0.60200,
    low24h: 0.59750,
    digits: 5,
    sparkline: [0.601, 0.599, 0.598, 0.59820],
    contractSize: 100000,
  },
  {
    id: 'EURGBP',
    name: 'EUR/GBP',
    fullName: 'Euro vs British Pound',
    category: 'Forex',
    bid: 0.83520,
    ask: 0.83531,
    spread: 1.1,
    changePercent: -0.18,
    high24h: 0.83800,
    low24h: 0.83400,
    digits: 5,
    sparkline: [0.837, 0.836, 0.8355, 0.83520],
    contractSize: 100000,
  },
  {
    id: 'EURJPY',
    name: 'EUR/JPY',
    fullName: 'Euro vs Japanese Yen',
    category: 'Forex',
    bid: 165.250,
    ask: 165.265,
    spread: 1.5,
    changePercent: 0.35,
    high24h: 165.900,
    low24h: 164.700,
    digits: 3,
    sparkline: [164.8, 165.0, 165.1, 165.250],
    contractSize: 100000,
  },
  {
    id: 'GBPJPY',
    name: 'GBP/JPY',
    fullName: 'British Pound vs Japanese Yen',
    category: 'Forex',
    bid: 197.850,
    ask: 197.868,
    spread: 1.8,
    changePercent: 0.52,
    high24h: 198.400,
    low24h: 197.100,
    digits: 3,
    sparkline: [197.2, 197.5, 197.6, 197.850],
    contractSize: 100000,
  },
  {
    id: 'XAUUSD',
    name: 'XAU/USD',
    fullName: 'Gold vs US Dollar',
    category: 'Metals',
    bid: 2735.45,
    ask: 2735.62,
    spread: 1.7,
    changePercent: 1.24,
    high24h: 2748.20,
    low24h: 2718.50,
    digits: 2,
    sparkline: [2720, 2724, 2719, 2730, 2728, 2735.45],
    contractSize: 100,
  },
  {
    id: 'XAGEUR',
    name: 'Silver vs Euro',
    fullName: 'Silver vs Euro',
    category: 'Metals',
    bid: 49.761,
    ask: 49.801,
    spread: 0.03,
    changePercent: -0.84,
    high24h: 50.310,
    low24h: 49.620,
    digits: 3,
    sparkline: [50.15, 50.28, 49.95, 49.82, 49.761],
    contractSize: 5000,
  },
  {
    id: 'BTCUSD',
    name: 'BTC/USD',
    fullName: 'Bitcoin vs US Dollar',
    category: 'Crypto',
    bid: 67840.50,
    ask: 67855.00,
    spread: 14.5,
    changePercent: 3.48,
    high24h: 68400.00,
    low24h: 65920.00,
    digits: 2,
    sparkline: [66000, 66400, 67100, 66900, 67840.50],
    contractSize: 1,
  },
  {
    id: 'ETHUSD',
    name: 'ETH/USD',
    fullName: 'Ethereum vs US Dollar',
    category: 'Crypto',
    bid: 2540.20,
    ask: 2541.10,
    spread: 0.9,
    changePercent: 2.15,
    high24h: 2580.00,
    low24h: 2470.00,
    digits: 2,
    sparkline: [2480, 2510, 2530, 2540.20],
    contractSize: 1,
  },
  {
    id: 'SOLUSD',
    name: 'SOL/USD',
    fullName: 'Solana vs US Dollar',
    category: 'Crypto',
    bid: 174.50,
    ask: 174.65,
    spread: 0.15,
    changePercent: 4.80,
    high24h: 178.00,
    low24h: 165.00,
    digits: 2,
    sparkline: [166, 169, 172, 174.50],
    contractSize: 1,
  },
  {
    id: 'USOIL',
    name: 'USOIL',
    fullName: 'Crude Oil WTI',
    category: 'Metals',
    bid: 71.85,
    ask: 71.89,
    spread: 4.0,
    changePercent: -1.05,
    high24h: 73.10,
    low24h: 71.20,
    digits: 2,
    sparkline: [73.0, 72.5, 72.8, 72.1, 71.85],
    contractSize: 1000,
  },
  {
    id: 'USTEC',
    name: 'USTEC (NAS100)',
    fullName: 'US Tech 100 Index',
    category: 'Indices',
    bid: 20385.20,
    ask: 20387.00,
    spread: 1.8,
    changePercent: 0.88,
    high24h: 20450.00,
    low24h: 20210.00,
    digits: 2,
    sparkline: [20250, 20300, 20280, 20360, 20385.20],
    contractSize: 1,
  },
];

const INITIAL_DB = {
  user: {
    id: 'usr_exness_01',
    email: 'trader@exness.com',
    fullName: 'Exness Premier Trader',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
    country: 'United Kingdom',
    phone: '+44 20 7946 0912',
    isVerified: true,
    verificationLevel: 'Fully Verified · Exness Pro',
    partnerCode: 'EX-928410',
    joinedDate: '2024-01-15',
    tier: 'Pro',
    currency: 'USD',
  },
  activeAccountId: '92841042',
  accounts: [
    {
      accountNumber: '92841042',
      server: 'Exness-Standard',
      type: 'Demo',
      currency: 'USD',
      balance: 10000.00,
      equity: 10000.00,
      margin: 0,
      freeMargin: 10000.00,
      marginLevel: 0,
      leverage: '1:2000',
      isHedging: true,
      executionType: 'Market Execution',
    },
    {
      accountNumber: '73491823',
      server: 'Exness-Real15',
      type: 'Real',
      currency: 'USD',
      balance: 2450.00,
      equity: 2450.00,
      margin: 0,
      freeMargin: 2450.00,
      marginLevel: 0,
      leverage: '1:2000',
      isHedging: true,
      executionType: 'Market Execution',
    },
  ],
  symbols: INITIAL_SYMBOLS,
  positions: [
    {
      id: 'pos-101',
      accountId: '92841042',
      symbolId: 'EURUSD',
      symbolName: 'EUR/USD',
      type: 'BUY',
      lots: 0.20,
      openPrice: 1.08410,
      currentPrice: 1.08452,
      sl: 1.08000,
      tp: 1.09200,
      pnl: 8.40,
      openTime: new Date(Date.now() - 3600000 * 2).toLocaleTimeString('en-US', { hour12: false }),
    },
    {
      id: 'pos-102',
      accountId: '92841042',
      symbolId: 'XAUUSD',
      symbolName: 'XAU/USD',
      type: 'BUY',
      lots: 0.10,
      openPrice: 2730.00,
      currentPrice: 2735.45,
      sl: 2715.00,
      tp: 2750.00,
      pnl: 54.50,
      openTime: new Date(Date.now() - 3600000 * 5).toLocaleTimeString('en-US', { hour12: false }),
    },
  ],
  closedOrders: [
    {
      id: 'pos-099',
      accountId: '92841042',
      symbolId: 'EURUSD',
      symbolName: 'EUR/USD',
      type: 'BUY',
      lots: 0.50,
      openPrice: 1.08210,
      currentPrice: 1.08410,
      closePrice: 1.08410,
      sl: 1.07800,
      tp: 1.08500,
      pnl: 100.00,
      openTime: '09:12:00',
      closeTime: '10:45:12',
    },
    {
      id: 'pos-098',
      accountId: '92841042',
      symbolId: 'BTCUSD',
      symbolName: 'BTC/USD',
      type: 'BUY',
      lots: 0.05,
      openPrice: 66200.00,
      currentPrice: 67150.00,
      closePrice: 67150.00,
      sl: 65000.00,
      tp: 68000.00,
      pnl: 47.50,
      openTime: '06:30:15',
      closeTime: '08:15:20',
    },
    {
      id: 'pos-097',
      accountId: '92841042',
      symbolId: 'GBPUSD',
      symbolName: 'GBP/USD',
      type: 'SELL',
      lots: 0.30,
      openPrice: 1.30150,
      currentPrice: 1.29820,
      closePrice: 1.29820,
      sl: 1.30500,
      tp: 1.29500,
      pnl: 99.00,
      openTime: '04:10:00',
      closeTime: '05:55:40',
    },
  ],
  transactions: [
    {
      id: 'tx_init_01',
      accountId: '92841042',
      type: 'DEPOSIT',
      amount: 10000.00,
      currency: 'USD',
      method: 'Instant UPI / NetBanking',
      status: 'COMPLETED',
      timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'tx_init_02',
      accountId: '73491823',
      type: 'DEPOSIT',
      amount: 2450.00,
      currency: 'USD',
      method: 'Tether (USDT TRC20)',
      status: 'COMPLETED',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  calendarEvents: [
    {
      id: 'ec_1',
      title: 'US Core PCE Price Index (MoM)',
      country: 'USD',
      flag: '🇺🇸',
      impact: 'HIGH',
      actual: '0.3%',
      forecast: '0.3%',
      previous: '0.2%',
      date: 'Today, 18:00',
    },
    {
      id: 'ec_2',
      title: 'Nonfarm Payrolls (NFP)',
      country: 'USD',
      flag: '🇺🇸',
      impact: 'HIGH',
      actual: '254K',
      forecast: '147K',
      previous: '159K',
      date: 'Friday, 18:00',
    },
    {
      id: 'ec_3',
      title: 'Eurozone Consumer Price Index (CPI)',
      country: 'EUR',
      flag: '🇪🇺',
      impact: 'MEDIUM',
      actual: '1.7%',
      forecast: '1.8%',
      previous: '2.2%',
      date: 'Tomorrow, 14:30',
    },
    {
      id: 'ec_4',
      title: 'BOJ Monetary Policy Statement',
      country: 'JPY',
      flag: '🇯🇵',
      impact: 'HIGH',
      actual: '0.25%',
      forecast: '0.25%',
      previous: '0.25%',
      date: 'Thursday, 08:30',
    },
  ],
  news: [
    {
      id: 'nw_1',
      headline: 'Fed Signals Patience on Rate Cuts as US Inflation Remains Sticky',
      instrument: 'EUR/USD',
      change: '-0.32%',
      isUp: false,
      time: '24m ago',
      source: 'Exness Market Intelligence',
      paragraphs: [
        'Federal Reserve policymakers maintained their data-dependent posture regarding further monetary policy easing, noting sustained momentum in labor markets and resilience in core services inflation.',
        'Market participants have recalibrated expectations for upcoming Federal Open Market Committee meetings, supporting the US Dollar Index across major currency pairs.',
      ],
      takeaways: [
        'Treasury yields tick higher, exerting downward pressure on EUR/USD and Gold.',
        'Traders focus on upcoming PCE and Non-Farm Payroll prints for definitive rate path trajectory.',
      ],
    },
    {
      id: 'nw_2',
      headline: 'Gold Surges Near Record Peaks Amid Heightened Safe-Haven Demand',
      instrument: 'XAU/USD',
      change: '+1.24%',
      isUp: true,
      time: '1h ago',
      source: 'Global FX Wire',
      paragraphs: [
        'Spot Gold (XAU/USD) pressed past $2,735 per ounce as geopolitical developments and central bank reserve diversification reinforced persistent structural demand.',
        'Technical resistance levels near $2,750 are closely monitored by institutional desks as open interest expands.',
      ],
      takeaways: [
        'Gold maintains bullish momentum above the $2,718 support zone.',
        'Target price objective sits at $2,760 in near-term trading horizon.',
      ],
    },
  ],
  tradingSignals: [
    {
      id: 'sig_1',
      instrument: 'EUR/USD',
      title: 'EUR/USD Bearish Continuation',
      timeframe: '1H',
      direction: 'Intraday Bearish',
      time: '15 mins ago',
      pivot: 1.0870,
      tp1: 1.0825,
      tp2: 1.0790,
      confidence: 85,
    },
    {
      id: 'sig_2',
      instrument: 'XAU/USD',
      title: 'Gold Breakout Pattern Active',
      timeframe: '4H',
      direction: 'Intraday Bullish',
      time: '32 mins ago',
      pivot: 2720.00,
      tp1: 2748.00,
      tp2: 2765.00,
      confidence: 92,
    },
    {
      id: 'sig_3',
      instrument: 'BTC/USD',
      title: 'Bitcoin Ascending Triangle',
      timeframe: '1D',
      direction: 'Intraday Bullish',
      time: '1 hour ago',
      pivot: 66500.00,
      tp1: 68900.00,
      tp2: 71000.00,
      confidence: 88,
    },
  ],
};

let db = null;

function ensureDataDir() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadDb() {
  if (db) return db;
  ensureDataDir();
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      db = JSON.parse(content);
      // Ensure any newly added fields exist
      if (!db.symbols || db.symbols.length === 0) db.symbols = INITIAL_SYMBOLS;
      if (!db.accounts) db.accounts = INITIAL_DB.accounts;
      if (!db.positions) db.positions = INITIAL_DB.positions;
      if (!db.closedOrders) db.closedOrders = INITIAL_DB.closedOrders;
      if (!db.transactions) db.transactions = INITIAL_DB.transactions;
      if (!db.calendarEvents) db.calendarEvents = INITIAL_DB.calendarEvents;
      if (!db.news) db.news = INITIAL_DB.news;
      if (!db.tradingSignals) db.tradingSignals = INITIAL_DB.tradingSignals;
    } else {
      db = JSON.parse(JSON.stringify(INITIAL_DB));
      saveDb();
    }
  } catch (err) {
    console.error('Error loading db.json, fallback to initial:', err);
    db = JSON.parse(JSON.stringify(INITIAL_DB));
  }
  recalculateAllAccounts();
  return db;
}

function saveDb() {
  try {
    ensureDataDir();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving db.json:', err);
  }
}

// Recalculates floating PnL, margin, equity, free margin for an account
function recalculateAccount(accountId) {
  const database = loadDb();
  const acc = database.accounts.find(a => a.accountNumber === accountId);
  if (!acc) return null;

  const openPositions = database.positions.filter(p => p.accountId === accountId);
  let totalFloatingPnl = 0;
  let totalUsedMargin = 0;

  for (const pos of openPositions) {
    const sym = database.symbols.find(s => s.id === pos.symbolId);
    if (!sym) continue;

    // Current exit price: Sell closes at Bid, Buy closes at Ask
    const exitPrice = pos.type === 'BUY' ? sym.bid : sym.ask;
    pos.currentPrice = exitPrice;

    // PnL formula = (Exit Price - Open Price) * Lots * ContractSize for BUY
    // PnL formula = (Open Price - Exit Price) * Lots * ContractSize for SELL
    const contractSize = sym.contractSize || (sym.category === 'Forex' ? 100000 : sym.category === 'Metals' ? 100 : 1);
    let pnl = 0;
    if (pos.type === 'BUY') {
      pnl = (exitPrice - pos.openPrice) * pos.lots * contractSize;
    } else {
      pnl = (pos.openPrice - exitPrice) * pos.lots * contractSize;
    }
    pos.pnl = Number(pnl.toFixed(2));
    totalFloatingPnl += pos.pnl;

    // Margin = (Lots * ContractSize * OpenPrice) / Leverage
    const leverageNum = parseInt(acc.leverage.replace('1:', ''), 10) || 2000;
    const margin = (pos.lots * contractSize * pos.openPrice) / leverageNum;
    totalUsedMargin += margin;
  }

  acc.margin = Number(totalUsedMargin.toFixed(2));
  acc.equity = Number((acc.balance + totalFloatingPnl).toFixed(2));
  acc.freeMargin = Number((acc.equity - acc.margin).toFixed(2));
  acc.marginLevel = acc.margin > 0 ? Number(((acc.equity / acc.margin) * 100).toFixed(2)) : 0;

  return acc;
}

function recalculateAllAccounts() {
  const database = loadDb();
  for (const acc of database.accounts) {
    recalculateAccount(acc.accountNumber);
  }
}

module.exports = {
  loadDb,
  saveDb,
  recalculateAccount,
  recalculateAllAccounts,
  INITIAL_SYMBOLS,
};
