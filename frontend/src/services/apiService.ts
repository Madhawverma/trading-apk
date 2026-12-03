// API Client Configuration and Unified Backend Services for Exness App

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';
const WS_BASE_URL = process.env.EXPO_PUBLIC_WS_URL || 'ws://localhost:5000/ws';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  [key: string]: any;
}

/**
 * Generic API Fetcher with JSON handling and timeout
 */
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T | null> {
  const url = `${API_BASE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      console.warn(`[Backend API] Error ${res.status} on ${endpoint}:`, errorBody.message || res.statusText);
      return null;
    }

    return await res.json();
  } catch (err: any) {
    clearTimeout(timeoutId);
    // Offline or network error - graceful null return for local fallback
    return null;
  }
}

// ==========================================
// 1. HEALTH SERVICE
// ==========================================
export const healthService = {
  check: () => request<{ status: string; uptime: number }>('/health'),
};

// ==========================================
// 2. ACCOUNT SERVICE
// ==========================================
export const accountService = {
  getAccounts: () => request<{ success: boolean; activeAccountId: string; accounts: any[] }>('/accounts'),
  getActiveAccount: () => request<{ success: boolean; account: any }>('/accounts/active'),
  switchAccount: (payload?: { accountNumber?: string; type?: 'Demo' | 'Real' }) =>
    request<{ success: boolean; activeAccountId: string; account: any }>('/accounts/switch', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),
  resetBalance: (accountNumber: string, balance?: number) =>
    request<{ success: boolean; account: any }>('/accounts/reset', {
      method: 'POST',
      body: JSON.stringify({ accountNumber, balance }),
    }),
};

// ==========================================
// 3. TRADING & ORDER SERVICE
// ==========================================
export const tradingService = {
  getPositions: (accountId?: string) =>
    request<{ success: boolean; positions: any[] }>(`/trading/positions${accountId ? `?accountId=${accountId}` : ''}`),
  
  openOrder: (order: {
    symbolId: string;
    type: 'BUY' | 'SELL';
    lots: number;
    sl?: number;
    tp?: number;
    accountId?: string;
  }) =>
    request<{ success: boolean; message: string; position: any; account: any }>('/trading/order', {
      method: 'POST',
      body: JSON.stringify(order),
    }),

  closeOrder: (positionId: string) =>
    request<{ success: boolean; message: string; closedOrder: any; account: any }>(
      `/trading/positions/${positionId}/close`,
      { method: 'POST' }
    ),

  updateOrderSlTp: (positionId: string, sl?: number, tp?: number) =>
    request<{ success: boolean; position: any }>(`/trading/positions/${positionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ sl, tp }),
    }),

  getHistory: (accountId?: string) =>
    request<{ success: boolean; history: any[] }>(`/trading/history${accountId ? `?accountId=${accountId}` : ''}`),

  getPerformance: (accountId?: string) =>
    request<{ success: boolean; performance: any }>(`/trading/performance${accountId ? `?accountId=${accountId}` : ''}`),
};

// ==========================================
// 4. MARKET DATA SERVICE
// ==========================================
export const marketService = {
  getSymbols: (category?: string, search?: string) => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.append('category', category);
    if (search) params.append('search', search);
    return request<{ success: boolean; symbols: any[] }>(`/market/symbols?${params.toString()}`);
  },

  getCandles: (symbol: string, timeframe: string = '5m') =>
    request<{ success: boolean; candles: any[] }>(`/market/candles/${symbol}?timeframe=${timeframe}`),

  getTopMovers: () =>
    request<{ success: boolean; gainers: any[]; losers: any[]; mostVolatile: any[] }>('/market/top-movers'),

  refreshLiveQuotes: () =>
    request<{ success: boolean; symbols: any[] }>('/market/refresh', { method: 'POST' }),
};

// ==========================================
// 5. WALLET & PAYMENT SERVICE
// ==========================================
export const walletService = {
  getMethods: () => request<{ success: boolean; methods: any[] }>('/wallet/methods'),
  
  getBalance: (accountId?: string) =>
    request<{ success: boolean; balance: number; equity: number; freeMargin: number }>(
      `/wallet/balance${accountId ? `?accountId=${accountId}` : ''}`
    ),

  deposit: (amount: number, method?: string, accountId?: string) =>
    request<{ success: boolean; message: string; transaction: any; account: any }>('/wallet/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount, method, accountId }),
    }),

  withdraw: (amount: number, method?: string, destination?: string, accountId?: string) =>
    request<{ success: boolean; message: string; transaction: any; account: any }>('/wallet/withdraw', {
      method: 'POST',
      body: JSON.stringify({ amount, method, destination, accountId }),
    }),

  getTransactions: (accountId?: string) =>
    request<{ success: boolean; transactions: any[] }>(
      `/wallet/transactions${accountId ? `?accountId=${accountId}` : ''}`
    ),
};

// ==========================================
// 6. INSIGHTS & NEWS SERVICE
// ==========================================
export const insightsService = {
  getCalendar: () => request<{ success: boolean; events: any[] }>('/insights/calendar'),
  getNews: () => request<{ success: boolean; news: any[] }>('/insights/news'),
  getSignals: () => request<{ success: boolean; signals: any[] }>('/insights/signals'),
  getOverview: () => request<{ success: boolean; calendar: any[]; news: any[]; signals: any[] }>('/insights/overview'),
};

// ==========================================
// 7. AUTH & PROFILE SERVICE
// ==========================================
export const authService = {
  getProfile: () => request<{ success: boolean; user: any }>('/auth/profile'),
  updateProfile: (profile: { fullName?: string; phone?: string; country?: string }) =>
    request<{ success: boolean; user: any }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),
  getVerification: () => request<{ success: boolean; verification: any }>('/auth/verification'),
};

// ==========================================
// 8. WEBSOCKET REAL-TIME CONNECTION
// ==========================================
export class ExnessWebSocketClient {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectInterval: number = 4000;
  private shouldReconnect: boolean = true;
  private onMessageCallback?: (data: any) => void;
  private onStatusCallback?: (connected: boolean) => void;

  constructor(url: string = WS_BASE_URL) {
    this.url = url;
  }

  public connect(
    onMessage: (data: any) => void,
    onStatusChange?: (connected: boolean) => void
  ) {
    this.onMessageCallback = onMessage;
    this.onStatusCallback = onStatusChange;
    this.shouldReconnect = true;

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.onStatusCallback?.(true);
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          this.onMessageCallback?.(parsed);
        } catch (e) {
          // ignore parsing error
        }
      };

      this.ws.onclose = () => {
        this.onStatusCallback?.(false);
        if (this.shouldReconnect) {
          setTimeout(() => this.connect(onMessage, onStatusChange), this.reconnectInterval);
        }
      };

      this.ws.onerror = () => {
        this.onStatusCallback?.(false);
      };
    } catch (e) {
      this.onStatusCallback?.(false);
    }
  }

  public disconnect() {
    this.shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

