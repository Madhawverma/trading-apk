import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Modal,
  Alert,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Path,
  Rect,
  Line,
  G,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { SymbolData, OrderType } from '../types/trading';
import { useTrading } from '../context/TradingContext';

interface TradingChartProps {
  symbol: SymbolData;
  onOpenOrderModal: (type: OrderType) => void;
  onBack?: () => void;
}

// EXACT TIMEFRAMES FROM USER SCREENSHOT
interface TimeframeItem {
  id: string; // e.g. '1m', '1h'
  label: string; // e.g. '1 minute', '1 hour'
}

const ALL_TIMEFRAMES: TimeframeItem[] = [
  { id: '1m', label: '1 minute' },
  { id: '3m', label: '3 minutes' },
  { id: '5m', label: '5 minutes' },
  { id: '10m', label: '10 minutes' },
  { id: '15m', label: '15 minutes' },
  { id: '30m', label: '30 minutes' },
  { id: '1h', label: '1 hour' },
  { id: '2h', label: '2 hours' },
  { id: '4h', label: '4 hours' },
  { id: '1D', label: '1 day' },
  { id: '1W', label: '1 week' },
  { id: '1M', label: '1 month' },
];

// EXACT CHART TYPES FROM SCREENSHOT IN 5 GROUPS
interface ChartTypeItem {
  id: string;
  name: string;
  group: number;
}

const ALL_CHART_TYPES: ChartTypeItem[] = [
  // Group 1: Bar types
  { id: 'bars', name: 'Bars', group: 1 },
  { id: 'candles', name: 'Candles', group: 1 },
  { id: 'hollow_candles', name: 'Hollow candles', group: 1 },
  { id: 'volume_candles', name: 'Volume candles', group: 1 },
  { id: 'hlc_bars', name: 'HLC bars', group: 1 },
  // Group 2: Line types
  { id: 'line', name: 'Line', group: 2 },
  { id: 'line_markers', name: 'Line with markers', group: 2 },
  { id: 'step_line', name: 'Step line', group: 2 },
  // Group 3: Area types
  { id: 'area', name: 'Area', group: 3 },
  { id: 'hlc_area', name: 'HLC area', group: 3 },
  { id: 'baseline', name: 'Baseline', group: 3 },
  // Group 4: Column types
  { id: 'columns', name: 'Columns', group: 4 },
  { id: 'high_low', name: 'High-low', group: 4 },
  // Group 5: Advanced candlestick & reversal types
  { id: 'heikin_ashi', name: 'Heikin Ashi', group: 5 },
  { id: 'renko', name: 'Renko', group: 5 },
  { id: 'line_break', name: 'Line break', group: 5 },
  { id: 'kagi', name: 'Kagi', group: 5 },
  { id: 'point_figure', name: 'Point & figure', group: 5 },
];

// EXACT CURSOR TOOLS FROM USER SCREENSHOT
export type CursorToolType = 'cross' | 'dot' | 'arrow' | 'demonstration' | 'eraser';

interface CursorToolItem {
  id: CursorToolType;
  name: string;
  hasDivider?: boolean;
}

const ALL_CURSOR_TOOLS: CursorToolItem[] = [
  { id: 'cross', name: 'Cross' },
  { id: 'dot', name: 'Dot' },
  { id: 'arrow', name: 'Arrow' },
  { id: 'demonstration', name: 'Demonstration' },
  { id: 'eraser', name: 'Eraser', hasDivider: true },
];

// EXACT LINE TOOLS FROM USER SCREENSHOT IN 3 CATEGORIES
export type LineToolType =
  // LINES
  | 'trend_line'
  | 'ray'
  | 'info_line'
  | 'extended_line'
  | 'trend_angle'
  | 'horizontal_line'
  | 'horizontal_ray'
  | 'vertical_line'
  | 'cross_line'
  // CHANNELS
  | 'parallel_channel'
  | 'regression_trend'
  | 'flat_channel'
  | 'disjoint_channel'
  // PITCHFORKS
  | 'pitchfork'
  | 'schiff_pitchfork'
  | 'mod_schiff_pitchfork'
  | 'inside_pitchfork';

interface LineToolItem {
  id: LineToolType;
  name: string;
  category: 'LINES' | 'CHANNELS' | 'PITCHFORKS';
}

const ALL_LINE_TOOLS: LineToolItem[] = [
  // Category 1: LINES
  { id: 'trend_line', name: 'Trend Line', category: 'LINES' },
  { id: 'ray', name: 'Ray', category: 'LINES' },
  { id: 'info_line', name: 'Info Line', category: 'LINES' },
  { id: 'extended_line', name: 'Extended Line', category: 'LINES' },
  { id: 'trend_angle', name: 'Trend Angle', category: 'LINES' },
  { id: 'horizontal_line', name: 'Horizontal Line', category: 'LINES' },
  { id: 'horizontal_ray', name: 'Horizontal Ray', category: 'LINES' },
  { id: 'vertical_line', name: 'Vertical Line', category: 'LINES' },
  { id: 'cross_line', name: 'Cross Line', category: 'LINES' },
  // Category 2: CHANNELS
  { id: 'parallel_channel', name: 'Parallel Channel', category: 'CHANNELS' },
  { id: 'regression_trend', name: 'Regression Trend', category: 'CHANNELS' },
  { id: 'flat_channel', name: 'Flat Top/Bottom', category: 'CHANNELS' },
  { id: 'disjoint_channel', name: 'Disjoint Channel', category: 'CHANNELS' },
  // Category 3: PITCHFORKS
  { id: 'pitchfork', name: 'Pitchfork', category: 'PITCHFORKS' },
  { id: 'schiff_pitchfork', name: 'Schiff Pitchfork', category: 'PITCHFORKS' },
  { id: 'mod_schiff_pitchfork', name: 'Modified Schiff Pitchfork', category: 'PITCHFORKS' },
  { id: 'inside_pitchfork', name: 'Inside Pitchfork', category: 'PITCHFORKS' },
];

// EXACT FIBONACCI & GANN TOOLS FROM USER SCREENSHOT
export type FibToolType =
  // FIBONACCI
  | 'fib_retracement'
  | 'fib_extension'
  | 'fib_channel'
  | 'fib_time_zone'
  | 'fib_fan'
  | 'fib_time'
  | 'fib_circles'
  | 'fib_spiral'
  | 'fib_arcs'
  | 'fib_wedge'
  | 'pitchfan'
  // GANN
  | 'gann_box'
  | 'gann_square_fixed'
  | 'gann_square';

interface FibToolItem {
  id: FibToolType;
  name: string;
  category: 'FIBONACCI' | 'GANN';
}

const ALL_FIB_TOOLS: FibToolItem[] = [
  // Category 1: FIBONACCI
  { id: 'fib_retracement', name: 'Fib Retracement', category: 'FIBONACCI' },
  { id: 'fib_extension', name: 'Trend-Based Fib Extension', category: 'FIBONACCI' },
  { id: 'fib_channel', name: 'Fib Channel', category: 'FIBONACCI' },
  { id: 'fib_time_zone', name: 'Fib Time Zone', category: 'FIBONACCI' },
  { id: 'fib_fan', name: 'Fib Speed Resistance Fan', category: 'FIBONACCI' },
  { id: 'fib_time', name: 'Trend-Based Fib Time', category: 'FIBONACCI' },
  { id: 'fib_circles', name: 'Fib Circles', category: 'FIBONACCI' },
  { id: 'fib_spiral', name: 'Fib Spiral', category: 'FIBONACCI' },
  { id: 'fib_arcs', name: 'Fib Speed Resistance Arcs', category: 'FIBONACCI' },
  { id: 'fib_wedge', name: 'Fib Wedge', category: 'FIBONACCI' },
  { id: 'pitchfan', name: 'Pitchfan', category: 'FIBONACCI' },
  // Category 2: GANN
  { id: 'gann_box', name: 'Gann Box', category: 'GANN' },
  { id: 'gann_square_fixed', name: 'Gann Square Fixed', category: 'GANN' },
  { id: 'gann_square', name: 'Gann Square', category: 'GANN' },
];

const INDICATORS = [
  'Relative Strength Index (RSI)',
  'Moving Average Convergence Divergence (MACD)',
  'Bollinger Bands',
  'Exponential Moving Average (EMA)',
  'Stochastic Oscillator',
  'Volume',
];

export const TradingChart: React.FC<TradingChartProps> = ({
  symbol,
  onOpenOrderModal,
  onBack,
}) => {
  const { account, openPosition } = useTrading();
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('5m');
  const [selectedChartType, setSelectedChartType] = useState<string>('candles');
  const [lots, setLots] = useState(0.01);
  const [oneClickEnabled, setOneClickEnabled] = useState(false);
  const [activeTool, setActiveTool] = useState<string>('cursor');
  const [cursorTool, setCursorTool] = useState<CursorToolType>('cross');
  const [showCursorModal, setShowCursorModal] = useState(false);
  const [cursorFavorites, setCursorFavorites] = useState<string[]>(['cross']);
  const [lineTool, setLineTool] = useState<LineToolType>('trend_line');
  const [showLinesModal, setShowLinesModal] = useState(false);
  const [lineFavorites, setLineFavorites] = useState<string[]>(['trend_line']);
  const [fibTool, setFibTool] = useState<FibToolType>('fib_retracement');
  const [showFibModal, setShowFibModal] = useState(false);
  const [fibFavorites, setFibFavorites] = useState<string[]>(['fib_retracement']);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showIndicatorsModal, setShowIndicatorsModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedIndicators, setSelectedIndicators] = useState<string[]>([]);
  const [orderNotification, setOrderNotification] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(['candles']);
  const toggleFibFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setFibFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const toggleLineFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setLineFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const toggleCursorFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setCursorFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const toggleFavorite = (typeId: string, e?: any) => {
    e?.stopPropagation?.();
    setFavorites(prev =>
      prev.includes(typeId) ? prev.filter(id => id !== typeId) : [...prev, typeId]
    );
  };

  // Dynamic layout measurements
  const initialWidth = Dimensions.get('window').width - 42 - 54;
  const initialHeight = Math.max(380, Dimensions.get('window').height - 210);
  const [chartDimensions, setChartDimensions] = useState({
    width: initialWidth,
    height: initialHeight,
  });

  // Crosshair touch state
  const [crosshairPos, setCrosshairPos] = useState<{ x: number; y: number } | null>(null);
  const [activeCandleIdx, setActiveCandleIdx] = useState<number | null>(null);

  // ========================================================
  // ZOOM & HISTORICAL PAN/SCROLL STATE
  // ========================================================
  // scrollOffset: 0 = viewing latest current candles; > 0 = viewing historical candles back in time
  const [scrollOffset, setScrollOffset] = useState<number>(0);
  // zoomCandleCount: number of candles rendered across the chart width (fewer = zoom in, more = zoom out)
  const [visibleCount, setVisibleCount] = useState<number>(32);

  // Pan gesture tracking refs
  const panStartRef = useRef<{ scrollStart: number; x: number; pinchDist?: number }>({
    scrollStart: 0,
    x: 0,
  });

  // Real-time UTC clock
  const [utcTime, setUtcTime] = useState('');
  useEffect(() => {
    const updateUtc = () => {
      const now = new Date();
      const h = String(now.getUTCHours()).padStart(2, '0');
      const m = String(now.getUTCMinutes()).padStart(2, '0');
      const s = String(now.getUTCSeconds()).padStart(2, '0');
      setUtcTime(`${h}:${m}:${s} UTC`);
    };
    updateUtc();
    const interval = setInterval(updateUtc, 1000);
    return () => clearInterval(interval);
  }, []);

  // Format price helper
  const digits = symbol?.digits ?? 3;
  const isSilverEuro =
    symbol?.id === 'XAGEUR' ||
    (symbol?.name?.toLowerCase().includes('silver') && symbol?.name?.toLowerCase().includes('euro')) ||
    (symbol?.fullName?.toLowerCase().includes('silver') && symbol?.fullName?.toLowerCase().includes('euro'));

  const currentBid = isSilverEuro ? 49.761 : (symbol?.bid ?? 49.761);
  const currentAsk = isSilverEuro ? 49.801 : (symbol?.ask ?? (currentBid * 1.0002));
  const buyButtonPrice = isSilverEuro ? 49.787 : currentAsk;
  const spreadValue = isSilverEuro ? 0.03 : (symbol?.spread ?? Math.abs(currentAsk - currentBid));

  // Calculations for fees & margin based on lot size
  const calculatedFee = (lots * 146).toFixed(2);
  const calculatedMargin = isSilverEuro
    ? ((13.98 / 0.01) * lots).toFixed(2)
    : ((currentBid * lots * (symbol?.contractSize ?? 5000)) / 200).toFixed(2);

  const handleLotChange = (delta: number) => {
    setLots(prev => {
      const next = parseFloat((prev + delta).toFixed(2));
      return next >= 0.01 ? next : 0.01;
    });
  };

  const handleOrderPress = (type: OrderType) => {
    if (oneClickEnabled) {
      openPosition(symbol, type, lots);
      setOrderNotification(`${type} ${lots} ${symbol.name} executed!`);
      setTimeout(() => setOrderNotification(null), 3000);
    } else {
      onOpenOrderModal(type);
    }
  };

  // Toggle Zoom In / Zoom Out from left toolbar
  const handleZoomToolPress = () => {
    setVisibleCount(prev => {
      if (prev >= 48) return 18; // Zoom In
      if (prev <= 20) return 32; // Normal
      return 52; // Zoom Out (see more historical data)
    });
  };

  // ========================================================
  // COMPREHENSIVE HISTORICAL CANDLES DATASET (120+ CANDLES)
  // Current latest candle at end, historical data going back in time!
  // ========================================================
  const fullHistoricalSeries = useMemo(() => {
    const base = currentBid;
    const history: Array<{
      o: number;
      h: number;
      l: number;
      c: number;
      vol: number;
      time: string;
      isUp: boolean;
    }> = [];

    // Base sequence matching screenshot wave for latest 34 candles
    const latestWave = [
      { o: 50.08, h: 50.16, l: 50.02, c: 50.14, vol: 120, time: '04:00' },
      { o: 50.14, h: 50.18, l: 50.06, c: 50.09, vol: 95, time: '04:10' },
      { o: 50.09, h: 50.24, l: 50.04, c: 50.22, vol: 180, time: '04:20' },
      { o: 50.22, h: 50.23, l: 50.11, c: 50.15, vol: 110, time: '04:30' },
      { o: 50.15, h: 50.18, l: 50.08, c: 50.10, vol: 80, time: '04:40' },
      { o: 50.10, h: 50.13, l: 50.03, c: 50.05, vol: 90, time: '04:50' },
      { o: 50.05, h: 50.11, l: 50.02, c: 50.08, vol: 130, time: '05:00' },
      { o: 50.08, h: 50.09, l: 49.98, c: 50.01, vol: 140, time: '05:10' },
      { o: 50.01, h: 50.07, l: 49.98, c: 50.06, vol: 105, time: '05:20' },
      { o: 50.06, h: 50.14, l: 50.04, c: 50.12, vol: 170, time: '05:30' },
      { o: 50.12, h: 50.13, l: 49.95, c: 49.98, vol: 210, time: '05:40' },
      { o: 49.98, h: 50.02, l: 49.82, c: 49.85, vol: 160, time: '05:50' },
      { o: 49.85, h: 49.92, l: 49.80, c: 49.88, vol: 115, time: '06:00' },
      { o: 49.88, h: 49.90, l: 49.74, c: 49.78, vol: 190, time: '06:10' },
      { o: 49.78, h: 49.96, l: 49.70, c: 49.91, vol: 250, time: '06:20' },
      { o: 49.91, h: 49.93, l: 49.72, c: 49.75, vol: 140, time: '06:30' },
      { o: 49.75, h: 49.78, l: 49.58, c: 49.65, vol: 280, time: '06:40' },
      { o: 49.65, h: 49.82, l: 49.60, c: 49.79, vol: 240, time: '06:50' },
      { o: 49.79, h: 50.05, l: 49.75, c: 49.98, vol: 310, time: '07:00' },
      { o: 49.98, h: 50.21, l: 49.94, c: 50.18, vol: 390, time: '07:10' },
      { o: 50.18, h: 50.29, l: 50.15, c: 50.27, vol: 420, time: '07:20' },
      { o: 50.27, h: 50.28, l: 50.12, c: 50.16, vol: 340, time: '07:30' },
      { o: 50.16, h: 50.19, l: 49.99, c: 50.05, vol: 260, time: '07:40' },
      { o: 50.05, h: 50.08, l: 49.88, c: 49.92, vol: 200, time: '07:50' },
      { o: 49.92, h: 49.99, l: 49.85, c: 49.94, vol: 180, time: '08:00' },
      { o: 49.94, h: 49.96, l: 49.82, c: 49.86, vol: 160, time: '08:10' },
      { o: 49.86, h: 49.95, l: 49.81, c: 49.91, vol: 150, time: '08:20' },
      { o: 49.91, h: 49.92, l: 49.80, c: 49.84, vol: 130, time: '08:30' },
      { o: 49.84, h: 49.88, l: 49.75, c: 49.79, vol: 140, time: '08:40' },
      { o: 49.79, h: 49.85, l: 49.72, c: 49.81, vol: 170, time: '08:50' },
      { o: 49.81, h: 49.82, l: 49.68, c: 49.71, vol: 190, time: '09:00' },
      { o: 49.71, h: 49.79, l: 49.69, c: 49.77, vol: 160, time: '09:10' },
      { o: 49.77, h: 49.81, l: 49.70, c: 49.74, vol: 180, time: '09:20' },
      { o: 49.74, h: currentAsk, l: 49.72, c: currentBid, vol: 210, time: '09:29' },
    ];

    // Generate ~86 earlier historical candles backwards
    let prevC = latestWave[0].o;
    const earlierHistory: Array<typeof latestWave[0]> = [];
    for (let i = 86; i >= 1; i--) {
      const drift = Math.sin(i * 0.15) * 0.08 + (Math.sin(i * 0.05) * 0.12);
      const close = prevC - drift;
      const open = close + (Math.sin(i * 0.25) * 0.04);
      const high = Math.max(open, close) + Math.abs(Math.sin(i * 0.3) * 0.05);
      const low = Math.min(open, close) - Math.abs(Math.cos(i * 0.3) * 0.05);
      const vol = Math.floor(100 + Math.abs(Math.sin(i)) * 250);

      const totalMinutesAgo = (86 - i + 34) * 5;
      const hAgo = Math.floor(totalMinutesAgo / 60);
      const mAgo = totalMinutesAgo % 60;
      const timeStr = `${String((24 + 4 - hAgo) % 24).padStart(2, '0')}:${String(mAgo).padStart(2, '0')}`;

      earlierHistory.unshift({
        o: open,
        h: high,
        l: low,
        c: close,
        vol,
        time: timeStr,
      });
      prevC = open;
    }

    const combined = [...earlierHistory, ...latestWave];

    // Scale to instrument price range if not XAGEUR
    const scaleFactor = Math.abs(base - 49.761) > 5 ? base / 50.0 : 1;

    return combined.map(p => ({
      o: p.o * scaleFactor,
      h: p.h * scaleFactor,
      l: p.l * scaleFactor,
      c: p.c * scaleFactor,
      vol: p.vol,
      time: p.time,
      isUp: p.c >= p.o,
    }));
  }, [currentBid, currentAsk]);

  // ========================================================
  // SLICE TO VISIBLE CANDLES BASED ON SCROLL OFFSET & ZOOM
  // ========================================================
  const totalCount = fullHistoricalSeries.length;
  const maxScroll = Math.max(0, totalCount - visibleCount);
  const clampedScroll = Math.min(maxScroll, Math.max(0, scrollOffset));

  const visibleCandles = useMemo(() => {
    const end = totalCount - clampedScroll;
    const start = Math.max(0, end - visibleCount);
    return fullHistoricalSeries.slice(start, end);
  }, [fullHistoricalSeries, clampedScroll, visibleCount, totalCount]);

  // Calculated Heikin Ashi values for 'heikin_ashi' mode
  const heikinAshiSeries = useMemo(() => {
    const result: typeof visibleCandles = [];
    let prevHaO = visibleCandles[0]?.o ?? 50;
    let prevHaC = visibleCandles[0]?.c ?? 50;

    visibleCandles.forEach(c => {
      const haC = (c.o + c.h + c.l + c.c) / 4;
      const haO = (prevHaO + prevHaC) / 2;
      const haH = Math.max(c.h, haO, haC);
      const haL = Math.min(c.l, haO, haC);
      result.push({
        o: haO,
        h: haH,
        l: haL,
        c: haC,
        vol: c.vol,
        time: c.time,
        isUp: haC >= haO,
      });
      prevHaO = haO;
      prevHaC = haC;
    });
    return result;
  }, [visibleCandles]);

  const { width: chartWidth, height: chartHeight } = chartDimensions;

  // Dynamic Price bounds based on visible candles
  const minPrice = Math.min(...visibleCandles.map(c => c.l)) * 0.9985;
  const maxPrice = Math.max(...visibleCandles.map(c => c.h)) * 1.0015;
  const priceRange = maxPrice - minPrice || 1;
  const medianPrice = (minPrice + maxPrice) / 2;

  // Top padding (78px) so graph is comfortably shifted down from the top as requested
  const topPadding = 78;
  const bottomPadding = 22;
  const plotHeight = Math.max(80, chartHeight - topPadding - bottomPadding);

  const getY = (val: number) => {
    return topPadding + plotHeight - ((val - minPrice) / priceRange) * plotHeight;
  };

  const getPriceFromY = (y: number) => {
    const clampedY = Math.max(topPadding, Math.min(topPadding + plotHeight, y));
    const ratio = (topPadding + plotHeight - clampedY) / plotHeight;
    return minPrice + ratio * priceRange;
  };

  // 10% blank margin on the right of the screen as requested
  const candleCount = visibleCandles.length;
  const rightBlankMargin = chartWidth * 0.11;
  const plotWidth = chartWidth - rightBlankMargin;
  const candleGap = plotWidth / candleCount;
  const candleBodyWidth = Math.max(3.5, candleGap * 0.65);

  // Y-axis tick prices (from high down to low)
  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    const step = (maxPrice - minPrice) / 18;
    for (let i = 0; i <= 18; i++) {
      ticks.push(maxPrice - i * step);
    }
    return ticks;
  }, [minPrice, maxPrice]);

  // X-axis time ticks from visible candles
  const xTimeTicks = useMemo(() => {
    if (visibleCandles.length < 5) return ['04:00', '05:00', '06:00', '07:00', '08:00'];
    const step = Math.floor(visibleCandles.length / 5);
    return [
      visibleCandles[0]?.time || '04:00',
      visibleCandles[step]?.time || '05:00',
      visibleCandles[step * 2]?.time || '06:00',
      visibleCandles[step * 3]?.time || '07:00',
      visibleCandles[visibleCandles.length - 1]?.time || '08:00',
    ];
  }, [visibleCandles]);

  // ========================================================
  // PANRESPONDER: HORIZONTAL PAN TO BROWSE HISTORY & PINCH ZOOM
  // ========================================================
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        panStartRef.current = {
          scrollStart: clampedScroll,
          x: evt.nativeEvent.pageX,
        };
        const { locationX, locationY } = evt.nativeEvent;
        setCrosshairPos({ x: locationX, y: locationY });
        const idx = Math.min(candleCount - 1, Math.max(0, Math.floor(locationX / candleGap)));
        setActiveCandleIdx(idx);
      },
      onPanResponderMove: (evt, gestureState) => {
        // Multi-touch: Pinch to Zoom
        if (evt.nativeEvent.touches && evt.nativeEvent.touches.length === 2) {
          const t1 = evt.nativeEvent.touches[0];
          const t2 = evt.nativeEvent.touches[1];
          const dist = Math.hypot(t1.pageX - t2.pageX, t1.pageY - t2.pageY);
          if (panStartRef.current.pinchDist) {
            const diff = dist - panStartRef.current.pinchDist;
            if (Math.abs(diff) > 10) {
              setVisibleCount(prev => {
                const next = diff > 0 ? prev - 1 : prev + 1; // Pinch out = Zoom in (fewer candles)
                return Math.max(14, Math.min(65, next));
              });
              panStartRef.current.pinchDist = dist;
            }
          } else {
            panStartRef.current.pinchDist = dist;
          }
          return;
        }

        // Single touch: Drag left/right to pan through history
        const deltaX = gestureState.dx;
        if (Math.abs(deltaX) > 4) {
          const candlesShifted = Math.round(deltaX / candleGap);
          // Drag right = scroll back in time (increase offset)
          // Drag left = scroll forward to current live (decrease offset)
          const newOffset = Math.max(0, Math.min(maxScroll, panStartRef.current.scrollStart + candlesShifted));
          setScrollOffset(newOffset);
        }

        // Crosshair update
        const { locationX, locationY } = evt.nativeEvent;
        setCrosshairPos({ x: locationX, y: locationY });
        const idx = Math.min(candleCount - 1, Math.max(0, Math.floor(locationX / candleGap)));
        setActiveCandleIdx(idx);
      },
      onPanResponderRelease: () => {
        panStartRef.current.pinchDist = undefined;
        setTimeout(() => {
          setCrosshairPos(null);
          setActiveCandleIdx(null);
        }, 4000);
      },
    })
  ).current;

  // Paths for Line, Step Line, Area, etc.
  const linePath = useMemo(() => {
    return visibleCandles
      .map((c, i) => {
        const x = i * candleGap + candleGap / 2;
        const y = getY(c.c);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [visibleCandles, candleGap, plotHeight]);

  const stepLinePath = useMemo(() => {
    return visibleCandles
      .map((c, i) => {
        const x = i * candleGap + candleGap / 2;
        const y = getY(c.c);
        if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        return `H ${x.toFixed(1)} V ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [visibleCandles, candleGap, plotHeight]);

  // Active dynamic technical line points connecting real price swings
  const defaultLinePoints = useMemo(() => {
    if (visibleCandles.length < 5) return null;
    const idx1 = Math.floor(visibleCandles.length * 0.22);
    const idx2 = Math.floor(visibleCandles.length * 0.88);
    const c1 = visibleCandles[idx1];
    const c2 = visibleCandles[idx2];
    const x1 = idx1 * candleGap + candleGap / 2;
    const y1 = getY(c1.l);
    const x2 = idx2 * candleGap + candleGap / 2;
    const y2 = getY(c2.h);
    return { x1, y1, x2, y2, price1: c1.l, price2: c2.h };
  }, [visibleCandles, candleGap, topPadding, plotHeight, minPrice, priceRange]);

  const areaPath = useMemo(() => {
    if (!linePath) return '';
    const lastX = (visibleCandles.length - 1) * candleGap + candleGap / 2;
    return `${linePath} L ${lastX.toFixed(1)} ${chartHeight} L ${(candleGap / 2).toFixed(1)} ${chartHeight} Z`;
  }, [linePath, candleGap, visibleCandles.length, chartHeight]);

  const hlcAreaHighPath = useMemo(() => {
    return visibleCandles
      .map((c, i) => {
        const x = i * candleGap + candleGap / 2;
        const y = getY(c.h);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [visibleCandles, candleGap, plotHeight]);

  const hlcAreaLowPath = useMemo(() => {
    return visibleCandles
      .map((c, i) => {
        const x = i * candleGap + candleGap / 2;
        const y = getY(c.l);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [visibleCandles, candleGap, plotHeight]);

  // HLC Area shaded envelope band
  const hlcAreaBandPath = useMemo(() => {
    if (visibleCandles.length < 2) return '';
    const highPts = visibleCandles
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${(i * candleGap + candleGap / 2).toFixed(1)} ${getY(c.h).toFixed(1)}`)
      .join(' ');
    const lowPts = [...visibleCandles]
      .reverse()
      .map((c, i) => {
        const realIdx = visibleCandles.length - 1 - i;
        return `L ${(realIdx * candleGap + candleGap / 2).toFixed(1)} ${getY(c.l).toFixed(1)}`;
      })
      .join(' ');
    return `${highPts} ${lowPts} Z`;
  }, [visibleCandles, candleGap, topPadding, plotHeight, minPrice, priceRange]);

  // Baseline upper and lower shaded areas
  const baselineUpperAreaPath = useMemo(() => {
    if (visibleCandles.length < 2) return '';
    const bY = getY(medianPrice);
    const pts = visibleCandles.map((c, i) => {
      const x = (i * candleGap + candleGap / 2).toFixed(1);
      const y = Math.min(bY, getY(c.c)).toFixed(1);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    const firstX = (candleGap / 2).toFixed(1);
    const lastX = ((visibleCandles.length - 1) * candleGap + candleGap / 2).toFixed(1);
    return `${pts} L ${lastX} ${bY.toFixed(1)} L ${firstX} ${bY.toFixed(1)} Z`;
  }, [visibleCandles, candleGap, medianPrice, topPadding, plotHeight, minPrice, priceRange]);

  const baselineLowerAreaPath = useMemo(() => {
    if (visibleCandles.length < 2) return '';
    const bY = getY(medianPrice);
    const pts = visibleCandles.map((c, i) => {
      const x = (i * candleGap + candleGap / 2).toFixed(1);
      const y = Math.max(bY, getY(c.c)).toFixed(1);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    const firstX = (candleGap / 2).toFixed(1);
    const lastX = ((visibleCandles.length - 1) * candleGap + candleGap / 2).toFixed(1);
    return `${pts} L ${lastX} ${bY.toFixed(1)} L ${firstX} ${bY.toFixed(1)} Z`;
  }, [visibleCandles, candleGap, medianPrice, topPadding, plotHeight, minPrice, priceRange]);

  // Authentic Renko Bricks
  const renkoBricks = useMemo(() => {
    const boxSize = Math.max(0.005, priceRange / 18);
    const brickW = Math.max(8, Math.min(22, plotWidth / 24));
    const brickH = Math.max(8, Math.min(22, (boxSize / priceRange) * plotHeight));
    const bricks: Array<{ x: number; y: number; w: number; h: number; isUp: boolean }> = [];
    let currentPrice = visibleCandles[0]?.c ?? medianPrice;
    let x = 6;

    visibleCandles.forEach(c => {
      const diff = c.c - currentPrice;
      if (Math.abs(diff) >= boxSize) {
        const count = Math.min(2, Math.floor(Math.abs(diff) / boxSize));
        const isUp = diff > 0;
        for (let i = 0; i < count; i++) {
          if (x + brickW > plotWidth) break;
          currentPrice += isUp ? boxSize : -boxSize;
          const y = getY(isUp ? currentPrice : currentPrice + boxSize);
          bricks.push({ x, y, w: brickW, h: brickH, isUp });
          x += brickW + 2;
        }
      }
    });
    return bricks;
  }, [visibleCandles, priceRange, plotWidth, plotHeight, topPadding, minPrice]);

  // Authentic Line Break Blocks
  const lineBreakBlocks = useMemo(() => {
    const bW = Math.max(6, Math.min(18, plotWidth / (visibleCandles.length || 1) - 2));
    return visibleCandles.map((c, idx) => {
      const isUp = c.c >= c.o;
      const topY = getY(Math.max(c.o, c.c));
      const botY = getY(Math.min(c.o, c.c));
      const h = Math.max(4, botY - topY);
      const x = idx * (bW + 2) + 4;
      return { x, y: topY, w: bW, h, isUp };
    });
  }, [visibleCandles, plotWidth, topPadding, plotHeight, minPrice, priceRange]);

  // Authentic Point & Figure Columns
  const pnfColumns = useMemo(() => {
    const cols: Array<{ x: number; isUp: boolean; items: Array<{ y: number }> }> = [];
    const numCols = Math.min(20, Math.floor(plotWidth / 18));
    const colStep = Math.max(1, Math.floor(visibleCandles.length / (numCols || 1)));

    for (let c = 0; c < numCols; c++) {
      const candle = visibleCandles[c * colStep] || visibleCandles[visibleCandles.length - 1];
      if (!candle) continue;
      const isUp = candle.c >= candle.o;
      const lowY = getY(candle.l);
      const highY = getY(candle.h);
      const numPoints = Math.max(2, Math.min(6, Math.floor(Math.abs(lowY - highY) / 14)));
      const items: Array<{ y: number }> = [];
      const itemSpacing = (lowY - highY) / (numPoints || 1);
      for (let p = 0; p < numPoints; p++) {
        items.push({ y: highY + p * itemSpacing });
      }
      cols.push({
        x: c * (plotWidth / numCols) + 12,
        isUp,
        items,
      });
    }
    return cols;
  }, [visibleCandles, priceRange, plotWidth, plotHeight, topPadding, minPrice]);

  const touchedPrice = crosshairPos ? getPriceFromY(crosshairPos.y) : null;
  const touchedCandle = activeCandleIdx !== null ? visibleCandles[activeCandleIdx] : null;

  // Custom Icon Renderer for the 5 Cursor Tools matching user screenshot
  const renderCursorIcon = (
    id: CursorToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'cross':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="3" x2="12" y2="9" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Line x1="12" y1="15" x2="12" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Line x1="3" y1="12" x2="9" y2="12" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Line x1="15" y1="12" x2="21" y2="12" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="12" cy="12" r="1.6" fill={color} />
          </Svg>
        );
      case 'dot':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="4.8" fill={color} />
          </Svg>
        );
      case 'arrow':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d="M5 3L17 14L11.5 15L14.5 21L12 22L9 16L5 19.5V3Z"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
              fill={color === '#FFFFFF' ? '#FFFFFF' : 'none'}
            />
          </Svg>
        );
      case 'demonstration':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" />
            <Path
              d="M9.5 7.5L16.5 12L9.5 16.5V7.5Z"
              stroke={color}
              strokeWidth="1.6"
              strokeLinejoin="round"
              fill={color === '#FFFFFF' ? '#FFFFFF' : 'none'}
            />
          </Svg>
        );
      case 'eraser':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d="M18.5 14L13.5 19H7.5L3 14.5L11.5 6L18.5 13V14Z"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <Line x1="7" y1="10.5" x2="14" y2="17.5" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
      default:
        return null;
    }
  };

  // Custom Icon Renderer for the 17 Line Tools matching user screenshots
  const renderLineIcon = (
    id: LineToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'trend_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="19" x2="20" y2="5" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="19" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="20" cy="5" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'ray':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="19" x2="21" y2="4" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="19" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'info_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="17" x2="20" y2="5" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="17" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="20" cy="5" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Rect x="9" y="13" width="8" height="5" rx="1.5" stroke={color} strokeWidth="1.3" fill="none" />
          </Svg>
        );
      case 'extended_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="2" y1="21" x2="22" y2="3" stroke={color} strokeWidth="1.8" />
            <Circle cx="7" cy="16" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="17" cy="8" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'trend_angle':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 19H20" stroke={color} strokeWidth="1.8" />
            <Path d="M4 19L18 6" stroke={color} strokeWidth="1.8" />
            <Path d="M10 19A6 6 0 0 0 8.5 15" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'horizontal_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="2" y1="12" x2="22" y2="12" stroke={color} strokeWidth="1.8" />
            <Circle cx="12" cy="12" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'horizontal_ray':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="12" x2="22" y2="12" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="12" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'vertical_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="1.8" />
            <Circle cx="12" cy="12" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'cross_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="2" y1="12" x2="22" y2="12" stroke={color} strokeWidth="1.8" />
            <Line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="1.8" />
            <Circle cx="12" cy="12" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'parallel_channel':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="16" x2="17" y2="4" stroke={color} strokeWidth="1.8" />
            <Line x1="7" y1="20" x2="21" y2="8" stroke={color} strokeWidth="1.8" />
            <Circle cx="3" cy="16" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="17" cy="4" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="7" cy="20" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'regression_trend':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 16L17 5L21 8L7 19Z" stroke={color} strokeWidth="1.6" fill="none" />
            <Line x1="5" y1="17.5" x2="19" y2="6.5" stroke={color} strokeWidth="1.2" strokeDasharray="2,2" />
          </Svg>
        );
      case 'flat_channel':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="7" x2="21" y2="7" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="18" x2="21" y2="11" stroke={color} strokeWidth="1.8" />
            <Circle cx="3" cy="7" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="7" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'disjoint_channel':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="16" y1="4" x2="3" y2="12" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="12" x2="16" y2="20" stroke={color} strokeWidth="1.8" />
            <Circle cx="3" cy="12" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="16" cy="4" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="16" cy="20" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'pitchfork':
      case 'schiff_pitchfork':
      case 'mod_schiff_pitchfork':
      case 'inside_pitchfork':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="18" x2="19" y2="6" stroke={color} strokeWidth="1.8" />
            <Line x1="9" y1="21" x2="21" y2="11" stroke={color} strokeWidth="1.8" />
            <Line x1="7" y1="13" x2="17" y2="3" stroke={color} strokeWidth="1.8" />
            <Circle cx="3" cy="18" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      default:
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="19" x2="20" y2="5" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="19" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="20" cy="5" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
    }
  };

  // Custom Icon Renderer for all 14 Fibonacci & Gann Tools matching user screenshot
  const renderFibIcon = (
    id: FibToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'fib_retracement':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="5" x2="20" y2="5" stroke={color} strokeWidth="1.8" />
            <Circle cx="5" cy="5" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="19" cy="5" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Line x1="4" y1="10" x2="20" y2="10" stroke={color} strokeWidth="1.8" />
            <Line x1="4" y1="15" x2="20" y2="15" stroke={color} strokeWidth="1.8" />
            <Line x1="4" y1="20" x2="20" y2="20" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
      case 'fib_extension':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="11" x2="10" y2="5" stroke={color} strokeWidth="1.8" />
            <Line x1="10" y1="5" x2="17" y2="9" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="11" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="10" cy="5" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="17" cy="9" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Line x1="4" y1="14" x2="20" y2="14" stroke={color} strokeWidth="1.6" />
            <Line x1="4" y1="18" x2="20" y2="18" stroke={color} strokeWidth="1.6" />
            <Line x1="4" y1="22" x2="20" y2="22" stroke={color} strokeWidth="1.6" />
          </Svg>
        );
      case 'fib_channel':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="14" x2="17" y2="4" stroke={color} strokeWidth="1.8" />
            <Circle cx="3" cy="14" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="17" cy="4" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Line x1="5" y1="18" x2="19" y2="8" stroke={color} strokeWidth="1.8" />
            <Line x1="7" y1="22" x2="21" y2="12" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
      case 'fib_time_zone':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="3" x2="4" y2="21" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="14" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Line x1="9" y1="3" x2="9" y2="21" stroke={color} strokeWidth="1.8" />
            <Circle cx="9" cy="8" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Line x1="15" y1="3" x2="15" y2="21" stroke={color} strokeWidth="1.8" />
            <Circle cx="15" cy="16" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Line x1="21" y1="3" x2="21" y2="21" stroke={color} strokeWidth="1.8" />
            <Circle cx="21" cy="10" r="2.2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'fib_fan':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="21" x2="21" y2="4" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="21" x2="21" y2="11" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="21" x2="21" y2="18" stroke={color} strokeWidth="1.8" />
            <Line x1="21" y1="4" x2="21" y2="18" stroke={color} strokeWidth="1.2" strokeDasharray="2,2" />
            <Circle cx="3" cy="21" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="21" cy="4" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="11" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="18" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'fib_time':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="19" x2="11" y2="19" stroke={color} strokeWidth="1.8" />
            <Circle cx="3" cy="19" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="11" cy="19" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Line x1="3" y1="4" x2="3" y2="19" stroke={color} strokeWidth="1.8" />
            <Line x1="11" y1="4" x2="11" y2="19" stroke={color} strokeWidth="1.8" />
            <Line x1="16" y1="4" x2="16" y2="21" stroke={color} strokeWidth="1.8" />
            <Line x1="21" y1="4" x2="21" y2="21" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
      case 'fib_circles':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.6" />
            <Circle cx="12" cy="12" r="6" stroke={color} strokeWidth="1.6" />
            <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="1.6" />
            <Line x1="12" y1="12" x2="21" y2="12" stroke={color} strokeWidth="1.4" />
            <Circle cx="12" cy="12" r="1.6" fill={color} />
          </Svg>
        );
      case 'fib_spiral':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d="M13 13 A 2 2 0 0 1 15 15 A 4 4 0 0 1 11 19 A 7 7 0 0 1 4 12 A 10 10 0 0 1 14 2 A 12 12 0 0 1 21 8"
              stroke={color}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <Circle cx="13" cy="13" r="1.8" fill={color} />
          </Svg>
        );
      case 'fib_arcs':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 14C4 8 8 4 12 4C16 4 20 8 20 14" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M6 16C6 11 9 8 12 8C15 8 18 11 18 16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M8 18C8 14 10 12 12 12C14 12 16 14 16 18" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Circle cx="12" cy="20" r="1.8" fill={color} />
          </Svg>
        );
      case 'fib_wedge':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="20" x2="21" y2="5" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="20" x2="21" y2="15" stroke={color} strokeWidth="1.8" />
            <Path d="M11 14C12 15 13 16 14 17" stroke={color} strokeWidth="1.6" />
            <Path d="M16 9C17 11 18 13 19 15" stroke={color} strokeWidth="1.6" />
            <Circle cx="3" cy="20" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'pitchfan':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="20" x2="20" y2="4" stroke={color} strokeWidth="1.8" />
            <Line x1="4" y1="20" x2="21" y2="10" stroke={color} strokeWidth="1.8" />
            <Line x1="4" y1="20" x2="21" y2="16" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="20" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="20" cy="4" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="10" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="16" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'gann_box':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="3" width="18" height="18" stroke={color} strokeWidth="1.8" />
            <Line x1="9" y1="3" x2="9" y2="21" stroke={color} strokeWidth="1.3" />
            <Line x1="15" y1="3" x2="15" y2="21" stroke={color} strokeWidth="1.3" />
            <Line x1="3" y1="9" x2="21" y2="9" stroke={color} strokeWidth="1.3" />
            <Line x1="3" y1="15" x2="21" y2="15" stroke={color} strokeWidth="1.3" />
            <Circle cx="3" cy="21" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'gann_square_fixed':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="3" width="18" height="18" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="3" x2="21" y2="21" stroke={color} strokeWidth="1.3" />
            <Line x1="3" y1="21" x2="21" y2="3" stroke={color} strokeWidth="1.3" />
            <Line x1="12" y1="3" x2="12" y2="21" stroke={color} strokeWidth="1.3" />
            <Line x1="3" y1="12" x2="21" y2="12" stroke={color} strokeWidth="1.3" />
            <Circle cx="3" cy="21" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'gann_square':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="3" width="18" height="18" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="21" x2="21" y2="3" stroke={color} strokeWidth="1.6" />
            <Line x1="3" y1="21" x2="12" y2="3" stroke={color} strokeWidth="1.2" />
            <Line x1="3" y1="21" x2="21" y2="12" stroke={color} strokeWidth="1.2" />
            <Circle cx="3" cy="21" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      default:
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="6" x2="20" y2="6" stroke={color} strokeWidth="1.8" />
            <Line x1="4" y1="12" x2="20" y2="12" stroke={color} strokeWidth="1.8" />
            <Line x1="4" y1="18" x2="20" y2="18" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
    }
  };

  // Custom Icon Renderer for each of the 18 chart types
  const renderChartIcon = (id: string, color: string, size = 18) => {
    switch (id) {
      case 'bars':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="3" x2="12" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Line x1="7" y1="8" x2="12" y2="8" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Line x1="12" y1="15" x2="17" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        );
      case 'candles':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="1.8" />
            <Rect x="8" y="6" width="8" height="11" fill={color} rx="1" />
          </Svg>
        );
      case 'hollow_candles':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="1.8" />
            <Rect x="8" y="6" width="8" height="11" stroke={color} strokeWidth="1.8" fill="none" rx="1" />
          </Svg>
        );
      case 'volume_candles':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="1.8" />
            <Rect x="6" y="5" width="12" height="13" stroke={color} strokeWidth="1.8" fill="none" rx="1" />
          </Svg>
        );
      case 'hlc_bars':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="10" y1="3" x2="10" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Line x1="10" y1="14" x2="16" y2="14" stroke={color} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        );
      case 'line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 17L8 11L14 15L21 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'line_markers':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 17L8 11L14 15L21 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="8" cy="11" r="2.2" fill={color} />
            <Circle cx="14" cy="15" r="2.2" fill={color} />
          </Svg>
        );
      case 'step_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 19H9V12H16V6H21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'area':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 17L8 11L14 15L21 6" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Path d="M3 17L8 11L14 15L21 6V20H3Z" fill={color} opacity="0.2" />
            <Line x1="4" y1="18" x2="8" y2="14" stroke={color} strokeWidth="1.2" />
            <Line x1="8" y1="18" x2="13" y2="13" stroke={color} strokeWidth="1.2" />
            <Line x1="12" y1="18" x2="17" y2="13" stroke={color} strokeWidth="1.2" />
            <Line x1="16" y1="18" x2="20" y2="14" stroke={color} strokeWidth="1.2" />
          </Svg>
        );
      case 'hlc_area':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 11L8 6L14 9L21 3" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
            <Path d="M3 15L8 10L14 13L21 7" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
            <Path d="M3 19L8 14L14 17L21 11" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
          </Svg>
        );
      case 'baseline':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="2" y1="12" x2="22" y2="12" stroke={color} strokeWidth="1.5" strokeDasharray="2,2" />
            <Path d="M4 12L8 6L13 12L17 17L20 12" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'columns':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="12" width="3.5" height="9" stroke={color} strokeWidth="1.5" rx="0.5" />
            <Rect x="10.5" y="7" width="3.5" height="14" stroke={color} strokeWidth="1.5" rx="0.5" />
            <Rect x="17" y="4" width="3.5" height="17" stroke={color} strokeWidth="1.5" rx="0.5" />
          </Svg>
        );
      case 'high_low':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="5" y="5" width="4.5" height="14" stroke={color} strokeWidth="1.8" rx="0.8" />
            <Rect x="14.5" y="8" width="4.5" height="11" stroke={color} strokeWidth="1.8" rx="0.8" />
          </Svg>
        );
      case 'heikin_ashi':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="8" y1="3" x2="8" y2="21" stroke={color} strokeWidth="1.6" />
            <Rect x="5" y="7" width="6" height="9" fill={color} rx="0.5" />
            <Line x1="16" y1="5" x2="16" y2="19" stroke={color} strokeWidth="1.6" />
            <Rect x="13" y="8" width="6" height="7" stroke={color} strokeWidth="1.4" rx="0.5" />
          </Svg>
        );
      case 'renko':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="14" width="6" height="6" stroke={color} strokeWidth="1.6" rx="0.5" />
            <Rect x="9" y="9" width="6" height="6" stroke={color} strokeWidth="1.6" rx="0.5" />
            <Rect x="15" y="4" width="6" height="6" stroke={color} strokeWidth="1.6" rx="0.5" />
          </Svg>
        );
      case 'line_break':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="12" width="4.5" height="9" stroke={color} strokeWidth="1.6" rx="0.5" />
            <Rect x="10" y="7" width="4.5" height="14" stroke={color} strokeWidth="1.6" rx="0.5" />
            <Rect x="16" y="3" width="4.5" height="18" stroke={color} strokeWidth="1.6" rx="0.5" />
          </Svg>
        );
      case 'kagi':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 19V7H11V15H17V4H21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'point_figure':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 5L8 9M8 5L4 9" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M4 12L8 16M8 12L4 16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Circle cx="16" cy="7" r="2.8" stroke={color} strokeWidth="1.8" />
            <Circle cx="16" cy="14" r="2.8" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
      default:
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="1.8" />
            <Rect x="8" y="6" width="8" height="11" fill={color} rx="1" />
          </Svg>
        );
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. TOP HEADER BAR */}
      <View style={styles.topHeader}>
        {/* Left: One-Click Toggle Switch */}
        <TouchableOpacity
          style={[styles.oneClickToggle, oneClickEnabled && styles.oneClickToggleActive]}
          activeOpacity={0.8}
          onPress={() => setOneClickEnabled(!oneClickEnabled)}
        >
          <View style={[styles.lightningCircle, oneClickEnabled && styles.lightningCircleActive]}>
            <Ionicons name="flash" size={11} color={oneClickEnabled ? '#FFFFFF' : '#475569'} />
          </View>
          <Text style={[styles.oneClickText, oneClickEnabled && styles.oneClickTextActive]}>
            One-click
          </Text>
        </TouchableOpacity>

        {/* Center: Balance Pill 0.00 USD : */}
        <TouchableOpacity style={styles.accountPill} activeOpacity={0.7}>
          <Text style={styles.accountPillText}>{account.balance.toFixed(2)} USD</Text>
          <Ionicons name="ellipsis-vertical" size={13} color="#1E293B" style={{ marginLeft: 3 }} />
        </TouchableOpacity>

        {/* Right: Settings Gear Icon */}
        <TouchableOpacity style={styles.gearBtn} activeOpacity={0.7}>
          <Ionicons name="settings-outline" size={20} color="#1E293B" />
        </TouchableOpacity>
      </View>

      {/* 2. TRADINGVIEW TOP TOOLBAR */}
      <View style={styles.tvToolbar}>
        {/* Left panel collapse/back icon */}
        <TouchableOpacity
          style={styles.collapseBtn}
          activeOpacity={0.7}
          onPress={onBack}
        >
          <View style={styles.collapseIconBox}>
            <Ionicons name="chevron-back" size={14} color="#475569" />
          </View>
        </TouchableOpacity>

        <View style={styles.tvDivider} />

        {/* Timeframe Selector (Click opens exact 'Time frame' sheet from screenshot) */}
        <TouchableOpacity
          style={[styles.tvToolBtn, showTfModal && styles.tvToolBtnActive]}
          activeOpacity={0.7}
          onPress={() => setShowTfModal(true)}
        >
          <Text style={styles.tvToolTextBold}>{selectedTimeframe}</Text>
        </TouchableOpacity>

        <View style={styles.tvDivider} />

        {/* Dynamic Chart Style Button */}
        <TouchableOpacity
          style={[styles.tvToolBtn, showTypeModal && styles.tvToolBtnActive]}
          activeOpacity={0.7}
          onPress={() => setShowTypeModal(!showTypeModal)}
        >
          {renderChartIcon(selectedChartType, showTypeModal ? '#2684FF' : '#475569', 18)}
        </TouchableOpacity>

        <View style={styles.tvDivider} />

        {/* Indicators fx */}
        <TouchableOpacity
          style={styles.tvToolBtn}
          activeOpacity={0.7}
          onPress={() => setShowIndicatorsModal(true)}
        >
          <Text style={styles.fxText}>fx</Text>
        </TouchableOpacity>

        <View style={styles.tvDivider} />

        {/* Compare / Templates 4-squares */}
        <TouchableOpacity
          style={styles.tvToolBtn}
          activeOpacity={0.7}
          onPress={() => setShowTemplateModal(true)}
        >
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="3" width="7" height="7" stroke="#475569" strokeWidth="2" rx="1" />
            <Rect x="14" y="3" width="7" height="7" stroke="#475569" strokeWidth="2" rx="1" />
            <Rect x="3" y="14" width="7" height="7" stroke="#475569" strokeWidth="2" rx="1" />
            <Rect x="14" y="14" width="7" height="7" stroke="#475569" strokeWidth="2" rx="1" />
          </Svg>
        </TouchableOpacity>

        <View style={styles.tvDivider} />

        {/* Bar/Split indicator */}
        <View style={styles.tvToolBtn}>
          <View style={{ width: 14, height: 2.5, backgroundColor: '#475569', borderRadius: 1 }} />
        </View>

        <View style={{ flex: 1 }} />

        {/* Default Dropdown */}
        <TouchableOpacity
          style={styles.defaultDropdown}
          activeOpacity={0.7}
          onPress={() => setShowTemplateModal(true)}
        >
          <Text style={styles.defaultDropdownText}>Default</Text>
          <Ionicons name="chevron-down" size={14} color="#475569" />
        </TouchableOpacity>
      </View>

      {/* 3. MAIN WORKSPACE: Left Ribbon + Central Canvas + Right Price Scale */}
      <View style={styles.workspaceRow}>
        {/* LEFT DRAWING TOOLS RIBBON - Fills full height down to the bottom */}
        <View style={styles.leftToolbar}>
          <ScrollView
            style={styles.leftToolbarScroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.leftToolbarContent}
          >
            {/* 1. Cursor / Cross Tool (Click opens Cursor selection modal from user screenshot) */}
            <TouchableOpacity
              style={[
                styles.toolItem,
                activeTool === 'cursor' && styles.toolItemActive,
              ]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('cursor');
                setShowCursorModal(true);
              }}
            >
              {renderCursorIcon(
                cursorTool,
                activeTool === 'cursor' ? '#2684FF' : '#5A6E85',
                21
              )}
            </TouchableOpacity>

            {/* 2. Trend Line / Lines Tool (Click opens Lines selection modal from user screenshot) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'lines' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('lines');
                setShowLinesModal(true);
              }}
            >
              {renderLineIcon(
                lineTool,
                activeTool === 'lines' ? '#2684FF' : '#5A6E85',
                21
              )}
            </TouchableOpacity>

            {/* 3. Fib Retracement & Gann Tools (Click opens exact Fib modal from user screenshot) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'fib' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('fib');
                setShowFibModal(true);
              }}
            >
              {renderFibIcon(
                fibTool,
                activeTool === 'fib' ? '#2684FF' : '#5A6E85',
                21
              )}
            </TouchableOpacity>

            {/* 4. Geometric Shapes / Triangle */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'shape' && styles.toolItemActive]}
              onPress={() => setActiveTool('shape')}
            >
              <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                <Path d="M4 18L12 5L20 18Z" stroke="#5A6E85" strokeWidth="1.8" />
                <Circle cx="4" cy="18" r="2.2" fill="#FFFFFF" stroke="#5A6E85" strokeWidth="1.3" />
                <Circle cx="12" cy="5" r="2.2" fill="#FFFFFF" stroke="#5A6E85" strokeWidth="1.3" />
                <Circle cx="20" cy="18" r="2.2" fill="#FFFFFF" stroke="#5A6E85" strokeWidth="1.3" />
              </Svg>
            </TouchableOpacity>

            {/* 5. Gann / Projection Box */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'box' && styles.toolItemActive]}
              onPress={() => setActiveTool('box')}
            >
              <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                <Rect x="4" y="6" width="16" height="12" stroke="#5A6E85" strokeWidth="1.8" />
                <Line x1="4" y1="6" x2="20" y2="18" stroke="#5A6E85" strokeWidth="1.4" strokeDasharray="2,2" />
              </Svg>
            </TouchableOpacity>

            {/* 6. Paintbrush */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'brush' && styles.toolItemActive]}
              onPress={() => setActiveTool('brush')}
            >
              <Ionicons name="brush-outline" size={20} color="#5A6E85" />
            </TouchableOpacity>

            {/* 7. Text "T" */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'text' && styles.toolItemActive]}
              onPress={() => setActiveTool('text')}
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#5A6E85' }}>T</Text>
            </TouchableOpacity>

            {/* 8. Smiley */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'smiley' && styles.toolItemActive]}
              onPress={() => setActiveTool('smiley')}
            >
              <Ionicons name="happy-outline" size={20} color="#5A6E85" />
            </TouchableOpacity>

            {/* 9. Ruler */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'ruler' && styles.toolItemActive]}
              onPress={() => setActiveTool('ruler')}
            >
              <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                <Rect x="3" y="10" width="18" height="6" stroke="#5A6E85" strokeWidth="1.8" rx="1" />
                <Line x1="7" y1="10" x2="7" y2="13" stroke="#5A6E85" strokeWidth="1.4" />
                <Line x1="11" y1="10" x2="11" y2="14" stroke="#5A6E85" strokeWidth="1.4" />
                <Line x1="15" y1="10" x2="15" y2="13" stroke="#5A6E85" strokeWidth="1.4" />
              </Svg>
            </TouchableOpacity>

            {/* 10. Zoom In / Zoom Out Tool (Interactive!) */}
            <TouchableOpacity
              style={[styles.toolItem, visibleCount !== 32 && styles.toolItemActive]}
              onPress={handleZoomToolPress}
            >
              <Ionicons
                name={visibleCount <= 22 ? 'remove-circle-outline' : 'add-circle-outline'}
                size={20}
                color={visibleCount !== 32 ? '#2684FF' : '#5A6E85'}
              />
            </TouchableOpacity>

            {/* 11. Magnet */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'magnet' && styles.toolItemActive]}
              onPress={() => setActiveTool('magnet')}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path d="M5 4V12C5 15.866 8.134 19 12 19C15.866 19 19 15.866 19 12V4" stroke="#5A6E85" strokeWidth="2.2" strokeLinecap="round" />
                <Line x1="5" y1="8" x2="9" y2="8" stroke="#5A6E85" strokeWidth="2.2" />
                <Line x1="15" y1="8" x2="19" y2="8" stroke="#5A6E85" strokeWidth="2.2" />
              </Svg>
            </TouchableOpacity>

            {/* 12. Pencil Lock */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'drawlock' && styles.toolItemActive]}
              onPress={() => setActiveTool('drawlock')}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path d="M12 19l7-7 3 3-7 7-3-3z" stroke="#5A6E85" strokeWidth="1.8" />
                <Rect x="3" y="11" width="7" height="6" stroke="#5A6E85" strokeWidth="1.6" rx="1" />
                <Path d="M4.5 11V8.5a2 2 0 014 0V11" stroke="#5A6E85" strokeWidth="1.6" />
              </Svg>
            </TouchableOpacity>

            {/* 13. Padlock */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'lock' && styles.toolItemActive]}
              onPress={() => setActiveTool('lock')}
            >
              <Ionicons name="lock-closed-outline" size={19} color="#5A6E85" />
            </TouchableOpacity>

            {/* 14. Eye Hide */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'hide' && styles.toolItemActive]}
              onPress={() => setActiveTool('hide')}
            >
              <Ionicons name="eye-outline" size={20} color="#5A6E85" />
            </TouchableOpacity>

            {/* 15. Trash */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'trash' && styles.toolItemActive]}
              onPress={() => setActiveTool('trash')}
            >
              <Ionicons name="trash-outline" size={20} color="#5A6E85" />
            </TouchableOpacity>

            {/* 16. Layers */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'layers' && styles.toolItemActive]}
              onPress={() => setActiveTool('layers')}
            >
              <Ionicons name="layers-outline" size={20} color="#5A6E85" />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* CENTRAL CHART CANVAS - Flex 1 with smooth pan and zoom handlers */}
        <View
          style={styles.chartCanvasArea}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            if (height > 50 && (height !== chartDimensions.height || width !== chartDimensions.width)) {
              setChartDimensions({ width, height });
            }
          }}
          {...panResponder.panHandlers}
        >
          {/* Top-Left Instrument Title & Live Price */}
          <View style={styles.symbolOverlay}>
            <Text style={styles.symbolTitleText}>
              {symbol.fullName || symbol.name} · {selectedTimeframe.replace('m', '')}
            </Text>
            <Text style={styles.symbolPriceText}>
              {currentBid.toFixed(digits)}
            </Text>

            {/* OHLC tooltip on touch/crosshair */}
            {touchedCandle && (
              <View style={styles.ohlcTooltip}>
                <Text style={styles.ohlcText}>
                  {touchedCandle.time}  O:<Text style={{ fontWeight: '700' }}>{touchedCandle.o.toFixed(digits)} </Text>
                  H:<Text style={{ fontWeight: '700' }}>{touchedCandle.h.toFixed(digits)} </Text>
                  L:<Text style={{ fontWeight: '700' }}>{touchedCandle.l.toFixed(digits)} </Text>
                  C:<Text style={{ fontWeight: '700' }}>{touchedCandle.c.toFixed(digits)}</Text>
                </Text>
              </View>
            )}

            {/* History indicator if viewing past candles */}
            {clampedScroll > 0 && (
              <TouchableOpacity
                style={styles.historyTag}
                onPress={() => setScrollOffset(0)}
              >
                <Text style={styles.historyTagText}>
                  Past data ({clampedScroll} bars ago) · Tap to Jump to Live ▶
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* SVG Canvas with Grid, Session Shade, and Working Visual Modes */}
          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <LinearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#2684FF" stopOpacity="0.28" />
                <Stop offset="100%" stopColor="#2684FF" stopOpacity="0.0" />
              </LinearGradient>
            </Defs>

            {/* Session Shade (Faint salmon on the left as in screenshot) */}
            <Rect
              x={0}
              y={0}
              width={chartWidth * 0.12}
              height={chartHeight}
              fill="#FDECEC"
              opacity={0.65}
            />

            {/* Faint Horizontal Grid Lines */}
            {yTicks.map((price, idx) => {
              const y = getY(price);
              return (
                <Line
                  key={`h-grid-${idx}`}
                  x1={0}
                  y1={y}
                  x2={chartWidth}
                  y2={y}
                  stroke="#F1F4F7"
                  strokeWidth={1}
                />
              );
            })}

            {/* Faint Vertical Grid Lines */}
            {[0.2, 0.4, 0.6, 0.8].map((ratio, idx) => (
              <Line
                key={`v-grid-${idx}`}
                x1={chartWidth * ratio}
                y1={0}
                x2={chartWidth * ratio}
                y2={chartHeight}
                stroke="#F1F4F7"
                strokeWidth={1}
              />
            ))}

            {/* Horizontal Dashed Price Lines */}
            {/* Ask Line (Blue dashed) */}
            <Line
              x1={0}
              y1={getY(currentAsk)}
              x2={chartWidth}
              y2={getY(currentAsk)}
              stroke="#2684FF"
              strokeWidth={1}
              strokeDasharray="3,3"
            />
            {/* Bid Line (Red dashed) */}
            <Line
              x1={0}
              y1={getY(currentBid)}
              x2={chartWidth}
              y2={getY(currentBid)}
              stroke="#EA3943"
              strokeWidth={1}
              strokeDasharray="3,3"
            />

            {/* 1. BARS MODE */}
            {selectedChartType === 'bars' &&
              visibleCandles.map((c, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(c.h);
                const yLow = getY(c.l);
                const yOpen = getY(c.o);
                const yClose = getY(c.c);
                const color = c.isUp ? '#0088FF' : '#EA3943';
                return (
                  <G key={`bars-${idx}`}>
                    <Line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.5} />
                    <Line x1={xCenter - 4} y1={yOpen} x2={xCenter} y2={yOpen} stroke={color} strokeWidth={1.5} />
                    <Line x1={xCenter} y1={yClose} x2={xCenter + 4} y2={yClose} stroke={color} strokeWidth={1.5} />
                  </G>
                );
              })}

            {/* 2. CANDLES MODE */}
            {selectedChartType === 'candles' &&
              visibleCandles.map((candle, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(candle.h);
                const yLow = getY(candle.l);
                const yOpen = getY(candle.o);
                const yClose = getY(candle.c);
                const bodyTop = Math.min(yOpen, yClose);
                const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));
                const color = candle.isUp ? '#0088FF' : '#EA3943';
                return (
                  <G key={`candle-${idx}`}>
                    <Line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.2} />
                    <Rect
                      x={xCenter - candleBodyWidth / 2}
                      y={bodyTop}
                      width={candleBodyWidth}
                      height={bodyHeight}
                      fill={color}
                    />
                  </G>
                );
              })}

            {/* 3. HOLLOW CANDLES MODE */}
            {selectedChartType === 'hollow_candles' &&
              visibleCandles.map((candle, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(candle.h);
                const yLow = getY(candle.l);
                const yOpen = getY(candle.o);
                const yClose = getY(candle.c);
                const bodyTop = Math.min(yOpen, yClose);
                const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));
                const color = candle.isUp ? '#0088FF' : '#EA3943';
                return (
                  <G key={`hollow-${idx}`}>
                    <Line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.2} />
                    <Rect
                      x={xCenter - candleBodyWidth / 2}
                      y={bodyTop}
                      width={candleBodyWidth}
                      height={bodyHeight}
                      stroke={color}
                      strokeWidth={1.5}
                      fill={candle.isUp ? '#FFFFFF' : '#EA3943'}
                    />
                  </G>
                );
              })}

            {/* 4. VOLUME CANDLES MODE */}
            {selectedChartType === 'volume_candles' &&
              visibleCandles.map((candle, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(candle.h);
                const yLow = getY(candle.l);
                const yOpen = getY(candle.o);
                const yClose = getY(candle.c);
                const bodyTop = Math.min(yOpen, yClose);
                const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));
                const color = candle.isUp ? '#0088FF' : '#EA3943';
                const vWidth = Math.max(2.5, Math.min(candleGap * 0.9, (candle.vol / 250) * candleBodyWidth));
                return (
                  <G key={`vol-candle-${idx}`}>
                    <Line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.2} />
                    <Rect
                      x={xCenter - vWidth / 2}
                      y={bodyTop}
                      width={vWidth}
                      height={bodyHeight}
                      fill={color}
                    />
                  </G>
                );
              })}

            {/* 5. HLC BARS MODE */}
            {selectedChartType === 'hlc_bars' &&
              visibleCandles.map((c, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(c.h);
                const yLow = getY(c.l);
                const yClose = getY(c.c);
                const color = c.isUp ? '#0088FF' : '#EA3943';
                return (
                  <G key={`hlc-bar-${idx}`}>
                    <Line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.5} />
                    <Line x1={xCenter} y1={yClose} x2={xCenter + 4} y2={yClose} stroke={color} strokeWidth={1.5} />
                  </G>
                );
              })}

            {/* 6. LINE MODE */}
            {selectedChartType === 'line' && (
              <Path d={linePath} stroke="#2684FF" strokeWidth={2.2} fill="none" />
            )}

            {/* 7. LINE WITH MARKERS MODE */}
            {selectedChartType === 'line_markers' && (
              <G>
                <Path d={linePath} stroke="#2684FF" strokeWidth={2.2} fill="none" />
                {visibleCandles.map((c, idx) => (
                  <Circle
                    key={`marker-${idx}`}
                    cx={idx * candleGap + candleGap / 2}
                    cy={getY(c.c)}
                    r={3}
                    fill="#FFFFFF"
                    stroke="#2684FF"
                    strokeWidth={1.8}
                  />
                ))}
              </G>
            )}

            {/* 8. STEP LINE MODE */}
            {selectedChartType === 'step_line' && (
              <Path d={stepLinePath} stroke="#2684FF" strokeWidth={2.2} fill="none" />
            )}

            {/* 9. AREA MODE */}
            {selectedChartType === 'area' && (
              <G>
                <Path d={areaPath} fill="url(#chartGradient)" />
                <Path d={linePath} stroke="#2684FF" strokeWidth={2} fill="none" />
              </G>
            )}

            {/* 10. HLC AREA MODE */}
            {selectedChartType === 'hlc_area' && (
              <G>
                {hlcAreaBandPath ? <Path d={hlcAreaBandPath} fill="rgba(38, 132, 255, 0.12)" /> : null}
                <Path d={hlcAreaHighPath} stroke="#0088FF" strokeWidth={1.8} fill="none" />
                <Path d={hlcAreaLowPath} stroke="#EA3943" strokeWidth={1.8} fill="none" />
                <Path d={linePath} stroke="#1E293B" strokeWidth={1.6} strokeDasharray="3,3" fill="none" />
              </G>
            )}

            {/* 11. BASELINE MODE */}
            {selectedChartType === 'baseline' && (
              <G>
                {baselineUpperAreaPath ? <Path d={baselineUpperAreaPath} fill="rgba(38, 132, 255, 0.18)" /> : null}
                {baselineLowerAreaPath ? <Path d={baselineLowerAreaPath} fill="rgba(234, 57, 67, 0.18)" /> : null}
                <Line
                  x1={0}
                  y1={getY(medianPrice)}
                  x2={chartWidth}
                  y2={getY(medianPrice)}
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  strokeDasharray="4,4"
                />
                <Path d={linePath} stroke="#2684FF" strokeWidth={2} fill="none" />
              </G>
            )}

            {/* 12. COLUMNS MODE */}
            {selectedChartType === 'columns' &&
              visibleCandles.map((c, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yClose = getY(c.c);
                const colHeight = Math.max(3, chartHeight - yClose - 22);
                const color = c.isUp ? '#0088FF' : '#EA3943';
                return (
                  <Rect
                    key={`col-${idx}`}
                    x={xCenter - candleBodyWidth / 2}
                    y={yClose}
                    width={candleBodyWidth}
                    height={colHeight}
                    fill={color}
                    opacity={0.85}
                    rx={1.5}
                  />
                );
              })}

            {/* 13. HIGH-LOW MODE */}
            {selectedChartType === 'high_low' &&
              visibleCandles.map((c, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(c.h);
                const yLow = getY(c.l);
                const barHeight = Math.max(4, yLow - yHigh);
                const color = c.isUp ? '#0088FF' : '#EA3943';
                return (
                  <Rect
                    key={`hl-${idx}`}
                    x={xCenter - candleBodyWidth / 2}
                    y={yHigh}
                    width={candleBodyWidth}
                    height={barHeight}
                    stroke={color}
                    strokeWidth={1.6}
                    fill={color}
                    opacity={0.3}
                    rx={2.5}
                  />
                );
              })}

            {/* 14. HEIKIN ASHI MODE */}
            {selectedChartType === 'heikin_ashi' &&
              heikinAshiSeries.map((candle, idx) => {
                const xCenter = idx * candleGap + candleGap / 2;
                const yHigh = getY(candle.h);
                const yLow = getY(candle.l);
                const yOpen = getY(candle.o);
                const yClose = getY(candle.c);
                const bodyTop = Math.min(yOpen, yClose);
                const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));
                const color = candle.isUp ? '#0088FF' : '#EA3943';
                return (
                  <G key={`ha-candle-${idx}`}>
                    <Line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.2} />
                    <Rect
                      x={xCenter - candleBodyWidth / 2}
                      y={bodyTop}
                      width={candleBodyWidth}
                      height={bodyHeight}
                      fill={color}
                    />
                  </G>
                );
              })}

            {/* 15. RENKO MODE */}
            {selectedChartType === 'renko' &&
              renkoBricks.map((b, idx) => {
                const color = b.isUp ? '#0088FF' : '#EA3943';
                return (
                  <Rect
                    key={`renko-${idx}`}
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth={1}
                    rx={1.5}
                  />
                );
              })}

            {/* 16. LINE BREAK MODE */}
            {selectedChartType === 'line_break' &&
              lineBreakBlocks.map((b, idx) => {
                const color = b.isUp ? '#0088FF' : '#EA3943';
                return (
                  <Rect
                    key={`linebreak-${idx}`}
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    stroke={color}
                    strokeWidth={1.6}
                    fill={b.isUp ? '#FFFFFF' : '#EA3943'}
                    rx={1}
                  />
                );
              })}

            {/* 17. KAGI MODE */}
            {selectedChartType === 'kagi' && (
              <Path d={stepLinePath} stroke="#0088FF" strokeWidth={3} fill="none" />
            )}

            {/* 18. POINT & FIGURE MODE */}
            {selectedChartType === 'point_figure' &&
              pnfColumns.map((col, cIdx) => (
                <G key={`pnf-col-${cIdx}`}>
                  {col.items.map((pt, rIdx) => {
                    const color = col.isUp ? '#0088FF' : '#EA3943';
                    return col.isUp ? (
                      <SvgText
                        key={`pnf-${cIdx}-${rIdx}`}
                        x={col.x}
                        y={pt.y + 4.5}
                        fill={color}
                        fontSize={13}
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        ✕
                      </SvgText>
                    ) : (
                      <Circle
                        key={`pnf-${cIdx}-${rIdx}`}
                        cx={col.x}
                        cy={pt.y}
                        r={5.5}
                        stroke={color}
                        strokeWidth={2}
                        fill="none"
                      />
                    );
                  })}
                </G>
              ))}

            {/* Interactive Cursor according to selected cursorTool (Cross, Dot, Arrow, Demonstration, Eraser) */}
            {crosshairPos && (
              <G>
                {/* 1. CROSS: Full dashed crosshair */}
                {cursorTool === 'cross' && (
                  <>
                    <Line
                      x1={crosshairPos.x}
                      y1={0}
                      x2={crosshairPos.x}
                      y2={chartHeight}
                      stroke="#475569"
                      strokeWidth={1}
                      strokeDasharray="3,3"
                    />
                    <Line
                      x1={0}
                      y1={crosshairPos.y}
                      x2={chartWidth}
                      y2={crosshairPos.y}
                      stroke="#475569"
                      strokeWidth={1}
                      strokeDasharray="3,3"
                    />
                    <Circle
                      cx={crosshairPos.x}
                      cy={crosshairPos.y}
                      r={3.5}
                      fill="#2684FF"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  </>
                )}

                {/* 2. DOT: Sleek glowing dot cursor without full cross lines */}
                {cursorTool === 'dot' && (
                  <>
                    <Circle
                      cx={crosshairPos.x}
                      cy={crosshairPos.y}
                      r={10}
                      fill="rgba(38, 132, 255, 0.22)"
                    />
                    <Circle
                      cx={crosshairPos.x}
                      cy={crosshairPos.y}
                      r={4.8}
                      fill="#2684FF"
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                  </>
                )}

                {/* 3. ARROW: Pointer arrow cursor */}
                {cursorTool === 'arrow' && (
                  <G transform={`translate(${crosshairPos.x}, ${crosshairPos.y})`}>
                    <Path
                      d="M0 0L12 11L7.5 12L10.5 18L8 19L5 13L0 17V0Z"
                      fill="#1E293B"
                      stroke="#FFFFFF"
                      strokeWidth={1.4}
                    />
                  </G>
                )}

                {/* 4. DEMONSTRATION: Presentation target radar & pointer */}
                {cursorTool === 'demonstration' && (
                  <>
                    <Circle
                      cx={crosshairPos.x}
                      cy={crosshairPos.y}
                      r={18}
                      stroke="#2684FF"
                      strokeWidth={1.8}
                      fill="rgba(38, 132, 255, 0.15)"
                    />
                    <Circle
                      cx={crosshairPos.x}
                      cy={crosshairPos.y}
                      r={9}
                      stroke="#2684FF"
                      strokeWidth={1.5}
                      fill="rgba(38, 132, 255, 0.3)"
                    />
                    <Circle
                      cx={crosshairPos.x}
                      cy={crosshairPos.y}
                      r={3.5}
                      fill="#2684FF"
                    />
                  </>
                )}

                {/* 5. ERASER: Eraser icon with dashed circle */}
                {cursorTool === 'eraser' && (
                  <G transform={`translate(${crosshairPos.x - 12}, ${crosshairPos.y - 12})`}>
                    <Circle
                      cx={12}
                      cy={12}
                      r={15}
                      stroke="#EA3943"
                      strokeWidth={1.5}
                      strokeDasharray="3,3"
                      fill="rgba(234, 57, 67, 0.12)"
                    />
                    <Path
                      d="M17 12L12 17H6.5L2.5 13L10 5.5L17 12Z"
                      stroke="#EA3943"
                      strokeWidth={1.6}
                      fill="#FFFFFF"
                    />
                  </G>
                )}
              </G>
            )}

            {/* REAL WORKING LINES & CHANNELS & PITCHFORKS OVERLAY */}
            {defaultLinePoints && (
              <G>
                {/* 1. Trend Line */}
                {lineTool === 'trend_line' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x1}
                      cy={defaultLinePoints.y1}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x2}
                      cy={defaultLinePoints.y2}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 2. Ray */}
                {lineTool === 'ray' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth}
                      y2={
                        defaultLinePoints.y1 +
                        ((defaultLinePoints.y2 - defaultLinePoints.y1) /
                          (defaultLinePoints.x2 - defaultLinePoints.x1 || 1)) *
                          (chartWidth - defaultLinePoints.x1)
                      }
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x1}
                      cy={defaultLinePoints.y1}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 3. Info Line */}
                {lineTool === 'info_line' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x1}
                      cy={defaultLinePoints.y1}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x2}
                      cy={defaultLinePoints.y2}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Rect
                      x={(defaultLinePoints.x1 + defaultLinePoints.x2) / 2 - 42}
                      y={(defaultLinePoints.y1 + defaultLinePoints.y2) / 2 + 10}
                      width={84}
                      height={20}
                      rx={4}
                      fill="#1E293B"
                    />
                    <SvgText
                      x={(defaultLinePoints.x1 + defaultLinePoints.x2) / 2}
                      y={(defaultLinePoints.y1 + defaultLinePoints.y2) / 2 + 24}
                      fill="#FFFFFF"
                      fontSize={10}
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      Δ +0.28 · 31.4°
                    </SvgText>
                  </G>
                )}

                {/* 4. Extended Line */}
                {lineTool === 'extended_line' && (
                  <Line
                    x1={0}
                    y1={
                      defaultLinePoints.y1 -
                      ((defaultLinePoints.y2 - defaultLinePoints.y1) /
                        (defaultLinePoints.x2 - defaultLinePoints.x1 || 1)) *
                        defaultLinePoints.x1
                    }
                    x2={chartWidth}
                    y2={
                      defaultLinePoints.y1 +
                      ((defaultLinePoints.y2 - defaultLinePoints.y1) /
                        (defaultLinePoints.x2 - defaultLinePoints.x1 || 1)) *
                        (chartWidth - defaultLinePoints.x1)
                    }
                    stroke="#2684FF"
                    strokeWidth={2}
                  />
                )}

                {/* 5. Trend Angle */}
                {lineTool === 'trend_angle' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={defaultLinePoints.x2 + 35}
                      y2={defaultLinePoints.y1}
                      stroke="#64748B"
                      strokeWidth={1.5}
                      strokeDasharray="3,3"
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <SvgText
                      x={defaultLinePoints.x1 + 35}
                      y={defaultLinePoints.y1 - 8}
                      fill="#2684FF"
                      fontSize={11}
                      fontWeight="bold"
                    >
                      31.4°
                    </SvgText>
                  </G>
                )}

                {/* 6. Horizontal Line */}
                {lineTool === 'horizontal_line' && (
                  <G>
                    <Line
                      x1={0}
                      y1={defaultLinePoints.y2}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={chartWidth * 0.45}
                      cy={defaultLinePoints.y2}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 7. Horizontal Ray */}
                {lineTool === 'horizontal_ray' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y2}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x1}
                      cy={defaultLinePoints.y2}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 8. Vertical Line */}
                {lineTool === 'vertical_line' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x2}
                      y1={0}
                      x2={defaultLinePoints.x2}
                      y2={chartHeight}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Circle
                      cx={defaultLinePoints.x2}
                      cy={chartHeight * 0.45}
                      r={4.5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 9. Cross Line */}
                {lineTool === 'cross_line' && (
                  <G>
                    <Line
                      x1={0}
                      y1={defaultLinePoints.y2}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={1.8}
                    />
                    <Line
                      x1={defaultLinePoints.x2}
                      y1={0}
                      x2={defaultLinePoints.x2}
                      y2={chartHeight}
                      stroke="#2684FF"
                      strokeWidth={1.8}
                    />
                    <Circle
                      cx={defaultLinePoints.x2}
                      cy={defaultLinePoints.y2}
                      r={5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 10. Parallel Channel / Regression Trend */}
                {(lineTool === 'parallel_channel' || lineTool === 'regression_trend') && (
                  <G>
                    <Path
                      d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y1} L ${defaultLinePoints.x2} ${defaultLinePoints.y2} L ${defaultLinePoints.x2} ${defaultLinePoints.y2 - 35} L ${defaultLinePoints.x1} ${defaultLinePoints.y1 - 35} Z`}
                      fill="rgba(38, 132, 255, 0.12)"
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1 - 35}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2 - 35}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1 - 17.5}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2 - 17.5}
                      stroke="#2684FF"
                      strokeWidth={1.2}
                      strokeDasharray="4,4"
                    />
                  </G>
                )}

                {/* 11. Flat Channel / Disjoint Channel */}
                {(lineTool === 'flat_channel' || lineTool === 'disjoint_channel') && (
                  <G>
                    <Line
                      x1={0}
                      y1={defaultLinePoints.y2 - 30}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2 - 30}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y2}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}

                {/* 12. Pitchfork (Andrews Pitchfork) */}
                {(lineTool === 'pitchfork' ||
                  lineTool === 'schiff_pitchfork' ||
                  lineTool === 'mod_schiff_pitchfork' ||
                  lineTool === 'inside_pitchfork') && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2 - 15}
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                    <Line
                      x1={defaultLinePoints.x1 + 30}
                      y1={defaultLinePoints.y1 - 35}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2 - 50}
                      stroke="#0088FF"
                      strokeWidth={1.8}
                    />
                    <Line
                      x1={defaultLinePoints.x1 + 30}
                      y1={defaultLinePoints.y1 + 35}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2 + 20}
                      stroke="#0088FF"
                      strokeWidth={1.8}
                    />
                    <Circle
                      cx={defaultLinePoints.x1}
                      cy={defaultLinePoints.y1}
                      r={5}
                      fill="#FFFFFF"
                      stroke="#2684FF"
                      strokeWidth={2}
                    />
                  </G>
                )}
              </G>
            )}
          </Svg>
        </View>

        {/* RIGHT Y-AXIS PRICE SCALE */}
        <View style={styles.rightPriceAxis}>
          {yTicks.map((price, idx) => {
            const y = getY(price);
            if (y < 10 || y > chartHeight - 10) return null;
            return (
              <View
                key={`y-tick-${idx}`}
                style={[styles.axisPriceTick, { top: y - 6 }]}
              >
                <Text style={styles.axisPriceText}>{price.toFixed(digits)}</Text>
              </View>
            );
          })}

          {/* Ask Badge (Blue Outline Box on right scale) */}
          <View
            style={[
              styles.askBadge,
              { top: Math.max(10, Math.min(chartHeight - 22, getY(currentAsk) - 9)) },
            ]}
          >
            <Text style={styles.askBadgeText}>{currentAsk.toFixed(digits)}</Text>
          </View>

          {/* Bid Badge (Red Solid Box on right scale) */}
          <View
            style={[
              styles.bidBadge,
              { top: Math.max(10, Math.min(chartHeight - 22, getY(currentBid) - 9)) },
            ]}
          >
            <Text style={styles.bidBadgeText}>{currentBid.toFixed(digits)}</Text>
          </View>

          {/* Crosshair Touched Price Tag on right scale */}
          {touchedPrice !== null && crosshairPos && (
            <View
              style={[
                styles.crosshairPriceBadge,
                { top: Math.max(4, Math.min(chartHeight - 20, crosshairPos.y - 8)) },
              ]}
            >
              <Text style={styles.crosshairPriceBadgeText}>
                {touchedPrice.toFixed(digits)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* 4. X-AXIS TIME SCALE */}
      <View style={styles.timeAxisRow}>
        <View style={styles.timeAxisLeftSpacer} />
        <View style={styles.timeLabelsBox}>
          {xTimeTicks.map((tick, i) => (
            <Text key={`x-time-${i}`} style={styles.timeLabel}>
              {tick}
            </Text>
          ))}
        </View>
        <View style={styles.timeAxisGear}>
          <Ionicons name="settings-outline" size={13} color="#8F9CA9" />
        </View>
      </View>

      {/* 5. CHART FOOTER BAR: Date Range ⌄, UTC Clock, % log auto */}
      <View style={styles.chartFooterBar}>
        {/* Date Range ⌄ */}
        <TouchableOpacity style={styles.dateRangeBtn} activeOpacity={0.7}>
          <Text style={styles.dateRangeText}>Date Range</Text>
          <Ionicons name="chevron-down" size={13} color="#475569" />
        </TouchableOpacity>

        {/* Live UTC Clock */}
        <Text style={styles.utcClockText}>{utcTime || '09:29:35 UTC'}</Text>

        {/* % log auto (auto button resets scroll back to live current candle & resets zoom!) */}
        <View style={styles.scaleControlsRow}>
          <TouchableOpacity style={styles.scaleItem}>
            <Text style={styles.scaleItemText}>%</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.scaleItem}>
            <Text style={styles.scaleItemText}>log</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.autoPill}
            activeOpacity={0.8}
            onPress={() => {
              setScrollOffset(0);
              setVisibleCount(32);
            }}
          >
            <Text style={styles.autoPillText}>auto</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 6. BOTTOM TRADING CONTROLS (Sell / Lots / Buy) */}
      <View style={styles.bottomTradingBar}>
        <View style={styles.buttonsRow}>
          {/* SELL BUTTON */}
          <TouchableOpacity
            style={styles.sellBtn}
            activeOpacity={0.85}
            onPress={() => handleOrderPress('SELL')}
          >
            <Text style={styles.actionBtnLabel}>Sell</Text>
            <Text style={styles.actionBtnPrice}>{currentBid.toFixed(digits)}</Text>
          </TouchableOpacity>

          {/* LOTS COUNTER */}
          <View style={styles.lotsBox}>
            <TouchableOpacity
              style={styles.lotStepBtn}
              activeOpacity={0.6}
              onPress={() => handleLotChange(-0.01)}
            >
              <Text style={styles.lotStepBtnText}>−</Text>
            </TouchableOpacity>

            <View style={styles.lotCenterCol}>
              <Text style={styles.lotSubLabel}>Lots</Text>
              <Text style={styles.lotMainVal}>{lots.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={styles.lotStepBtn}
              activeOpacity={0.6}
              onPress={() => handleLotChange(0.01)}
            >
              <Text style={styles.lotStepBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* BUY BUTTON */}
          <TouchableOpacity
            style={styles.buyBtn}
            activeOpacity={0.85}
            onPress={() => handleOrderPress('BUY')}
          >
            <Text style={styles.actionBtnLabel}>Buy</Text>
            <Text style={styles.actionBtnPrice}>{buyButtonPrice.toFixed(digits)}</Text>
          </TouchableOpacity>
        </View>

        {/* BOTTOM METRICS ROW: Spread | Fees | Margin  (i) */}
        <View style={styles.metricsFooterRow}>
          <Text style={styles.metricsFooterText}>
            Spread: {spreadValue.toFixed(digits)} | Fees: ~ {calculatedFee} USD | Margin: {calculatedMargin} USD (1:200)
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() =>
              Alert.alert(
                'Trading Information',
                `Instrument: ${symbol.fullName || symbol.name}\nSpread: ${spreadValue.toFixed(digits)}\nLeverage: 1:200\nContract Size: ${symbol.contractSize ?? 5000}\nLot Size: ${lots}`
              )
            }
          >
            <Ionicons name="information-circle-outline" size={17} color="#8F9CA9" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Floating Order Notification Banner */}
      {orderNotification && (
        <View style={styles.notificationToast}>
          <Ionicons name="checkmark-circle" size={18} color="#10B981" />
          <Text style={styles.notificationText}>{orderNotification}</Text>
        </View>
      )}

      {/* ========================================================= */}
      {/* EXACT CHART TYPES MODAL                                   */}
      {/* ========================================================= */}
      {showTypeModal && (
        <View style={styles.chartTypePopupOverlay}>
          <TouchableOpacity
            style={styles.popupBackdrop}
            activeOpacity={1}
            onPress={() => setShowTypeModal(false)}
          />
          <View style={styles.chartTypePopupCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 4 }}
            >
              {ALL_CHART_TYPES.map((ct, idx) => {
                const isSelected = selectedChartType === ct.id;
                const nextItem = ALL_CHART_TYPES[idx + 1];
                const isEndOfGroup = nextItem && nextItem.group !== ct.group;

                return (
                  <React.Fragment key={ct.id}>
                    <TouchableOpacity
                      style={[
                        styles.chartTypeRow,
                        isSelected && styles.chartTypeRowSelected,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedChartType(ct.id);
                        setShowTypeModal(false);
                      }}
                    >
                      <View style={styles.chartTypeIconBox}>
                        {renderChartIcon(ct.id, isSelected ? '#FFFFFF' : '#334155', 20)}
                      </View>
                      <Text
                        style={[
                          styles.chartTypeName,
                          isSelected && styles.chartTypeNameSelected,
                        ]}
                      >
                        {ct.name}
                      </Text>
                      {!isSelected && (
                        <TouchableOpacity
                          style={styles.starBtn}
                          activeOpacity={0.6}
                          onPress={(e) => toggleFavorite(ct.id, e)}
                        >
                          <Ionicons
                            name={favorites.includes(ct.id) ? 'star' : 'star-outline'}
                            size={18}
                            color={favorites.includes(ct.id) ? '#F59E0B' : '#94A3B8'}
                          />
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                    {isEndOfGroup && <View style={styles.chartTypeDivider} />}
                  </React.Fragment>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}

      {/* ========================================================= */}
      {/* EXACT CURSOR TOOLS MODAL MATCHING USER SCREENSHOT         */}
      {/* ========================================================= */}
      <Modal visible={showCursorModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowCursorModal(false)}
          />
          <View style={styles.cursorBottomSheet}>
            <View style={styles.cursorSheetContent}>
              {ALL_CURSOR_TOOLS.map(ct => {
                const isSelected = cursorTool === ct.id;
                const isFavorited = cursorFavorites.includes(ct.id);

                return (
                  <React.Fragment key={ct.id}>
                    {ct.hasDivider && <View style={styles.cursorSheetDivider} />}
                    <TouchableOpacity
                      style={[
                        styles.cursorOptionRow,
                        isSelected && styles.cursorOptionRowSelected,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => {
                        setCursorTool(ct.id);
                        setActiveTool('cursor');
                        setShowCursorModal(false);
                      }}
                    >
                      <View style={styles.cursorIconBox}>
                        {renderCursorIcon(ct.id, isSelected ? '#FFFFFF' : '#1E293B', 22)}
                      </View>
                      <Text
                        style={[
                          styles.cursorOptionLabel,
                          isSelected && styles.cursorOptionLabelSelected,
                        ]}
                      >
                        {ct.name}
                      </Text>
                      {!isSelected && (
                        <TouchableOpacity
                          style={styles.starBtn}
                          activeOpacity={0.6}
                          onPress={(e) => toggleCursorFavorite(ct.id, e)}
                        >
                          <Ionicons
                            name={isFavorited ? 'star' : 'star-outline'}
                            size={18}
                            color={isFavorited ? '#F59E0B' : '#94A3B8'}
                          />
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                  </React.Fragment>
                );
              })}

              {/* Bottom Notice matching screenshot: 'Placing new orders on BTC/JPY is currently disabled' */}
              <Text style={styles.cursorFooterNotice}>
                Placing new orders on {symbol.name} is currently disabled
              </Text>

              {/* Bottom Navigation Indicator Bar */}
              <View style={styles.bottomHomeBar} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* EXACT LINES & CHANNELS & PITCHFORKS MODAL (USER SCREENSHOT) */}
      {/* ========================================================= */}
      <Modal visible={showLinesModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowLinesModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {(['LINES', 'CHANNELS', 'PITCHFORKS'] as const).map((cat, catIdx) => {
                const itemsInCat = ALL_LINE_TOOLS.filter(t => t.category === cat);
                return (
                  <View key={cat}>
                    {catIdx > 0 && <View style={styles.linesCategoryDivider} />}
                    <Text style={styles.linesCategoryHeader}>{cat}</Text>
                    {itemsInCat.map(lt => {
                      const isSelected = lineTool === lt.id;
                      const isFavorited = lineFavorites.includes(lt.id);
                      return (
                        <TouchableOpacity
                          key={lt.id}
                          style={[
                            styles.lineOptionRow,
                            isSelected && styles.lineOptionRowSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setLineTool(lt.id);
                            setActiveTool('lines');
                            setShowLinesModal(false);
                          }}
                        >
                          <View style={styles.lineIconBox}>
                            {renderLineIcon(lt.id, isSelected ? '#FFFFFF' : '#1E293B', 22)}
                          </View>
                          <Text
                            style={[
                              styles.lineOptionLabel,
                              isSelected && styles.lineOptionLabelSelected,
                            ]}
                          >
                            {lt.name}
                          </Text>
                          {!isSelected && (
                            <TouchableOpacity
                              style={styles.starBtn}
                              activeOpacity={0.6}
                              onPress={(e) => toggleLineFavorite(lt.id, e)}
                            >
                              <Ionicons
                                name={isFavorited ? 'star' : 'star-outline'}
                                size={18}
                                color={isFavorited ? '#F59E0B' : '#94A3B8'}
                              />
                            </TouchableOpacity>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                );
              })}

              {/* Bottom Notice matching screenshot */}
              <Text style={styles.cursorFooterNotice}>
                Placing new orders on {symbol.name} is currently disabled
              </Text>

              {/* Bottom Navigation Indicator Bar */}
              <View style={styles.bottomHomeBar} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* EXACT TIMEFRAME MODAL MATCHING USER SCREENSHOT            */}
      {/* ========================================================= */}
      <Modal visible={showTfModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowTfModal(false)} />
          <View style={styles.tfBottomSheet}>
            {/* Top center pill handle matching screenshot */}
            <View style={styles.tfSheetHandle} />

            {/* Title: 'Time frame' exactly matching screenshot */}
            <Text style={styles.tfSheetTitle}>Time frame</Text>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {ALL_TIMEFRAMES.map(tf => {
                const isSelected = selectedTimeframe === tf.id;
                return (
                  <TouchableOpacity
                    key={tf.id}
                    style={styles.tfOptionRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      setSelectedTimeframe(tf.id);
                      setShowTfModal(false);
                      // Reset to live position when switching timeframe
                      setScrollOffset(0);
                    }}
                  >
                    {/* Timeframe Full Name (e.g. 1 minute, 1 hour, etc.) */}
                    <Text style={styles.tfOptionLabel}>{tf.label}</Text>

                    {/* Black clean checkmark on the right matching screenshot */}
                    {isSelected && (
                      <Ionicons name="checkmark" size={20} color="#111624" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: Indicators (fx) */}
      <Modal visible={showIndicatorsModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowIndicatorsModal(false)} />
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Indicators</Text>
            <ScrollView>
              {INDICATORS.map(ind => {
                const isSelected = selectedIndicators.includes(ind);
                return (
                  <TouchableOpacity
                    key={ind}
                    style={styles.sheetOptionRow}
                    onPress={() => {
                      if (isSelected) {
                        setSelectedIndicators(selectedIndicators.filter(i => i !== ind));
                      } else {
                        setSelectedIndicators([...selectedIndicators, ind]);
                      }
                    }}
                  >
                    <Text style={[styles.sheetOptionText, isSelected && styles.sheetOptionTextActive]}>
                      {ind}
                    </Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={20} color="#2684FF" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: Templates */}
      <Modal visible={showTemplateModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowTemplateModal(false)} />
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Chart Templates</Text>
            {['Default', 'Exness Scalping', 'Swing Trader', 'Volume Profile', 'Support & Resistance'].map(tpl => (
              <TouchableOpacity
                key={tpl}
                style={styles.sheetOptionRow}
                onPress={() => setShowTemplateModal(false)}
              >
                <Text style={styles.sheetOptionText}>{tpl}</Text>
                {tpl === 'Default' && <Ionicons name="checkmark" size={20} color="#2684FF" />}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },

  // 1. TOP HEADER
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
  },
  oneClickToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#64748B',
    borderRadius: 20,
    paddingVertical: 3,
    paddingLeft: 4,
    paddingRight: 10,
    gap: 5,
  },
  oneClickToggleActive: {
    backgroundColor: '#2684FF',
  },
  lightningCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightningCircleActive: {
    backgroundColor: '#1E40AF',
  },
  oneClickText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  oneClickTextActive: {
    color: '#FFFFFF',
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
  },
  accountPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111624',
  },
  gearBtn: {
    padding: 6,
  },

  // 2. TRADINGVIEW TOOLBAR
  tvToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F0F2F5',
    paddingHorizontal: 10,
  },
  collapseBtn: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  collapseIconBox: {
    width: 22,
    height: 22,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tvDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },
  tvToolBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tvToolBtnActive: {
    backgroundColor: '#EBF4FF',
    borderRadius: 4,
  },
  tvToolTextBold: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  fxText: {
    fontSize: 15,
    fontStyle: 'italic',
    fontWeight: '700',
    color: '#475569',
  },
  defaultDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 4,
  },
  defaultDropdownText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },

  // 3. WORKSPACE: LEFT RIBBON + CANVAS + RIGHT AXIS
  workspaceRow: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
  },
  leftToolbar: {
    width: 42,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#F0F2F5',
  },
  leftToolbarScroll: {
    flex: 1,
  },
  leftToolbarContent: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingBottom: 28,
    gap: 6,
  },
  toolItem: {
    width: 33,
    height: 33,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolItemActive: {
    backgroundColor: '#EBF4FF',
  },
  chartCanvasArea: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#FFFFFF',
  },
  symbolOverlay: {
    position: 'absolute',
    top: 14,
    left: 12,
    zIndex: 10,
  },
  symbolTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E222D',
  },
  symbolPriceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2684FF',
    marginTop: 2,
  },
  ohlcTooltip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  ohlcText: {
    fontSize: 10,
    color: '#475569',
  },
  historyTag: {
    backgroundColor: '#1E293B',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  historyTagText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#38BDF8',
  },
  rightPriceAxis: {
    width: 54,
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderLeftColor: '#F0F2F5',
  },
  axisPriceTick: {
    position: 'absolute',
    right: 4,
  },
  axisPriceText: {
    fontSize: 10,
    color: '#8F9CA9',
    fontWeight: '500',
  },
  askBadge: {
    position: 'absolute',
    right: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#2684FF',
    borderRadius: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  askBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2684FF',
  },
  bidBadge: {
    position: 'absolute',
    right: 1,
    backgroundColor: '#EA3943',
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1.5,
  },
  bidBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  crosshairPriceBadge: {
    position: 'absolute',
    right: 1,
    backgroundColor: '#1E293B',
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1.5,
  },
  crosshairPriceBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // 4. TIME AXIS
  timeAxisRow: {
    flexDirection: 'row',
    height: 22,
    borderTopWidth: 1,
    borderColor: '#F0F2F5',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  timeAxisLeftSpacer: {
    width: 42,
    borderRightWidth: 1,
    borderRightColor: '#F0F2F5',
    height: '100%',
  },
  timeLabelsBox: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  timeLabel: {
    fontSize: 10,
    color: '#8F9CA9',
    fontWeight: '500',
  },
  timeAxisGear: {
    width: 54,
    alignItems: 'flex-end',
    paddingRight: 6,
  },

  // 5. CHART FOOTER BAR
  chartFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderColor: '#F0F2F5',
    backgroundColor: '#FFFFFF',
  },
  dateRangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateRangeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  utcClockText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  scaleControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scaleItem: {
    paddingHorizontal: 2,
  },
  scaleItemText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  autoPill: {
    backgroundColor: '#EBF4FF',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
  },
  autoPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2684FF',
  },

  // 6. BOTTOM TRADING CONTROLS
  bottomTradingBar: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E8ECF0',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sellBtn: {
    flex: 1,
    backgroundColor: '#EA3943',
    borderRadius: 7,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBtn: {
    flex: 1,
    backgroundColor: '#2684FF',
    borderRadius: 7,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FFFFFF',
    opacity: 0.95,
  },
  actionBtnPrice: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  lotsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 4,
    paddingVertical: 2,
    minWidth: 105,
    justifyContent: 'space-between',
  },
  lotStepBtn: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotStepBtnText: {
    fontSize: 19,
    fontWeight: '600',
    color: '#475569',
  },
  lotCenterCol: {
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  lotSubLabel: {
    fontSize: 9,
    color: '#8F9CA9',
    fontWeight: '600',
  },
  lotMainVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#111624',
  },
  metricsFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    paddingHorizontal: 2,
  },
  metricsFooterText: {
    fontSize: 10.5,
    color: '#8F9CA9',
    fontWeight: '500',
  },

  // Notification Toast
  notificationToast: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 100,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  notificationText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  // Chart Type Popup Overlay
  chartTypePopupOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 78,
    zIndex: 999,
  },
  popupBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
  },
  chartTypePopupCard: {
    position: 'absolute',
    top: 136,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 10,
  },
  chartTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 47,
    paddingHorizontal: 16,
  },
  chartTypeRowSelected: {
    backgroundColor: '#1677FF',
  },
  chartTypeIconBox: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  chartTypeName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#1E293B',
  },
  chartTypeNameSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  starBtn: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartTypeDivider: {
    height: 1,
    backgroundColor: '#EEF2F6',
    marginVertical: 1,
  },

  // ========================================================
  // EXACT TIMEFRAME BOTTOM SHEET MATCHING USER SCREENSHOT
  // ========================================================
  tfBottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '72%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 10,
  },
  tfSheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 16,
  },
  tfSheetTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#111624',
    marginBottom: 14,
  },
  tfOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  tfOptionLabel: {
    fontSize: 15.5,
    color: '#1E293B',
    fontWeight: '500',
  },

  // Generic Bottom Sheet Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 18,
    paddingBottom: 28,
    maxHeight: '60%',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111624',
    marginBottom: 12,
  },
  sheetOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F4F7',
  },
  sheetOptionText: {
    fontSize: 14.5,
    color: '#334155',
    fontWeight: '500',
  },
  sheetOptionTextActive: {
    color: '#2684FF',
    fontWeight: '700',
  },

  // Cursor Bottom Sheet matching user screenshot
  cursorBottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
    paddingBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 10,
  },
  cursorSheetContent: {
    paddingBottom: 4,
  },
  cursorOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 16,
  },
  cursorOptionRowSelected: {
    backgroundColor: '#1677FF',
  },
  cursorIconBox: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cursorOptionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#111624',
  },
  cursorOptionLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  cursorSheetDivider: {
    height: 1,
    backgroundColor: '#F1F4F8',
    marginVertical: 4,
  },
  cursorFooterNotice: {
    fontSize: 12,
    color: '#94A3B8',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  bottomHomeBar: {
    width: 120,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1E293B',
    alignSelf: 'center',
    marginBottom: 6,
  },

  // Lines Bottom Sheet matching user screenshot
  linesBottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
    maxHeight: '75%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 10,
  },
  linesCategoryHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  linesCategoryDivider: {
    height: 1,
    backgroundColor: '#F1F4F8',
    marginVertical: 6,
  },
  lineOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 16,
  },
  lineOptionRowSelected: {
    backgroundColor: '#1677FF',
  },
  lineIconBox: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  lineOptionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#111624',
  },
  lineOptionLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
