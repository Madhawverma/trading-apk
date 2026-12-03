import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { SymbolData, Position, ClosedOrder, TradingAccount, OrderType } from '../types/trading';
import { accountService, tradingService, marketService, walletService, ExnessWebSocketClient } from '../services/apiService';
import {
  fetchForexQuotes,
  fetchCryptoQuotes,
  fetchCommodityQuotes,
  convertFmpQuoteToSymbol,
} from '../services/fmpService';

const INITIAL_SYMBOLS: SymbolData[] = [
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
    sparkline: [1.088, 1.087, 1.085, 1.086, 1.0845],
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
    sparkline: [1.297, 1.298, 1.300, 1.2975, 1.2984],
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
    sparkline: [151.9, 152.1, 152.0, 152.5, 152.42],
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
    sparkline: [0.656, 0.655, 0.6538, 0.6542],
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
    sparkline: [1.383, 1.384, 1.385, 1.3854],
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
    sparkline: [0.865, 0.866, 0.8662, 0.8665],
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
    sparkline: [0.601, 0.599, 0.598, 0.5982],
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
    sparkline: [0.837, 0.836, 0.8355, 0.8352],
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
    sparkline: [164.8, 165.0, 165.1, 165.25],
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
    sparkline: [197.2, 197.5, 197.6, 197.85],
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
    sparkline: [66000, 66400, 67100, 66900, 67840.5],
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
    sparkline: [2480, 2510, 2530, 2540.2],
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
    sparkline: [166, 169, 172, 174.5],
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
    sparkline: [20250, 20300, 20280, 20360, 20385],
    contractSize: 1,
  },
];

interface TradingContextType {
  isBackendConnected: boolean;
  account: TradingAccount;
  symbols: SymbolData[];
  selectedSymbol: SymbolData;
  setSelectedSymbol: (symbol: SymbolData) => void;
  positions: Position[];
  closedOrders: ClosedOrder[];
  openPosition: (symbol: SymbolData, type: OrderType, lots: number, sl?: number, tp?: number) => void;
  closePosition: (id: string) => void;
  toggleAccountType: () => void;
  depositFunds: (amount: number) => void;
  recentPriceUpdate: { [symbolId: string]: 'up' | 'down' | null };
  isFmpLive: boolean;
  refreshMarketData: () => Promise<void>;
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export const TradingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<TradingAccount>({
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
  });

  const [symbols, setSymbols] = useState<SymbolData[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<SymbolData>(INITIAL_SYMBOLS[0]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [isFmpLive, setIsFmpLive] = useState<boolean>(false);

  const [closedOrders, setClosedOrders] = useState<ClosedOrder[]>([]);

  const [recentPriceUpdate, setRecentPriceUpdate] = useState<{ [symbolId: string]: 'up' | 'down' | null }>({});
  const isFetchingRef = useRef<boolean>(false);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);

  // Sync initial state from backend & subscribe to live WebSocket
  useEffect(() => {
    let wsClient: ExnessWebSocketClient | null = null;

    accountService.getActiveAccount().then(res => {
      if (res && res.success && res.account) {
        setAccount(res.account);
        setIsBackendConnected(true);
      }
    }).catch(() => {});

    tradingService.getPositions().then(res => {
      if (res && res.success && Array.isArray(res.positions)) {
        setPositions(res.positions);
      }
    }).catch(() => {});

    tradingService.getHistory().then(res => {
      if (res && res.success && Array.isArray(res.history)) {
        setClosedOrders(res.history);
      }
    }).catch(() => {});

    try {
      wsClient = new ExnessWebSocketClient();
      wsClient.connect(
        (data) => {
          if (data && data.type === 'INIT_SNAPSHOT') {
            setIsBackendConnected(true);
            if (Array.isArray(data.symbols) && data.symbols.length > 0) setSymbols(data.symbols);
            if (data.account) setAccount(data.account);
            if (Array.isArray(data.positions)) setPositions(data.positions);
          } else if (data && data.type === 'TICK_UPDATE' && data.payload) {
            const { symbols: updatedList, account: updatedAcc, positions: updatedPos } = data.payload;
            if (Array.isArray(updatedList) && updatedList.length > 0) {
              const updateMap = new Map<string, any>();
              for (const item of updatedList) {
                updateMap.set(item.id, item);
              }
              setSymbols(prevSymbols =>
                prevSymbols.map(sym => {
                  const patch = updateMap.get(sym.id);
                  if (!patch) return sym;
                  const isUp = patch.bid >= sym.bid;
                  setRecentPriceUpdate(prev => ({
                    ...prev,
                    [sym.id]: isUp ? 'up' : 'down',
                  }));
                  return { ...sym, ...patch };
                })
              );
            }
            if (updatedAcc) setAccount(updatedAcc);
            if (Array.isArray(updatedPos)) setPositions(updatedPos);
          }
        },
        (connected) => {
          setIsBackendConnected(connected);
        }
      );
    } catch (e) {
      console.warn('[WS] init error:', e);
    }

    return () => {
      wsClient?.disconnect();
    };
  }, []);

  // ========================================================
  // REAL-TIME FMP LIVE DATA POLLER
  // ========================================================
  const refreshMarketData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      const [forexQuotes, cryptoQuotes, commodityQuotes] = await Promise.all([
        fetchForexQuotes(),
        fetchCryptoQuotes(),
        fetchCommodityQuotes(),
      ]);

      const quoteMap = new Map<string, any>();
      for (const q of forexQuotes) {
        quoteMap.set(q.symbol.toUpperCase().replace('/', ''), q);
      }
      for (const q of cryptoQuotes) {
        quoteMap.set(q.symbol.toUpperCase().replace('/', ''), q);
      }
      for (const q of commodityQuotes) {
        quoteMap.set(q.symbol.toUpperCase().replace('/', ''), q);
      }

      if (quoteMap.size > 0) {
        setIsFmpLive(true);
        setSymbols(prevSymbols => {
          const baseSymbols = prevSymbols.length > 0 ? prevSymbols : INITIAL_SYMBOLS;
          const seenIds = new Set<string>();
          const updated = baseSymbols.map(sym => {
            const cleanId = sym.id.toUpperCase().replace('/', '');
            seenIds.add(cleanId);
            let liveQuote = quoteMap.get(cleanId);
            if (!liveQuote && cleanId === 'USOIL') {
              liveQuote = quoteMap.get('CLUSD');
            }
            if (!liveQuote && cleanId === 'XAUUSD') {
              liveQuote = quoteMap.get('GCUSD') || quoteMap.get('XAUUSD');
            }

            if (!liveQuote || !liveQuote.price) return sym;

            const digits = sym.digits;
            const newBid = Number(Number(liveQuote.price).toFixed(digits));
            const spreadDiff = sym.spread * (10 ** -digits);
            const newAsk = Number((newBid + spreadDiff).toFixed(digits));
            const isUp = newBid >= sym.bid;

            setRecentPriceUpdate(prev => ({
              ...prev,
              [sym.id]: isUp ? 'up' : 'down',
            }));

            const updatedSparkline = [...sym.sparkline.slice(1), newBid];

            return {
              ...sym,
              bid: newBid,
              ask: newAsk,
              changePercent: typeof liveQuote.changesPercentage === 'number'
                ? Number(liveQuote.changesPercentage.toFixed(2))
                : sym.changePercent,
              high24h: liveQuote.dayHigh ? Number(liveQuote.dayHigh.toFixed(digits)) : Math.max(sym.high24h, newAsk),
              low24h: liveQuote.dayLow ? Number(liveQuote.dayLow.toFixed(digits)) : Math.min(sym.low24h, newBid),
              sparkline: updatedSparkline,
            };
          });

          // Append additional live FMP instruments not in INITIAL_SYMBOLS
          const appendCategory = (quotes: any[], category: SymbolData['category'], defaultDigits: number) => {
            for (const q of quotes) {
              if (!q || !q.symbol || !q.price) continue;
              const cleanId = String(q.symbol).toUpperCase().replace('/', '');
              if (seenIds.has(cleanId)) continue;
              seenIds.add(cleanId);
              const price = Number(q.price);
              const digits = price < 10 ? 5 : defaultDigits;
              const bid = Number(price.toFixed(digits));
              updated.push({
                id: cleanId,
                name: q.symbol,
                fullName: q.name || q.symbol,
                category,
                bid,
                ask: Number((bid * 1.0002).toFixed(digits)),
                spread: 2,
                changePercent: typeof q.changesPercentage === 'number' ? Number(q.changesPercentage.toFixed(2)) : 0,
                high24h: q.dayHigh ? Number(Number(q.dayHigh).toFixed(digits)) : bid,
                low24h: q.dayLow ? Number(Number(q.dayLow).toFixed(digits)) : bid,
                digits,
                sparkline: [bid, bid, bid, bid, bid],
                contractSize: category === 'Crypto' ? 1 : 100000,
              });
            }
          };

          appendCategory(forexQuotes.slice(0, 100), 'Forex', 4);
          appendCategory(cryptoQuotes.slice(0, 100), 'Crypto', 2);
          appendCategory(commodityQuotes.slice(0, 100), 'Metals', 2);

          return updated;
        });
      }
    } catch (err) {
      console.warn('[FMP] Market data poll error:', err);
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  // Poll FMP Real-Time Quotes every 6 seconds
  useEffect(() => {
    refreshMarketData();
    const fmpInterval = setInterval(() => {
      refreshMarketData();
    }, 6000);

    return () => clearInterval(fmpInterval);
  }, [refreshMarketData]);

  // Sub-second micro-tick smoothing between FMP polls (like real MT5 feed)
  useEffect(() => {
    const microTickInterval = setInterval(() => {
      setSymbols(prevSymbols =>
        prevSymbols.map(sym => {
          const varianceMultiplier = (Math.random() - 0.495) * 0.0003;
          const delta = sym.bid * varianceMultiplier;
          const newBid = Number((sym.bid + delta).toFixed(sym.digits));
          const spreadDiff = sym.spread * (10 ** -sym.digits);
          const newAsk = Number((newBid + spreadDiff).toFixed(sym.digits));
          
          const isUp = newBid >= sym.bid;
          setRecentPriceUpdate(prev => ({
            ...prev,
            [sym.id]: isUp ? 'up' : 'down'
          }));

          return {
            ...sym,
            bid: newBid,
            ask: newAsk,
            high24h: Math.max(sym.high24h, newAsk),
            low24h: Math.min(sym.low24h, newBid),
          };
        })
      );
    }, 1800);

    return () => clearInterval(microTickInterval);
  }, []);

  // Update selectedSymbol when symbols list changes
  useEffect(() => {
    const fresh = symbols.find(s => s.id === selectedSymbol.id);
    if (fresh) {
      setSelectedSymbol(fresh);
    }
  }, [symbols]);

  // Recalculate floating PnL and Account Equity/Margin
  useEffect(() => {
    let totalPnl = 0;
    let totalMarginUsed = 0;

    const updatedPositions = positions.map(pos => {
      const liveSym = symbols.find(s => s.id === pos.symbolId);
      if (!liveSym) return pos;

      const currentPrice = pos.type === 'BUY' ? liveSym.bid : liveSym.ask;
      const priceDiff = pos.type === 'BUY' 
        ? currentPrice - pos.openPrice 
        : pos.openPrice - currentPrice;

      const pnl = Number((priceDiff * pos.lots * liveSym.contractSize).toFixed(2));
      totalPnl += pnl;

      // Margin estimate (1:2000 leverage)
      const margin = (pos.openPrice * pos.lots * liveSym.contractSize) / 2000;
      totalMarginUsed += margin;

      return {
        ...pos,
        currentPrice,
        pnl,
      };
    });

    const newEquity = Number((account.balance + totalPnl).toFixed(2));
    const newMargin = Number(totalMarginUsed.toFixed(2));
    const freeMargin = Number((newEquity - newMargin).toFixed(2));
    const marginLevel = newMargin > 0 ? Number(((newEquity / newMargin) * 100).toFixed(1)) : 0;

    setAccount(prev => ({
      ...prev,
      equity: newEquity,
      margin: newMargin,
      freeMargin: freeMargin,
      marginLevel: marginLevel,
    }));
  }, [symbols]);

  const openPosition = (symbol: SymbolData, type: OrderType, lots: number, sl?: number, tp?: number) => {
    const execPrice = type === 'BUY' ? symbol.ask : symbol.bid;
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];

    const newPos: Position = {
      id: `pos-${Date.now().toString().slice(-5)}`,
      symbolId: symbol.id,
      symbolName: symbol.name,
      type,
      lots,
      openPrice: execPrice,
      currentPrice: execPrice,
      sl,
      tp,
      pnl: 0,
      openTime: timeStr,
    };

    setPositions(prev => [newPos, ...prev]);

    tradingService.openOrder({
      symbolId: symbol.id,
      type,
      lots,
      sl,
      tp,
      accountId: account.accountNumber,
    }).then(res => {
      if (res && res.success) {
        if (res.account) setAccount(res.account);
        if (res.position) {
          setPositions(prev => prev.map(p => p.id === newPos.id ? res.position : p));
        }
      }
    }).catch(err => {
      console.warn('[Backend] openOrder error:', err);
    });
  };

  const closePosition = (id: string) => {
    const pos = positions.find(p => p.id === id);
    if (!pos) return;

    const now = new Date();
    const closed: ClosedOrder = {
      ...pos,
      closePrice: pos.currentPrice,
      closeTime: now.toTimeString().split(' ')[0],
    };

    // Realize P&L to balance
    setAccount(prev => ({
      ...prev,
      balance: Number((prev.balance + pos.pnl).toFixed(2)),
    }));

    setClosedOrders(prev => [closed, ...prev]);
    setPositions(prev => prev.filter(p => p.id !== id));

    tradingService.closeOrder(id).then(res => {
      if (res && res.success && res.account) {
        setAccount(res.account);
      }
    }).catch(err => {
      console.warn('[Backend] closeOrder error:', err);
    });
  };

  const toggleAccountType = () => {
    const nextType = account.type === 'Demo' ? 'Real' : 'Demo';
    setAccount(prev => ({
      ...prev,
      type: nextType,
      balance: nextType === 'Demo' ? 10000.00 : 520.40,
    }));

    accountService.switchAccount({ type: nextType }).then(res => {
      if (res && res.success && res.account) {
        setAccount(res.account);
      }
    }).catch(err => {
      console.warn('[Backend] switchAccount error:', err);
    });
  };

  const depositFunds = (amount: number) => {
    setAccount(prev => ({
      ...prev,
      balance: Number((prev.balance + amount).toFixed(2)),
      equity: Number((prev.equity + amount).toFixed(2)),
    }));

    walletService.deposit(amount, 'Instant UPI / NetBanking', account.accountNumber).then(res => {
      if (res && res.success && res.account) {
        setAccount(res.account);
      }
    }).catch(err => {
      console.warn('[Backend] deposit error:', err);
    });
  };

  return (
    <TradingContext.Provider
      value={{
        account,
        symbols,
        selectedSymbol,
        setSelectedSymbol,
        positions,
        closedOrders,
        openPosition,
        closePosition,
        toggleAccountType,
        depositFunds,
        recentPriceUpdate,
        isFmpLive,
        refreshMarketData,
        isBackendConnected,
      }}
    >
      {children}
    </TradingContext.Provider>
  );
};

export const useTrading = () => {
  const context = useContext(TradingContext);
  if (!context) throw new Error('useTrading must be used within a TradingProvider');
  return context;
};
