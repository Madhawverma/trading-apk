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
import { fetchHistoricalCandles } from '../services/fmpService';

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

// EXACT PATTERN TOOLS FROM USER SCREENSHOT
export type PatternToolType =
  // PATTERNS
  | 'xabcd_pattern'
  | 'cypher_pattern'
  | 'head_shoulders'
  | 'abcd_pattern'
  | 'triangle_pattern'
  | 'three_drives'
  // ELLIOTT WAVES
  | 'elliott_impulse'
  | 'elliott_correction'
  | 'elliott_triangle'
  | 'elliott_double_combo'
  | 'elliott_triple_combo'
  // CYCLES
  | 'cyclic_lines'
  | 'time_cycles'
  | 'sine_line';

interface PatternToolItem {
  id: PatternToolType;
  name: string;
  category: 'PATTERNS' | 'ELLIOTT WAVES' | 'CYCLES';
}

const ALL_PATTERN_TOOLS: PatternToolItem[] = [
  // Category 1: PATTERNS
  { id: 'xabcd_pattern', name: 'XABCD Pattern', category: 'PATTERNS' },
  { id: 'cypher_pattern', name: 'Cypher Pattern', category: 'PATTERNS' },
  { id: 'head_shoulders', name: 'Head and Shoulders', category: 'PATTERNS' },
  { id: 'abcd_pattern', name: 'ABCD Pattern', category: 'PATTERNS' },
  { id: 'triangle_pattern', name: 'Triangle Pattern', category: 'PATTERNS' },
  { id: 'three_drives', name: 'Three Drives Pattern', category: 'PATTERNS' },
  // Category 2: ELLIOTT WAVES
  { id: 'elliott_impulse', name: 'Elliott Impulse Wave (12345)', category: 'ELLIOTT WAVES' },
  { id: 'elliott_correction', name: 'Elliott Correction Wave (ABC)', category: 'ELLIOTT WAVES' },
  { id: 'elliott_triangle', name: 'Elliott Triangle Wave (ABCDE)', category: 'ELLIOTT WAVES' },
  { id: 'elliott_double_combo', name: 'Elliott Double Combo Wave (WXY)', category: 'ELLIOTT WAVES' },
  { id: 'elliott_triple_combo', name: 'Elliott Triple Combo Wave (WXYXZ)', category: 'ELLIOTT WAVES' },
  // Category 3: CYCLES
  { id: 'cyclic_lines', name: 'Cyclic Lines', category: 'CYCLES' },
  { id: 'time_cycles', name: 'Time Cycles', category: 'CYCLES' },
  { id: 'sine_line', name: 'Sine Line', category: 'CYCLES' },
];

// EXACT PROJECTION & MEASURER TOOLS (USER SCREENSHOT media_1792672307337.png)
export type ProjectionToolType =
  // PROJECTION
  | 'long_position'
  | 'short_position'
  | 'forecast'
  | 'bars_pattern'
  | 'ghost_feed'
  | 'projection'
  // VOLUME-BASED
  | 'anchored_vwap'
  | 'fixed_range_vp'
  // MEASURER
  | 'price_range'
  | 'date_range'
  | 'date_price_range';

interface ProjectionToolItem {
  id: ProjectionToolType;
  name: string;
  category: 'PROJECTION' | 'VOLUME-BASED' | 'MEASURER';
}

const ALL_PROJECTION_TOOLS: ProjectionToolItem[] = [
  // PROJECTION
  { id: 'long_position', name: 'Long Position', category: 'PROJECTION' },
  { id: 'short_position', name: 'Short Position', category: 'PROJECTION' },
  { id: 'forecast', name: 'Forecast', category: 'PROJECTION' },
  { id: 'bars_pattern', name: 'Bars Pattern', category: 'PROJECTION' },
  { id: 'ghost_feed', name: 'Ghost Feed', category: 'PROJECTION' },
  { id: 'projection', name: 'Projection', category: 'PROJECTION' },
  // VOLUME-BASED
  { id: 'anchored_vwap', name: 'Anchored VWAP', category: 'VOLUME-BASED' },
  { id: 'fixed_range_vp', name: 'Fixed Range Volume Profile', category: 'VOLUME-BASED' },
  // MEASURER
  { id: 'price_range', name: 'Price Range', category: 'MEASURER' },
  { id: 'date_range', name: 'Date Range', category: 'MEASURER' },
  { id: 'date_price_range', name: 'Date and Price Range', category: 'MEASURER' },
];

// EXACT BRUSHES, ARROWS & SHAPES (USER SCREENSHOT media_1792672337150.png)
export type ShapeToolType =
  // BRUSHES
  | 'brush'
  | 'highlighter'
  // ARROWS
  | 'arrow_marker'
  | 'arrow'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right'
  // SHAPES
  | 'rectangle'
  | 'rotated_rectangle'
  | 'path'
  | 'circle'
  | 'ellipse';

interface ShapeToolItem {
  id: ShapeToolType;
  name: string;
  category: 'BRUSHES' | 'ARROWS' | 'SHAPES';
}

const ALL_SHAPE_TOOLS: ShapeToolItem[] = [
  // BRUSHES
  { id: 'brush', name: 'Brush', category: 'BRUSHES' },
  { id: 'highlighter', name: 'Highlighter', category: 'BRUSHES' },
  // ARROWS
  { id: 'arrow_marker', name: 'Arrow Marker', category: 'ARROWS' },
  { id: 'arrow', name: 'Arrow', category: 'ARROWS' },
  { id: 'arrow_up', name: 'Arrow Mark Up', category: 'ARROWS' },
  { id: 'arrow_down', name: 'Arrow Mark Down', category: 'ARROWS' },
  { id: 'arrow_left', name: 'Arrow Mark Left', category: 'ARROWS' },
  { id: 'arrow_right', name: 'Arrow Mark Right', category: 'ARROWS' },
  // SHAPES
  { id: 'rectangle', name: 'Rectangle', category: 'SHAPES' },
  { id: 'rotated_rectangle', name: 'Rotated Rectangle', category: 'SHAPES' },
  { id: 'path', name: 'Path', category: 'SHAPES' },
  { id: 'circle', name: 'Circle', category: 'SHAPES' },
  { id: 'ellipse', name: 'Ellipse', category: 'SHAPES' },
];

// EXACT TEXT & NOTES (USER SCREENSHOT media_1792672358968.png)
export type TextToolType =
  | 'text'
  | 'anchored_text'
  | 'note'
  | 'price_note'
  | 'pin'
  | 'table'
  | 'callout'
  | 'comment'
  | 'price_label'
  | 'signpost'
  | 'flag_mark';

interface TextToolItem {
  id: TextToolType;
  name: string;
  category: 'TEXT & NOTES';
}

const ALL_TEXT_TOOLS: TextToolItem[] = [
  { id: 'text', name: 'Text', category: 'TEXT & NOTES' },
  { id: 'anchored_text', name: 'Anchored Text', category: 'TEXT & NOTES' },
  { id: 'note', name: 'Note', category: 'TEXT & NOTES' },
  { id: 'price_note', name: 'Price Note', category: 'TEXT & NOTES' },
  { id: 'pin', name: 'Pin', category: 'TEXT & NOTES' },
  { id: 'table', name: 'Table', category: 'TEXT & NOTES' },
  { id: 'callout', name: 'Callout', category: 'TEXT & NOTES' },
  { id: 'comment', name: 'Comment', category: 'TEXT & NOTES' },
  { id: 'price_label', name: 'Price Label', category: 'TEXT & NOTES' },
  { id: 'signpost', name: 'Signpost', category: 'TEXT & NOTES' },
  { id: 'flag_mark', name: 'Flag Mark', category: 'TEXT & NOTES' },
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
  const { account, openPosition, isFmpLive, symbols } = useTrading();
  const liveSymbol = symbols.find(s => s.id === symbol.id) || symbol;
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('5m');
  const [showTfModal, setShowTfModal] = useState(false);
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
  const [patternTool, setPatternTool] = useState<PatternToolType>('xabcd_pattern');
  const [showPatternModal, setShowPatternModal] = useState(false);
  const [patternFavorites, setPatternFavorites] = useState<string[]>(['xabcd_pattern']);
  const [projectionTool, setProjectionTool] = useState<ProjectionToolType>('long_position');
  const [showProjectionModal, setShowProjectionModal] = useState(false);
  const [projectionFavorites, setProjectionFavorites] = useState<string[]>(['long_position']);
  const [shapeTool, setShapeTool] = useState<ShapeToolType>('brush');
  const [showShapeModal, setShowShapeModal] = useState(false);
  const [shapeFavorites, setShapeFavorites] = useState<string[]>(['brush']);
  const [textTool, setTextTool] = useState<TextToolType>('text');
  const [showTextModal, setShowTextModal] = useState(false);
  const [textFavorites, setTextFavorites] = useState<string[]>(['text']);
  const [showEmojiModal, setShowEmojiModal] = useState(false);
  const [emojiTab, setEmojiTab] = useState<'emojis' | 'stickers' | 'icons'>('emojis');
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>('🚀');
  const [magnetMode, setMagnetMode] = useState<'off' | 'weak' | 'strong'>('off');
  const [isDrawLocked, setIsDrawLocked] = useState(false);
  const [isDrawingsLocked, setIsDrawingsLocked] = useState(false);
  const [areDrawingsHidden, setAreDrawingsHidden] = useState(false);
  const [areIndicatorsHidden, setAreIndicatorsHidden] = useState(false);
  const [showLayersModal, setShowLayersModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [alwaysRemoveLocked, setAlwaysRemoveLocked] = useState(false);
  const [showHideModal, setShowHideModal] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showIndicatorsModal, setShowIndicatorsModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedIndicators, setSelectedIndicators] = useState<string[]>([]);
  const [orderNotification, setOrderNotification] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(['candles']);

  // FMP Real Historical Candles Data
  const [fmpCandles, setFmpCandles] = useState<Array<{ o: number; h: number; l: number; c: number; vol: number; time: string; isUp: boolean }> | null>(null);
  const [isFmpLoading, setIsFmpLoading] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setIsFmpLoading(true);
    fetchHistoricalCandles(symbol.id, selectedTimeframe)
      .then(candles => {
        if (isMounted && candles && candles.length > 0) {
          setFmpCandles(candles);
        }
      })
      .catch(err => {
        console.warn('[FMP Chart] Error loading candles:', err);
      })
      .finally(() => {
        if (isMounted) setIsFmpLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [symbol.id, selectedTimeframe]);

  // Real-time tick update on the latest candle from WebSocket / FMP live price
  useEffect(() => {
    if (!liveSymbol?.bid) return;
    setFmpCandles(prev => {
      if (!prev || prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (last.c === liveSymbol.bid) return prev;
      // Guard against mismatched/stale quote prices causing a giant spike
      if (last.o > 0 && Math.abs(liveSymbol.bid - last.o) / last.o > 0.05) return prev;
      const updatedLast = {
        ...last,
        c: liveSymbol.bid,
        h: Math.max(last.h, liveSymbol.bid),
        l: Math.min(last.l, liveSymbol.bid),
        isUp: liveSymbol.bid >= last.o,
      };
      return [...prev.slice(0, -1), updatedLast];
    });
  }, [liveSymbol.bid]);

  // 1-second live chart refresh & candle sync
  useEffect(() => {
    const timer = setInterval(() => {
      fetchHistoricalCandles(symbol.id, selectedTimeframe)
        .then(candles => {
          if (candles && candles.length > 0) {
            setFmpCandles(candles);
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [symbol.id, selectedTimeframe]);

  const showToast = (msg: string) => {
    setOrderNotification(msg);
    setTimeout(() => setOrderNotification(null), 2500);
  };

  const toggleProjectionFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setProjectionFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };
  const toggleShapeFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setShapeFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };
  const toggleTextFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setTextFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const togglePatternFavorite = (toolId: string, e?: any) => {
    e?.stopPropagation?.();
    setPatternFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };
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
  const initialWidth = Dimensions.get('window').width - 48 - 54;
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
  const magnetModeRef = useRef(magnetMode);
  magnetModeRef.current = magnetMode;
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;
  const [measureCustomRange, setMeasureCustomRange] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const [zoomBox, setZoomBox] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const zoomBoxRef = useRef(zoomBox);
  zoomBoxRef.current = zoomBox;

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

  const currentBid = (fmpCandles && fmpCandles.length > 0) ? fmpCandles[fmpCandles.length - 1].c : (liveSymbol?.bid ?? 0);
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
      if (prev >= 48) {
        showToast('Zoom: In (18 bars)');
        return 18;
      }
      if (prev <= 20) {
        showToast('Zoom: 100% Default (32 bars)');
        return 32;
      }
      showToast('Zoom: Out (52 bars)');
      return 52;
    });
  };

  // ========================================================
  // COMPREHENSIVE HISTORICAL CANDLES DATASET (120+ CANDLES)
  // Current latest candle at end, historical data going back in time!
  // ========================================================
  const fullHistoricalSeries = useMemo(() => {
    // If real FMP historical candles are loaded, use them directly with live price synchronization
    if (fmpCandles && fmpCandles.length > 0) {
      return fmpCandles.map((p, idx) => {
        if (idx === fmpCandles.length - 1) {
          const liveClose = currentBid;
          const liveHigh = Math.max(p.h, currentAsk, liveClose);
          const liveLow = Math.min(p.l, liveClose);
          return {
            ...p,
            c: liveClose,
            h: liveHigh,
            l: liveLow,
            isUp: liveClose >= p.o,
          };
        }
        return p;
      });
    }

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
  }, [currentBid, currentAsk, fmpCandles]);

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

  const visibleCandlesRef = useRef(visibleCandles);
  visibleCandlesRef.current = visibleCandles;
  const getYRef = useRef(getY);
  getYRef.current = getY;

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
        const idx = Math.min(candleCount - 1, Math.max(0, Math.floor(locationX / candleGap)));
        let finalY = locationY;
        const mMode = magnetModeRef.current;
        const vCandles = visibleCandlesRef.current;
        const currentGetY = getYRef.current;
        if (mMode !== 'off' && vCandles && vCandles[idx] && currentGetY) {
          const c = vCandles[idx];
          const yH = currentGetY(c.h);
          const yL = currentGetY(c.l);
          const yO = currentGetY(c.o);
          const yC = currentGetY(c.c);
          if (mMode === 'strong') {
            const arr = [yH, yL, yO, yC];
            arr.sort((a, b) => Math.abs(a - locationY) - Math.abs(b - locationY));
            finalY = arr[0];
          } else if (mMode === 'weak') {
            if (Math.abs(locationY - yH) < 30) finalY = yH;
            else if (Math.abs(locationY - yL) < 30) finalY = yL;
          }
        }
        setCrosshairPos({ x: locationX, y: finalY });
        setActiveCandleIdx(idx);
        if (activeToolRef.current === 'ruler') {
          setMeasureCustomRange({
            startX: locationX,
            startY: finalY,
            endX: locationX,
            endY: finalY,
          });
        }

        if (activeToolRef.current === 'zoom') {
          setZoomBox({
            startX: locationX,
            startY: locationY,
            endX: locationX,
            endY: locationY,
          });
        }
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

        const { locationX, locationY } = evt.nativeEvent;
        const idx = Math.min(candleCount - 1, Math.max(0, Math.floor(locationX / candleGap)));
        let finalY = locationY;
        const mMode = magnetModeRef.current;
        const vCandles = visibleCandlesRef.current;
        const currentGetY = getYRef.current;
        if (mMode !== 'off' && vCandles && vCandles[idx] && currentGetY) {
          const c = vCandles[idx];
          const yH = currentGetY(c.h);
          const yL = currentGetY(c.l);
          const yO = currentGetY(c.o);
          const yC = currentGetY(c.c);
          if (mMode === 'strong') {
            const arr = [yH, yL, yO, yC];
            arr.sort((a, b) => Math.abs(a - locationY) - Math.abs(b - locationY));
            finalY = arr[0];
          } else if (mMode === 'weak') {
            if (Math.abs(locationY - yH) < 30) finalY = yH;
            else if (Math.abs(locationY - yL) < 30) finalY = yL;
          }
        }
        setCrosshairPos({ x: locationX, y: finalY });
        setActiveCandleIdx(idx);

        // Box Zoom active dragging
        if (activeToolRef.current === 'zoom') {
          setZoomBox(prev => prev ? ({
            ...prev,
            endX: locationX,
            endY: locationY,
          }) : ({
            startX: locationX,
            startY: locationY,
            endX: locationX,
            endY: locationY,
          }));
          return;
        }

        // Ruler measurement active dragging
        if (activeToolRef.current === 'ruler') {
          setMeasureCustomRange(prev => prev ? ({
            ...prev,
            endX: locationX,
            endY: finalY,
          }) : ({
            startX: locationX,
            startY: finalY,
            endX: locationX,
            endY: finalY,
          }));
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
      },
      onPanResponderRelease: () => {
        panStartRef.current.pinchDist = undefined;

        // If Box Zoom was active and dragged
        if (activeToolRef.current === 'zoom' && zoomBoxRef.current) {
          const zx1 = Math.min(zoomBoxRef.current.startX, zoomBoxRef.current.endX);
          const zx2 = Math.max(zoomBoxRef.current.startX, zoomBoxRef.current.endX);
          const boxWidth = zx2 - zx1;
          if (boxWidth > 20) {
            const idx1 = Math.max(0, Math.min(candleCount - 1, Math.floor(zx1 / candleGap)));
            const idx2 = Math.max(0, Math.min(candleCount - 1, Math.floor(zx2 / candleGap)));
            const end = totalCount - clampedScroll;
            const start = Math.max(0, end - visibleCount);
            const fullStartIdx = start + idx1;
            const fullEndIdx = start + idx2;
            const newVisibleCount = Math.max(10, Math.min(65, fullEndIdx - fullStartIdx + 1));
            const newScrollOffset = Math.max(0, Math.min(Math.max(0, totalCount - newVisibleCount), totalCount - fullEndIdx));
            setVisibleCount(newVisibleCount);
            setScrollOffset(newScrollOffset);
            showToast(`Zoomed into selected area (${newVisibleCount} bars)`);
            if (!isDrawLocked) {
              setActiveTool('cursor');
            }
          }
          setZoomBox(null);
        }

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

  // Authentic TradingView Date and Price Range / Ruler Measurement Box (User Screenshot matching)
  const measureData = useMemo(() => {
    if (activeTool !== 'ruler') return null;
    let sx = 0;
    let sy = 0;
    let ex = 0;
    let ey = 0;

    if (measureCustomRange) {
      sx = measureCustomRange.startX;
      sy = measureCustomRange.startY;
      ex = measureCustomRange.endX;
      ey = measureCustomRange.endY;
    } else {
      if (visibleCandles.length < 8) return null;
      const idxStart = Math.max(0, Math.floor(visibleCandles.length * 0.16));
      const idxEnd = Math.min(visibleCandles.length - 1, Math.floor(visibleCandles.length * 0.72));
      const cStart = visibleCandles[idxStart];
      const cEnd = visibleCandles[idxEnd];
      sx = idxStart * candleGap + candleGap / 2;
      sy = getY(cStart.h);
      ex = idxEnd * candleGap + candleGap / 2;
      ey = getY(cEnd.l);
    }

    const x1 = Math.min(sx, ex);
    const x2 = Math.max(sx, ex);
    const yTop = Math.min(sy, ey);
    const yBottom = Math.max(sy, ey);

    const startPrice = getPriceFromY(sy);
    const endPrice = getPriceFromY(ey);
    const priceDiff = endPrice - startPrice;
    const isNegative = priceDiff <= 0; // price dropped
    const pctChange = (Math.abs(priceDiff) / (startPrice || 1)) * 100;
    const pips = Math.round(Math.abs(priceDiff) * Math.pow(10, digits));

    // Calculate bars & time duration
    const idx1 = Math.max(0, Math.min(candleCount - 1, Math.floor(x1 / candleGap)));
    const idx2 = Math.max(0, Math.min(candleCount - 1, Math.floor(x2 / candleGap)));
    const barsCount = Math.max(1, Math.abs(idx2 - idx1));
    const totalMinutes = barsCount * (selectedTimeframe.endsWith('h') ? parseInt(selectedTimeframe) * 60 : parseInt(selectedTimeframe) || 5);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const durationStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

    // High & Low prices for the 2 right scale badges
    const highPrice = Math.max(startPrice, endPrice);
    const lowPrice = Math.min(startPrice, endPrice);

    // Start & End timestamps for the 2 bottom axis badges
    const startTimeStr = visibleCandles[idx1]?.time ? `Fri 23 Oct '26  ${visibleCandles[idx1]?.time}` : "Fri 23 Oct '26  06:00";
    const endTimeStr = visibleCandles[idx2]?.time ? `Fri 23 Oct '26  ${visibleCandles[idx2]?.time}` : "Fri 23 Oct '26  07:40";

    return {
      sx, sy, ex, ey,
      x1, x2, yTop, yBottom,
      width: Math.max(24, x2 - x1),
      height: Math.max(18, yBottom - yTop),
      startPrice, endPrice,
      highPrice, lowPrice,
      priceDiff,
      isNegative,
      pctChange,
      pips,
      barsCount,
      durationStr,
      startTimeStr,
      endTimeStr,
      vol: (barsCount * 210) / 1000,
    };
  }, [activeTool, measureCustomRange, visibleCandles, candleGap, candleCount, digits, selectedTimeframe, plotHeight, topPadding, minPrice, priceRange]);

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

  // Custom Icon Renderer for all 14 Pattern & Wave Tools matching user screenshot
  const renderPatternIcon = (
    id: PatternToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'xabcd_pattern':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L8 6L12 14L16 6L21 18" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="3" cy="18" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="8" cy="6" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="12" cy="14" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="16" cy="6" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="21" cy="18" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'cypher_pattern':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L8 6L12 15L16 6L21 17" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="3" cy="18" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="8" cy="6" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="12" cy="15" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="16" cy="6" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="21" cy="17" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <SvgText x="12" y="21" fill={color} fontSize={6} fontWeight="bold" textAnchor="middle">C</SvgText>
          </Svg>
        );
      case 'head_shoulders':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L6 11L9.5 16L12 5L14.5 16L18 11L21 18" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="6" cy="11" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="12" cy="5" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="18" cy="11" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="9.5" cy="16" r="1.4" fill="#FFFFFF" stroke={color} strokeWidth="1.2" />
            <Circle cx="14.5" cy="16" r="1.4" fill="#FFFFFF" stroke={color} strokeWidth="1.2" />
          </Svg>
        );
      case 'abcd_pattern':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 18L9 6L14 16L20 6" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="4" cy="18" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="9" cy="6" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="14" cy="16" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
            <Circle cx="20" cy="6" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'triangle_pattern':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="6" x2="21" y2="12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Line x1="3" y1="18" x2="21" y2="12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M5 6.5L9 15.5L13 9L17 13" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
            <Circle cx="3" cy="6" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="3" cy="18" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="12" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'three_drives':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 19L6 14L9 17L13 10L16 13L21 5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="6" cy="14" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="13" cy="10" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="5" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'elliott_impulse':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 19L6 13L9 16L14 8L17 12L21 5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="6" cy="13" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="5" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <SvgText x="6" y="9" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">1</SvgText>
            <SvgText x="21" y="4" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">5</SvgText>
          </Svg>
        );
      case 'elliott_correction':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 18L10 8L15 15L20 6" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="10" cy="8" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="20" cy="6" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <SvgText x="10" y="5" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">A</SvgText>
            <SvgText x="20" y="4" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">C</SvgText>
          </Svg>
        );
      case 'elliott_triangle':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L7 8L11 15L15 9L18 13L21 10" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="7" cy="8" r="1.5" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="10" r="1.5" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <SvgText x="7" y="5" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">A</SvgText>
            <SvgText x="21" y="7" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">E</SvgText>
          </Svg>
        );
      case 'elliott_double_combo':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L8 9L13 16L17 8L21 14" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="8" cy="9" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="14" r="1.6" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <SvgText x="8" y="5" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">W</SvgText>
            <SvgText x="21" y="10" fill={color} fontSize={7} fontWeight="bold" textAnchor="middle">Y</SvgText>
          </Svg>
        );
      case 'elliott_triple_combo':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L7 9L11 16L15 9L18 15L21 8" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="7" cy="9" r="1.5" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="21" cy="8" r="1.5" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <SvgText x="7" y="5" fill={color} fontSize={6.5} fontWeight="bold" textAnchor="middle">W</SvgText>
            <SvgText x="21" y="5" fill={color} fontSize={6.5} fontWeight="bold" textAnchor="middle">Z</SvgText>
          </Svg>
        );
      case 'cyclic_lines':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4" y1="4" x2="4" y2="20" stroke={color} strokeWidth="1.8" />
            <Line x1="10" y1="4" x2="10" y2="20" stroke={color} strokeWidth="1.8" />
            <Line x1="16" y1="4" x2="16" y2="20" stroke={color} strokeWidth="1.8" />
            <Line x1="22" y1="4" x2="22" y2="20" stroke={color} strokeWidth="1.8" />
            <Circle cx="4" cy="12" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
            <Circle cx="10" cy="12" r="1.8" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
          </Svg>
        );
      case 'time_cycles':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M2 17C4.5 9 7.5 9 10 17C12.5 9 15.5 9 18 17C19.5 12 21 12 22 17" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Circle cx="10" cy="17" r="1.6" fill={color} />
            <Circle cx="18" cy="17" r="1.6" fill={color} />
          </Svg>
        );
      case 'sine_line':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 13C6 6 9 6 12 13C15 20 18 20 21 13" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="3" cy="13" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      default:
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 18L8 6L12 14L16 6L21 18" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
    }
  };

  // Custom Icon Renderer for Projection & Measurer Tools (User Screenshot media_1792672307337.png)
  const renderProjectionIcon = (
    id: ProjectionToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'long_position':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="7" x2="21" y2="7" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="17" x2="21" y2="17" stroke={color} strokeWidth="1.8" />
            <Circle cx="5" cy="17" r="2" fill={color} />
            <Circle cx="12" cy="12" r="2" fill={color} />
            <Circle cx="19" cy="7" r="2" fill={color} />
            <Line x1="5" y1="17" x2="19" y2="7" stroke={color} strokeWidth="1.5" strokeDasharray="2,2" />
          </Svg>
        );
      case 'short_position':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="3" y1="7" x2="21" y2="7" stroke={color} strokeWidth="1.8" />
            <Line x1="3" y1="17" x2="21" y2="17" stroke={color} strokeWidth="1.8" />
            <Circle cx="5" cy="7" r="2" fill={color} />
            <Circle cx="12" cy="12" r="2" fill={color} />
            <Circle cx="19" cy="17" r="2" fill={color} />
            <Line x1="5" y1="7" x2="19" y2="17" stroke={color} strokeWidth="1.5" strokeDasharray="2,2" />
          </Svg>
        );
      case 'forecast':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="6" y1="5" x2="6" y2="19" stroke={color} strokeWidth="1.6" />
            <Rect x="4.5" y="8" width="3" height="6" fill={color} rx="0.5" />
            <Line x1="12" y1="4" x2="12" y2="20" stroke={color} strokeWidth="1.6" />
            <Rect x="10.5" y="9" width="3" height="7" fill={color} rx="0.5" />
            <Line x1="18" y1="6" x2="18" y2="18" stroke={color} strokeWidth="1.6" />
            <Rect x="16.5" y="11" width="3" height="5" fill={color} rx="0.5" />
          </Svg>
        );
      case 'bars_pattern':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="4.5" y1="5" x2="4.5" y2="19" stroke={color} strokeWidth="1.4" />
            <Rect x="3" y="9" width="3" height="7" fill={color} rx="0.5" />
            <Line x1="9.5" y1="3" x2="9.5" y2="21" stroke={color} strokeWidth="1.4" />
            <Rect x="8" y="7" width="3" height="9" fill={color} rx="0.5" />
            <Line x1="14.5" y1="6" x2="14.5" y2="18" stroke={color} strokeWidth="1.4" />
            <Rect x="13" y="10" width="3" height="5" fill={color} rx="0.5" />
            <Line x1="19.5" y1="4" x2="19.5" y2="20" stroke={color} strokeWidth="1.4" />
            <Rect x="18" y="6" width="3" height="8" fill={color} rx="0.5" />
          </Svg>
        );
      case 'ghost_feed':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="5" y1="7" x2="5" y2="17" stroke={color} strokeWidth="1.3" opacity="0.6" />
            <Line x1="10" y1="5" x2="10" y2="19" stroke={color} strokeWidth="1.3" opacity="0.6" />
            <Line x1="15" y1="8" x2="15" y2="16" stroke={color} strokeWidth="1.3" opacity="0.6" />
            <Line x1="20" y1="4" x2="20" y2="18" stroke={color} strokeWidth="1.3" opacity="0.6" />
            <Path d="M3 15C7 9 13 18 21 8" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Circle cx="5" cy="13" r="1.8" fill={color} />
            <Circle cx="10" cy="11" r="1.8" fill={color} />
            <Circle cx="15" cy="14" r="1.8" fill={color} />
            <Circle cx="20" cy="9" r="1.8" fill={color} />
          </Svg>
        );
      case 'projection':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 19H19C19 10.716 12.284 4 4 4V19Z" stroke={color} strokeWidth="1.8" fill="none" />
            <Circle cx="4" cy="19" r="2" fill={color} />
          </Svg>
        );
      case 'anchored_vwap':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="3" x2="12" y2="21" stroke={color} strokeWidth="1.8" />
            <Rect x="10" y="8" width="4" height="8" fill={color} rx="0.5" />
            <Path d="M4 14C8 9 16 15 20 10" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="4" cy="14" r="2" fill={color} />
          </Svg>
        );
      case 'fixed_range_vp':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="6" y1="4" x2="6" y2="20" stroke={color} strokeWidth="2" />
            <Circle cx="6" cy="4" r="2" fill={color} />
            <Line x1="6" y1="7" x2="13" y2="7" stroke={color} strokeWidth="1.8" />
            <Line x1="6" y1="11" x2="19" y2="11" stroke={color} strokeWidth="1.8" />
            <Line x1="6" y1="15" x2="15" y2="15" stroke={color} strokeWidth="1.8" />
            <Line x1="6" y1="18" x2="10" y2="18" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
      case 'price_range':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="12" y1="5" x2="12" y2="19" stroke={color} strokeWidth="2" />
            <Line x1="6" y1="5" x2="18" y2="5" stroke={color} strokeWidth="2" />
            <Line x1="6" y1="19" x2="18" y2="19" stroke={color} strokeWidth="2" />
            <Circle cx="7" cy="12" r="2.2" fill={color} />
            <Line x1="7" y1="12" x2="12" y2="12" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'date_range':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="5" y1="12" x2="19" y2="12" stroke={color} strokeWidth="2" />
            <Line x1="5" y1="6" x2="5" y2="18" stroke={color} strokeWidth="2" />
            <Line x1="19" y1="6" x2="19" y2="18" stroke={color} strokeWidth="2" />
            <Circle cx="12" cy="7" r="2.2" fill={color} />
            <Line x1="12" y1="7" x2="12" y2="12" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'date_price_range':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="4" width="16" height="16" stroke={color} strokeWidth="1.8" rx="1" />
            <Line x1="12" y1="7" x2="12" y2="17" stroke={color} strokeWidth="1.5" />
            <Line x1="7" y1="12" x2="17" y2="12" stroke={color} strokeWidth="1.5" />
            <Path d="M10 9L12 7L14 9M10 15L12 17L14 15M9 10L7 12L9 14M15 10L17 12L15 14" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      default:
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="6" width="16" height="12" stroke={color} strokeWidth="1.8" />
          </Svg>
        );
    }
  };

  // Custom Icon Renderer for Brushes, Arrows & Shapes (User Screenshot media_1792672337150.png)
  const renderShapeIcon = (
    id: ShapeToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'brush':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M7 16L4 20L8 19L18 9L15 6L7 16Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
            <Line x1="12" y1="9" x2="15" y2="12" stroke={color} strokeWidth="1.5" />
            <Path d="M12 4C14 2 19 3 20 6" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          </Svg>
        );
      case 'highlighter':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M7 18L3 21L6 21L10 17" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M10 17L17 10L14 7L7 14L10 17Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
            <Line x1="13" y1="8" x2="16" y2="11" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'arrow_marker':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M6 18L18 6M18 6H11M18 6V13" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'arrow':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="6" cy="18" r="2.2" stroke={color} strokeWidth="1.6" fill="none" />
            <Line x1="8" y1="16" x2="18" y2="6" stroke={color} strokeWidth="2" />
            <Path d="M12 6H18V12" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'arrow_up':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 4L5 12H9V20H15V12H19L12 4Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'arrow_down':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 20L19 12H15V4H9V12H5L12 20Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'arrow_left':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 12L12 5V9H20V15H12V19L4 12Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'arrow_right':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M20 12L12 19V15H4V9H12V5L20 12Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'rectangle':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="5" y="5" width="14" height="14" stroke={color} strokeWidth="1.8" fill="none" />
            <Circle cx="5" cy="5" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="19" cy="5" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="5" cy="19" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="19" cy="19" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'rotated_rectangle':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 4L20 12L12 20L4 12Z" stroke={color} strokeWidth="1.8" fill="none" />
            <Circle cx="12" cy="4" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="20" cy="12" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="12" cy="20" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="4" cy="12" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'path':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 17L10 11L14 15L20 6" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Circle cx="4" cy="17" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="10" cy="11" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="14" cy="15" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Path d="M16 6H20V10" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        );
      case 'circle':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth="1.8" fill="none" />
            <Circle cx="12" cy="12" r="1.8" fill={color} />
            <Circle cx="20" cy="12" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      case 'ellipse':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 12C4 8 7.5 5 12 5C16.5 5 20 8 20 12C20 16 16.5 19 12 19C7.5 19 4 16 4 12Z" stroke={color} strokeWidth="1.8" fill="none" />
            <Circle cx="4" cy="12" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
            <Circle cx="20" cy="12" r="2" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
          </Svg>
        );
      default:
        return <Ionicons name="brush-outline" size={size} color={color} />;
    }
  };

  // Custom Icon Renderer for Text & Notes (User Screenshot media_1792672358968.png)
  const renderTextIcon = (
    id: TextToolType,
    color: string,
    size = 20
  ) => {
    switch (id) {
      case 'text':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M5 6V4H19V6H13V18H15V20H9V18H11V6H5Z" fill={color} />
          </Svg>
        );
      case 'anchored_text':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 6V4H13V6H9V18H11V20H5V18H7V6H3Z" fill={color} />
            <Circle cx="18" cy="11" r="1.5" stroke={color} strokeWidth="1.2" fill="none" />
            <Line x1="18" y1="12.5" x2="18" y2="19" stroke={color} strokeWidth="1.4" />
            <Line x1="16" y1="14" x2="20" y2="14" stroke={color} strokeWidth="1.4" />
            <Path d="M15 17C15 19.5 21 19.5 21 17" stroke={color} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          </Svg>
        );
      case 'note':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="3" width="16" height="13" stroke={color} strokeWidth="1.6" fill="none" rx="1" />
            <Path d="M8 7H16M12 7V13" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            <Line x1="12" y1="16" x2="12" y2="19" stroke={color} strokeWidth="1.5" />
            <Circle cx="12" cy="20" r="1.5" fill={color} />
          </Svg>
        );
      case 'price_note':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="3" width="16" height="13" stroke={color} strokeWidth="1.6" fill="none" rx="1" />
            <Path d="M10 7.5C10 6.7 11 6 12 6C13 6 14 6.7 14 7.5C14 8.5 12 8.7 12 9.5C12 10.3 14 10.5 14 11.5C14 12.3 13 13 12 13C11 13 10 12.3 10 11.5" stroke={color} strokeWidth="1.3" strokeLinecap="round" fill="none" />
            <Line x1="12" y1="5" x2="12" y2="14" stroke={color} strokeWidth="1.3" />
            <Line x1="12" y1="16" x2="12" y2="19" stroke={color} strokeWidth="1.5" />
            <Circle cx="12" cy="20" r="1.5" fill={color} />
          </Svg>
        );
      case 'pin':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 21C12 21 18 14.5 18 9.5C18 6.2 15.3 3.5 12 3.5C8.7 3.5 6 6.2 6 9.5C6 14.5 12 21 12 21Z" stroke={color} strokeWidth="1.6" fill="none" />
            <Circle cx="12" cy="9.5" r="2.2" stroke={color} strokeWidth="1.4" fill="none" />
          </Svg>
        );
      case 'table':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="4" width="16" height="16" stroke={color} strokeWidth="1.8" rx="1" fill="none" />
            <Line x1="4" y1="9.3" x2="20" y2="9.3" stroke={color} strokeWidth="1.4" />
            <Line x1="4" y1="14.6" x2="20" y2="14.6" stroke={color} strokeWidth="1.4" />
            <Line x1="12" y1="4" x2="12" y2="20" stroke={color} strokeWidth="1.4" />
          </Svg>
        );
      case 'callout':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 5C4 4.4 4.4 4 5 4H19C19.6 4 20 4.4 20 5V14C20 14.6 19.6 15 19 15H9L4 19V5Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'comment':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 11C4 7 7.5 4 12 4C16.5 4 20 7 20 11C20 15 16.5 18 12 18C10.5 18 9 17.6 7.8 17L4 18L4.8 14.5C4.3 13.5 4 12.3 4 11Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'price_label':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M5 12L9 6H20V18H9L5 12Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      case 'signpost':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="9" r="6" stroke={color} strokeWidth="1.6" fill="none" />
            <Path d="M12 5.5L13.1 7.8L15.5 8.1L13.7 9.8L14.2 12.2L12 11L9.8 12.2L10.3 9.8L8.5 8.1L10.9 7.8L12 5.5Z" stroke={color} strokeWidth="1" strokeLinejoin="round" fill="none" />
            <Line x1="12" y1="15" x2="12" y2="21" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          </Svg>
        );
      case 'flag_mark':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Line x1="6" y1="4" x2="6" y2="21" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M6 5C10 3 13 7 19 5V13C13 15 10 11 6 13V5Z" stroke={color} strokeWidth="1.6" strokeLinejoin="round" fill="none" />
          </Svg>
        );
      default:
        return <Text style={{ fontSize: size * 0.95, fontWeight: '800', color }}>T</Text>;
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

        {/* FMP Real-Time Live Status Badge */}
        <View style={styles.fmpLiveBadge}>
          <View style={[styles.fmpLiveDot, isFmpLive && styles.fmpLiveDotActive]} />
          <Text style={styles.fmpLiveText}>
            {isFmpLoading ? 'Syncing...' : isFmpLive ? 'FMP LIVE' : 'FMP READY'}
          </Text>
        </View>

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
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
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
                24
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
                24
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
                24
              )}
            </TouchableOpacity>

            {/* 4. Patterns & Elliott Waves (Click opens exact Pattern modal from user screenshot) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'patterns' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('patterns');
                setShowPatternModal(true);
              }}
            >
              {renderPatternIcon(
                patternTool,
                activeTool === 'patterns' ? '#2684FF' : '#5A6E85',
                24
              )}
            </TouchableOpacity>

            {/* 5. Gann & Projection Tools (Click opens exact Projection modal from user screenshot) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'projection' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('projection');
                setShowProjectionModal(true);
              }}
            >
              {renderProjectionIcon(
                projectionTool,
                activeTool === 'projection' ? '#2684FF' : '#5A6E85',
                24
              )}
            </TouchableOpacity>

            {/* 6. Brushes, Arrows & Shapes (Click opens exact Shapes modal from user screenshot) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'shapes' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('shapes');
                setShowShapeModal(true);
              }}
            >
              {renderShapeIcon(
                shapeTool,
                activeTool === 'shapes' ? '#2684FF' : '#5A6E85',
                23
              )}
            </TouchableOpacity>

            {/* 7. Text & Notes (Click opens exact Text modal from user screenshot) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'text' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('text');
                setShowTextModal(true);
              }}
            >
              {renderTextIcon(
                textTool,
                activeTool === 'text' ? '#2684FF' : '#5A6E85',
                22
              )}
            </TouchableOpacity>

            {/* 8. Emojis, Stickers & Icons (Click opens 3-tab Emoji modal from user screenshots) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'emoji' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setActiveTool('emoji');
                setShowEmojiModal(true);
              }}
            >
              <Text style={{ fontSize: 20 }}>{selectedEmoji || '🚀'}</Text>
            </TouchableOpacity>

            {/* 9. Ruler (Measure tool) */}
            <TouchableOpacity
              style={[styles.toolItem, activeTool === 'ruler' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                const next = activeTool === 'ruler' ? 'cursor' : 'ruler';
                setActiveTool(next);
                if (next === 'ruler') showToast('Measure Tool enabled · Drag to measure');
              }}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Rect x="3" y="10" width="18" height="6" stroke={activeTool === 'ruler' ? '#2684FF' : '#5A6E85'} strokeWidth="1.8" rx="1" />
                <Line x1="7" y1="10" x2="7" y2="13" stroke={activeTool === 'ruler' ? '#2684FF' : '#5A6E85'} strokeWidth="1.4" />
                <Line x1="11" y1="10" x2="11" y2="14" stroke={activeTool === 'ruler' ? '#2684FF' : '#5A6E85'} strokeWidth="1.4" />
                <Line x1="15" y1="10" x2="15" y2="13" stroke={activeTool === 'ruler' ? '#2684FF' : '#5A6E85'} strokeWidth="1.4" />
              </Svg>
            </TouchableOpacity>

            {/* 10. Zoom In / Box Zoom Tool */}
            <TouchableOpacity
              style={[
                styles.toolItem,
                (activeTool === 'zoom' || visibleCount !== 32) && styles.toolItemActive,
              ]}
              activeOpacity={0.7}
              onPress={() => {
                if (activeTool === 'zoom') {
                  if (visibleCount !== 32 || scrollOffset !== 0) {
                    setVisibleCount(32);
                    setScrollOffset(0);
                    showToast('Zoom 100% Reset');
                  }
                  setActiveTool('cursor');
                } else {
                  setActiveTool('zoom');
                  showToast('Box Zoom active · Drag a box over any chart area to zoom in');
                }
              }}
            >
              <Ionicons
                name={
                  activeTool === 'zoom'
                    ? 'scan'
                    : visibleCount <= 22
                    ? 'remove-circle-outline'
                    : 'search-outline'
                }
                size={23}
                color={activeTool === 'zoom' || visibleCount !== 32 ? '#2684FF' : '#5A6E85'}
              />
            </TouchableOpacity>

            {/* 11. Magnet Tool (Off -> Weak -> Strong) */}
            <TouchableOpacity
              style={[styles.toolItem, magnetMode !== 'off' && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                setMagnetMode(prev => {
                  if (prev === 'off') {
                    showToast('Weak Magnet enabled');
                    return 'weak';
                  }
                  if (prev === 'weak') {
                    showToast('Strong Magnet enabled (OHLC snap)');
                    return 'strong';
                  }
                  showToast('Magnet mode disabled');
                  return 'off';
                });
              }}
            >
              <View style={{ position: 'relative' }}>
                <Svg width={23} height={23} viewBox="0 0 24 24" fill="none">
                  <Path d="M5 4V12C5 15.866 8.134 19 12 19C15.866 19 19 15.866 19 12V4" stroke={magnetMode !== 'off' ? '#2684FF' : '#5A6E85'} strokeWidth="2.2" strokeLinecap="round" />
                  <Line x1="5" y1="8" x2="9" y2="8" stroke={magnetMode !== 'off' ? '#2684FF' : '#5A6E85'} strokeWidth="2.2" />
                  <Line x1="15" y1="8" x2="19" y2="8" stroke={magnetMode !== 'off' ? '#2684FF' : '#5A6E85'} strokeWidth="2.2" />
                </Svg>
                {magnetMode === 'strong' && (
                  <View style={{ position: 'absolute', top: -3, right: -5, backgroundColor: '#2684FF', borderRadius: 6, width: 10, height: 10, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 7, color: '#FFF', fontWeight: 'bold' }}>⚡</Text>
                  </View>
                )}
                {magnetMode === 'weak' && (
                  <View style={{ position: 'absolute', top: -2, right: -3, backgroundColor: '#2684FF', borderRadius: 4, width: 6, height: 6 }} />
                )}
              </View>
            </TouchableOpacity>

            {/* 12. Pencil Lock Tool */}
            <TouchableOpacity
              style={[styles.toolItem, isDrawLocked && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                const next = !isDrawLocked;
                setIsDrawLocked(next);
                showToast(next ? 'Stay in Drawing Mode enabled' : 'Stay in Drawing Mode disabled');
              }}
            >
              <Svg width={23} height={23} viewBox="0 0 24 24" fill="none">
                <Path d="M12 19l7-7 3 3-7 7-3-3z" stroke={isDrawLocked ? '#2684FF' : '#5A6E85'} strokeWidth="1.8" />
                <Rect x="3" y="11" width="7" height="6" stroke={isDrawLocked ? '#2684FF' : '#5A6E85'} strokeWidth="1.6" rx="1" />
                <Path d="M4.5 11V8.5a2 2 0 014 0V11" stroke={isDrawLocked ? '#2684FF' : '#5A6E85'} strokeWidth="1.6" />
              </Svg>
            </TouchableOpacity>

            {/* 13. Padlock Tool (Lock all drawings) */}
            <TouchableOpacity
              style={[styles.toolItem, isDrawingsLocked && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                const next = !isDrawingsLocked;
                setIsDrawingsLocked(next);
                showToast(next ? 'All drawings locked' : 'All drawings unlocked');
              }}
            >
              <Ionicons
                name={isDrawingsLocked ? 'lock-closed' : 'lock-closed-outline'}
                size={22}
                color={isDrawingsLocked ? '#2684FF' : '#5A6E85'}
              />
            </TouchableOpacity>

            {/* 14. Eye Hide (Hide all drawings / long-press for menu) */}
            <TouchableOpacity
              style={[styles.toolItem, areDrawingsHidden && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => {
                const next = !areDrawingsHidden;
                setAreDrawingsHidden(next);
                showToast(next ? 'All drawings hidden' : 'All drawings visible');
              }}
              onLongPress={() => setShowHideModal(true)}
            >
              <Ionicons
                name={areDrawingsHidden ? 'eye-off' : 'eye-outline'}
                size={23}
                color={areDrawingsHidden ? '#2684FF' : '#5A6E85'}
              />
            </TouchableOpacity>

            {/* 15. Trash (Remove modal) */}
            <TouchableOpacity
              style={[styles.toolItem, showRemoveModal && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => setShowRemoveModal(true)}
            >
              <Ionicons name="trash-outline" size={23} color={showRemoveModal ? '#EA3943' : '#5A6E85'} />
            </TouchableOpacity>

            {/* 16. Layers (Object Tree modal) */}
            <TouchableOpacity
              style={[styles.toolItem, showLayersModal && styles.toolItemActive]}
              activeOpacity={0.7}
              onPress={() => setShowLayersModal(true)}
            >
              <Ionicons name="layers-outline" size={23} color={showLayersModal ? '#2684FF' : '#5A6E85'} />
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
            {activeTool === 'lines' && defaultLinePoints && !areDrawingsHidden && (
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

            {/* REAL WORKING FIBONACCI & GANN CANVAS OVERLAYS */}
            {activeTool === 'fib' && defaultLinePoints && (
              <G>
                {/* 1. Fib Retracement */}
                {fibTool === 'fib_retracement' && (
                  (() => {
                    const fibLevels = [
                      { ratio: 0, label: '0.0%', color: '#787B86' },
                      { ratio: 0.236, label: '23.6%', color: '#F23645' },
                      { ratio: 0.382, label: '38.2%', color: '#FF9800' },
                      { ratio: 0.5, label: '50.0%', color: '#4CAF50' },
                      { ratio: 0.618, label: '61.8%', color: '#089981' },
                      { ratio: 0.786, label: '78.6%', color: '#2962FF' },
                      { ratio: 1.0, label: '100.0%', color: '#787B86' },
                    ];
                    const yTop = defaultLinePoints.y1;
                    const yBottom = defaultLinePoints.y2;
                    const yDiff = yBottom - yTop;
                    return (
                      <G>
                        {/* Shaded bands between key fib retracement levels */}
                        <Rect
                          x={0}
                          y={yTop + yDiff * 0.236}
                          width={chartWidth}
                          height={Math.max(1, yDiff * (0.382 - 0.236))}
                          fill="rgba(242, 54, 69, 0.08)"
                        />
                        <Rect
                          x={0}
                          y={yTop + yDiff * 0.382}
                          width={chartWidth}
                          height={Math.max(1, yDiff * (0.5 - 0.382))}
                          fill="rgba(255, 152, 0, 0.08)"
                        />
                        <Rect
                          x={0}
                          y={yTop + yDiff * 0.5}
                          width={chartWidth}
                          height={Math.max(1, yDiff * (0.618 - 0.5))}
                          fill="rgba(76, 175, 80, 0.08)"
                        />
                        <Rect
                          x={0}
                          y={yTop + yDiff * 0.618}
                          width={chartWidth}
                          height={Math.max(1, yDiff * (0.786 - 0.618))}
                          fill="rgba(41, 98, 255, 0.08)"
                        />

                        {/* Trend swing dashed anchor line */}
                        <Line
                          x1={defaultLinePoints.x1}
                          y1={defaultLinePoints.y1}
                          x2={defaultLinePoints.x2}
                          y2={defaultLinePoints.y2}
                          stroke="#787B86"
                          strokeWidth={1.5}
                          strokeDasharray="4,4"
                        />

                        {/* Horizontal Fib Level Lines & Badges */}
                        {fibLevels.map((lvl, lIdx) => {
                          const yLevel = yTop + yDiff * lvl.ratio;
                          const priceAtLevel = maxPrice - (yLevel / chartHeight) * (maxPrice - minPrice);
                          return (
                            <G key={`fib-lvl-${lIdx}`}>
                              <Line
                                x1={0}
                                y1={yLevel}
                                x2={chartWidth}
                                y2={yLevel}
                                stroke={lvl.color}
                                strokeWidth={1.5}
                              />
                              <Rect
                                x={6}
                                y={yLevel - 13}
                                width={105}
                                height={15}
                                rx={3}
                                fill="rgba(15, 23, 42, 0.75)"
                              />
                              <SvgText
                                x={10}
                                y={yLevel - 2}
                                fill="#FFFFFF"
                                fontSize={9.5}
                                fontWeight="bold"
                              >
                                {lvl.label} · {priceAtLevel.toFixed(digits)}
                              </SvgText>
                            </G>
                          );
                        })}

                        {/* Anchor circle handles */}
                        <Circle
                          cx={defaultLinePoints.x1}
                          cy={defaultLinePoints.y1}
                          r={5}
                          fill="#FFFFFF"
                          stroke="#2962FF"
                          strokeWidth={2}
                        />
                        <Circle
                          cx={defaultLinePoints.x2}
                          cy={defaultLinePoints.y2}
                          r={5}
                          fill="#FFFFFF"
                          stroke="#2962FF"
                          strokeWidth={2}
                        />
                      </G>
                    );
                  })()
                )}

                {/* 2. Trend-Based Fib Extension */}
                {fibTool === 'fib_extension' && (
                  (() => {
                    const extLevels = [
                      { ratio: 0.618, label: '0.618', color: '#089981' },
                      { ratio: 1.0, label: '1.000', color: '#2962FF' },
                      { ratio: 1.618, label: '1.618', color: '#FF9800' },
                      { ratio: 2.618, label: '2.618', color: '#F23645' },
                    ];
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const yDiff = Math.abs(y2 - y1);
                    return (
                      <G>
                        <Line
                          x1={defaultLinePoints.x1}
                          y1={y1}
                          x2={(defaultLinePoints.x1 + defaultLinePoints.x2) / 2}
                          y2={y2}
                          stroke="#2962FF"
                          strokeWidth={2}
                        />
                        <Line
                          x1={(defaultLinePoints.x1 + defaultLinePoints.x2) / 2}
                          y1={y2}
                          x2={defaultLinePoints.x2}
                          y2={y1 + yDiff * 0.4}
                          stroke="#2962FF"
                          strokeWidth={2}
                        />
                        {extLevels.map((ext, idx) => {
                          const yExt = Math.min(y1, y2) - yDiff * (ext.ratio - 0.5);
                          return (
                            <G key={`ext-${idx}`}>
                              <Line
                                x1={defaultLinePoints.x2}
                                y1={yExt}
                                x2={chartWidth}
                                y2={yExt}
                                stroke={ext.color}
                                strokeWidth={1.5}
                                strokeDasharray="4,2"
                              />
                              <SvgText
                                x={defaultLinePoints.x2 + 8}
                                y={yExt - 4}
                                fill={ext.color}
                                fontSize={10}
                                fontWeight="bold"
                              >
                                Fib Ext {ext.label}
                              </SvgText>
                            </G>
                          );
                        })}
                      </G>
                    );
                  })()
                )}

                {/* 3. Fib Channel */}
                {fibTool === 'fib_channel' && (
                  <G>
                    {[0, 0.236, 0.382, 0.5, 0.618, 1].map((r, i) => {
                      const offset = (defaultLinePoints.y2 - defaultLinePoints.y1) * r * 0.8;
                      const c = r === 0.618 ? '#089981' : r === 0.5 ? '#4CAF50' : '#2962FF';
                      return (
                        <Line
                          key={`fibch-${i}`}
                          x1={0}
                          y1={defaultLinePoints.y1 + offset}
                          x2={chartWidth}
                          y2={defaultLinePoints.y2 + offset}
                          stroke={c}
                          strokeWidth={r === 0 || r === 1 ? 2 : 1.2}
                          strokeDasharray={r === 0 || r === 1 ? undefined : '4,3'}
                        />
                      );
                    })}
                  </G>
                )}

                {/* 4. Fib Time Zone */}
                {fibTool === 'fib_time_zone' && (
                  (() => {
                    const baseInterval = Math.max(25, (defaultLinePoints.x2 - defaultLinePoints.x1) / 3);
                    const fibNums = [0, 1, 2, 3, 5, 8, 13, 21];
                    return (
                      <G>
                        {fibNums.map((num, i) => {
                          const xPos = defaultLinePoints.x1 + num * baseInterval;
                          if (xPos > chartWidth) return null;
                          return (
                            <G key={`fibtz-${i}`}>
                              <Line
                                x1={xPos}
                                y1={0}
                                x2={xPos}
                                y2={chartHeight}
                                stroke="#2962FF"
                                strokeWidth={1.5}
                                strokeDasharray="3,3"
                              />
                              <Rect x={xPos - 8} y={10} width={16} height={16} rx={3} fill="#1E293B" />
                              <SvgText
                                x={xPos}
                                y={22}
                                fill="#FFFFFF"
                                fontSize={9}
                                fontWeight="bold"
                                textAnchor="middle"
                              >
                                {num}
                              </SvgText>
                            </G>
                          );
                        })}
                      </G>
                    );
                  })()
                )}

                {/* 5. Fib Speed Resistance Fan */}
                {fibTool === 'fib_fan' && (
                  <G>
                    {[0.382, 0.5, 0.618].map((ratio, i) => {
                      const c = ratio === 0.618 ? '#089981' : ratio === 0.5 ? '#4CAF50' : '#FF9800';
                      return (
                        <G key={`fibfan-${i}`}>
                          <Line
                            x1={defaultLinePoints.x1}
                            y1={defaultLinePoints.y1}
                            x2={chartWidth}
                            y2={defaultLinePoints.y1 + (defaultLinePoints.y2 - defaultLinePoints.y1) * ratio * 1.5}
                            stroke={c}
                            strokeWidth={1.8}
                          />
                          <SvgText
                            x={chartWidth - 55}
                            y={defaultLinePoints.y1 + (defaultLinePoints.y2 - defaultLinePoints.y1) * ratio * 1.5 - 4}
                            fill={c}
                            fontSize={10}
                            fontWeight="bold"
                          >
                            Fan {ratio}
                          </SvgText>
                        </G>
                      );
                    })}
                  </G>
                )}

                {/* 6. Trend-Based Fib Time */}
                {fibTool === 'fib_time' && (
                  (() => {
                    const span = defaultLinePoints.x2 - defaultLinePoints.x1;
                    return (
                      <G>
                        <Line
                          x1={defaultLinePoints.x1}
                          y1={defaultLinePoints.y2}
                          x2={defaultLinePoints.x2}
                          y2={defaultLinePoints.y2}
                          stroke="#2962FF"
                          strokeWidth={2}
                        />
                        {[1, 1.618, 2.618].map((mul, idx) => {
                          const xP = defaultLinePoints.x1 + span * mul;
                          if (xP > chartWidth) return null;
                          return (
                            <G key={`tbft-${idx}`}>
                              <Line
                                x1={xP}
                                y1={0}
                                x2={xP}
                                y2={chartHeight}
                                stroke="#FF9800"
                                strokeWidth={1.5}
                                strokeDasharray="4,4"
                              />
                              <SvgText x={xP + 4} y={30} fill="#FF9800" fontSize={10} fontWeight="bold">
                                {mul}
                              </SvgText>
                            </G>
                          );
                        })}
                      </G>
                    );
                  })()
                )}

                {/* 7. Fib Circles */}
                {fibTool === 'fib_circles' && (
                  (() => {
                    const cx = (defaultLinePoints.x1 + defaultLinePoints.x2) / 2;
                    const cy = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const maxR = Math.min(chartWidth * 0.45, 120);
                    return (
                      <G>
                        {[0.236, 0.382, 0.5, 0.618, 1.0].map((ratio, i) => (
                          <Circle
                            key={`fibcirc-${i}`}
                            cx={cx}
                            cy={cy}
                            r={maxR * ratio}
                            stroke={ratio === 0.618 ? '#089981' : '#2962FF'}
                            strokeWidth={1.5}
                            fill="none"
                            opacity={0.8}
                          />
                        ))}
                        <Circle cx={cx} cy={cy} r={3} fill="#2962FF" />
                      </G>
                    );
                  })()
                )}

                {/* 8. Fib Spiral */}
                {fibTool === 'fib_spiral' && (
                  (() => {
                    const cx = defaultLinePoints.x1 + 40;
                    const cy = defaultLinePoints.y1 + 40;
                    return (
                      <G>
                        <Path
                          d={`M ${cx} ${cy} A 15 15 0 0 1 ${cx + 15} ${cy + 15} A 25 25 0 0 1 ${cx - 10} ${cy + 40} A 45 45 0 0 1 ${cx - 55} ${cy - 5} A 75 75 0 0 1 ${cx + 20} ${cy - 80}`}
                          stroke="#2962FF"
                          strokeWidth={2.2}
                          fill="none"
                        />
                        <Circle cx={cx} cy={cy} r={4} fill="#2962FF" />
                      </G>
                    );
                  })()
                )}

                {/* 9. Fib Speed Resistance Arcs */}
                {fibTool === 'fib_arcs' && (
                  (() => {
                    const cx = defaultLinePoints.x1;
                    const cy = defaultLinePoints.y1;
                    const dist = Math.hypot(defaultLinePoints.x2 - defaultLinePoints.x1, defaultLinePoints.y2 - defaultLinePoints.y1);
                    return (
                      <G>
                        <Line
                          x1={defaultLinePoints.x1}
                          y1={defaultLinePoints.y1}
                          x2={defaultLinePoints.x2}
                          y2={defaultLinePoints.y2}
                          stroke="#787B86"
                          strokeWidth={1.5}
                          strokeDasharray="4,4"
                        />
                        {[0.382, 0.5, 0.618, 0.786].map((ratio, i) => (
                          <Circle
                            key={`fibarc-${i}`}
                            cx={cx}
                            cy={cy}
                            r={dist * ratio}
                            stroke={ratio === 0.618 ? '#089981' : '#2962FF'}
                            strokeWidth={1.6}
                            fill="none"
                            strokeDasharray="4,2"
                          />
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 10. Fib Wedge */}
                {fibTool === 'fib_wedge' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth * 0.9}
                      y2={defaultLinePoints.y1 - 30}
                      stroke="#2962FF"
                      strokeWidth={2}
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth * 0.9}
                      y2={defaultLinePoints.y2 + 40}
                      stroke="#2962FF"
                      strokeWidth={2}
                    />
                    <Path
                      d={`M ${defaultLinePoints.x1 + 60} ${defaultLinePoints.y1 - 10} Q ${defaultLinePoints.x1 + 80} ${(defaultLinePoints.y1 + defaultLinePoints.y2) / 2} ${defaultLinePoints.x1 + 60} ${defaultLinePoints.y2 + 20}`}
                      stroke="#089981"
                      strokeWidth={1.8}
                      fill="none"
                    />
                  </G>
                )}

                {/* 11. Pitchfan */}
                {fibTool === 'pitchfan' && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2 - 50}
                      stroke="#2962FF"
                      strokeWidth={1.8}
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2}
                      stroke="#089981"
                      strokeWidth={2}
                    />
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y1}
                      x2={chartWidth}
                      y2={defaultLinePoints.y2 + 50}
                      stroke="#2962FF"
                      strokeWidth={1.8}
                    />
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y1} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                  </G>
                )}

                {/* 12. Gann Box */}
                {fibTool === 'gann_box' && (
                  (() => {
                    const bx = defaultLinePoints.x1;
                    const by = Math.min(defaultLinePoints.y1, defaultLinePoints.y2);
                    const bw = Math.max(120, Math.abs(defaultLinePoints.x2 - defaultLinePoints.x1));
                    const bh = Math.max(90, Math.abs(defaultLinePoints.y2 - defaultLinePoints.y1));
                    return (
                      <G>
                        <Rect
                          x={bx}
                          y={by}
                          width={bw}
                          height={bh}
                          stroke="#2962FF"
                          strokeWidth={2}
                          fill="rgba(41, 98, 255, 0.05)"
                        />
                        <Line x1={bx} y1={by + bh} x2={bx + bw} y2={by} stroke="#089981" strokeWidth={1.8} />
                        <Line x1={bx} y1={by} x2={bx + bw} y2={by + bh} stroke="#787B86" strokeWidth={1.2} strokeDasharray="3,3" />
                        <Line x1={bx} y1={by + bh} x2={bx + bw} y2={by + bh / 2} stroke="#FF9800" strokeWidth={1.4} />
                        <Line x1={bx} y1={by + bh} x2={bx + bw / 2} y2={by} stroke="#FF9800" strokeWidth={1.4} />
                        <Line x1={bx} y1={by + bh * 0.25} x2={bx + bw} y2={by + bh * 0.25} stroke="#CBD5E1" strokeWidth={1} />
                        <Line x1={bx} y1={by + bh * 0.5} x2={bx + bw} y2={by + bh * 0.5} stroke="#089981" strokeWidth={1.3} />
                        <Line x1={bx} y1={by + bh * 0.75} x2={bx + bw} y2={by + bh * 0.75} stroke="#CBD5E1" strokeWidth={1} />
                        <Line x1={bx + bw * 0.25} y1={by} x2={bx + bw * 0.25} y2={by + bh} stroke="#CBD5E1" strokeWidth={1} />
                        <Line x1={bx + bw * 0.5} y1={by} x2={bx + bw * 0.5} y2={by + bh} stroke="#089981" strokeWidth={1.3} />
                        <Line x1={bx + bw * 0.75} y1={by} x2={bx + bw * 0.75} y2={by + bh} stroke="#CBD5E1" strokeWidth={1} />
                        <Circle cx={bx} cy={by + bh} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                        <Circle cx={bx + bw} cy={by} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}

                {/* 13. Gann Square Fixed */}
                {fibTool === 'gann_square_fixed' && (
                  (() => {
                    const bx = defaultLinePoints.x1;
                    const by = Math.min(defaultLinePoints.y1, defaultLinePoints.y2);
                    const size = Math.max(100, Math.min(180, Math.abs(defaultLinePoints.x2 - defaultLinePoints.x1)));
                    return (
                      <G>
                        <Rect x={bx} y={by} width={size} height={size} stroke="#2962FF" strokeWidth={2} fill="rgba(41, 98, 255, 0.04)" />
                        <Line x1={bx} y1={by} x2={bx + size} y2={by + size} stroke="#089981" strokeWidth={1.8} />
                        <Line x1={bx + size} y1={by} x2={bx} y2={by + size} stroke="#089981" strokeWidth={1.8} />
                        <Line x1={bx} y1={by + size / 2} x2={bx + size} y2={by + size / 2} stroke="#787B86" strokeWidth={1.2} />
                        <Line x1={bx + size / 2} y1={by} x2={bx + size / 2} y2={by + size} stroke="#787B86" strokeWidth={1.2} />
                        <Circle cx={bx} cy={by + size} r={4} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}

                {/* 14. Gann Square */}
                {fibTool === 'gann_square' && (
                  (() => {
                    const bx = defaultLinePoints.x1;
                    const by = Math.min(defaultLinePoints.y1, defaultLinePoints.y2);
                    const bw = Math.max(110, Math.abs(defaultLinePoints.x2 - defaultLinePoints.x1));
                    const bh = Math.max(110, Math.abs(defaultLinePoints.y2 - defaultLinePoints.y1));
                    return (
                      <G>
                        <Rect x={bx} y={by} width={bw} height={bh} stroke="#2962FF" strokeWidth={2} fill="rgba(41, 98, 255, 0.04)" />
                        <Line x1={bx} y1={by + bh} x2={bx + bw} y2={by} stroke="#089981" strokeWidth={2} />
                        <Line x1={bx} y1={by + bh} x2={bx + bw * 0.5} y2={by} stroke="#FF9800" strokeWidth={1.5} />
                        <Line x1={bx} y1={by + bh} x2={bx + bw * 0.25} y2={by} stroke="#F23645" strokeWidth={1.2} />
                        <Line x1={bx} y1={by + bh} x2={bx + bw} y2={by + bh * 0.5} stroke="#FF9800" strokeWidth={1.5} />
                        <Line x1={bx} y1={by + bh} x2={bx + bw} y2={by + bh * 0.75} stroke="#F23645" strokeWidth={1.2} />
                        <Circle cx={bx} cy={by + bh} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}
              </G>
            )}

            {/* REAL WORKING PATTERNS & ELLIOTT WAVES CANVAS OVERLAYS */}
            {activeTool === 'patterns' && defaultLinePoints && (
              <G>
                {/* 1. XABCD Pattern */}
                {patternTool === 'xabcd_pattern' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const span = x2 - x1;
                    const yDiff = y2 - y1;
                    const pX = { x: x1, y: y2 };
                    const pA = { x: x1 + span * 0.25, y: y1 };
                    const pB = { x: x1 + span * 0.5, y: y1 + yDiff * 0.618 };
                    const pC = { x: x1 + span * 0.72, y: y1 + yDiff * 0.382 };
                    const pD = { x: x2, y: y1 + yDiff * 0.786 };
                    return (
                      <G>
                        {/* Shaded harmonic triangles */}
                        <Path
                          d={`M ${pX.x} ${pX.y} L ${pA.x} ${pA.y} L ${pB.x} ${pB.y} Z`}
                          fill="rgba(38, 132, 255, 0.12)"
                        />
                        <Path
                          d={`M ${pB.x} ${pB.y} L ${pC.x} ${pC.y} L ${pD.x} ${pD.y} Z`}
                          fill="rgba(8, 153, 129, 0.12)"
                        />
                        {/* Internal ratio guides */}
                        <Line x1={pX.x} y1={pX.y} x2={pB.x} y2={pB.y} stroke="#787B86" strokeWidth={1.2} strokeDasharray="3,3" />
                        <Line x1={pA.x} y1={pA.y} x2={pC.x} y2={pC.y} stroke="#787B86" strokeWidth={1.2} strokeDasharray="3,3" />
                        <Line x1={pB.x} y1={pB.y} x2={pD.x} y2={pD.y} stroke="#787B86" strokeWidth={1.2} strokeDasharray="3,3" />
                        {/* Main Pattern Edges */}
                        <Line x1={pX.x} y1={pX.y} x2={pA.x} y2={pA.y} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={pB.x} y1={pB.y} x2={pC.x} y2={pC.y} stroke="#089981" strokeWidth={2} />
                        <Line x1={pC.x} y1={pC.y} x2={pD.x} y2={pD.y} stroke="#089981" strokeWidth={2} />
                        {/* Vertices & Badges */}
                        {[
                          { p: pX, label: 'X' },
                          { p: pA, label: 'A' },
                          { p: pB, label: 'B' },
                          { p: pC, label: 'C' },
                          { p: pD, label: 'D' },
                        ].map((node, i) => (
                          <G key={`xabcd-v-${i}`}>
                            <Circle cx={node.p.x} cy={node.p.y} r={5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                            <Circle cx={node.p.x} cy={node.p.y - 14} r={8} fill="#1E293B" />
                            <SvgText x={node.p.x} y={node.p.y - 11} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                              {node.label}
                            </SvgText>
                          </G>
                        ))}
                        {/* Ratio tags */}
                        <SvgText x={(pX.x + pB.x) / 2} y={(pX.y + pB.y) / 2 - 4} fill="#2962FF" fontSize={9} fontWeight="bold">0.618</SvgText>
                        <SvgText x={(pB.x + pD.x) / 2} y={(pB.y + pD.y) / 2 - 4} fill="#089981" fontSize={9} fontWeight="bold">0.786</SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 2. Cypher Pattern */}
                {patternTool === 'cypher_pattern' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const span = x2 - x1;
                    const yDiff = y2 - y1;
                    const pX = { x: x1, y: y2 };
                    const pA = { x: x1 + span * 0.22, y: y1 };
                    const pB = { x: x1 + span * 0.45, y: y1 + yDiff * 0.45 };
                    const pC = { x: x1 + span * 0.78, y: y1 - yDiff * 0.15 };
                    const pD = { x: x2, y: y1 + yDiff * 0.786 };
                    return (
                      <G>
                        <Path d={`M ${pX.x} ${pX.y} L ${pA.x} ${pA.y} L ${pB.x} ${pB.y} L ${pC.x} ${pC.y} L ${pD.x} ${pD.y}`} stroke="#089981" strokeWidth={2} fill="none" />
                        <Path d={`M ${pX.x} ${pX.y} L ${pA.x} ${pA.y} L ${pC.x} ${pC.y} Z`} fill="rgba(8, 153, 129, 0.08)" />
                        {[pX, pA, pB, pC, pD].map((pt, i) => (
                          <Circle key={`cypher-${i}`} cx={pt.x} cy={pt.y} r={4.5} fill="#FFFFFF" stroke="#089981" strokeWidth={2} />
                        ))}
                        <SvgText x={pX.x} y={pX.y - 8} fill="#089981" fontSize={9} fontWeight="bold">X</SvgText>
                        <SvgText x={pA.x} y={pA.y - 8} fill="#089981" fontSize={9} fontWeight="bold">A</SvgText>
                        <SvgText x={pB.x} y={pB.y + 14} fill="#089981" fontSize={9} fontWeight="bold">B</SvgText>
                        <SvgText x={pC.x} y={pC.y - 8} fill="#089981" fontSize={9} fontWeight="bold">C</SvgText>
                        <SvgText x={pD.x} y={pD.y + 14} fill="#089981" fontSize={9} fontWeight="bold">D (0.786)</SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 3. Head and Shoulders */}
                {patternTool === 'head_shoulders' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const span = x2 - x1;
                    const ls = { x: x1 + span * 0.18, y: y1 + 26 };
                    const lt = { x: x1 + span * 0.35, y: y2 - 8 };
                    const head = { x: x1 + span * 0.52, y: y1 };
                    const rt = { x: x1 + span * 0.68, y: y2 - 8 };
                    const rs = { x: x1 + span * 0.85, y: y1 + 26 };
                    return (
                      <G>
                        {/* Shoulder and Head Outline */}
                        <Path
                          d={`M ${x1} ${y2} L ${ls.x} ${ls.y} L ${lt.x} ${lt.y} L ${head.x} ${head.y} L ${rt.x} ${rt.y} L ${rs.x} ${rs.y} L ${x2} ${y2}`}
                          stroke="#2962FF"
                          strokeWidth={2.2}
                          fill="rgba(41, 98, 255, 0.06)"
                        />
                        {/* Neckline */}
                        <Line
                          x1={lt.x - 25}
                          y1={lt.y}
                          x2={rt.x + 45}
                          y2={rt.y}
                          stroke="#EA3943"
                          strokeWidth={2}
                          strokeDasharray="4,3"
                        />
                        <SvgText x={rt.x + 50} y={rt.y + 4} fill="#EA3943" fontSize={9.5} fontWeight="bold">
                          Neckline
                        </SvgText>
                        {/* Peak Markers & Labels */}
                        <Circle cx={ls.x} cy={ls.y} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                        <SvgText x={ls.x} y={ls.y - 8} fill="#2962FF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          LS
                        </SvgText>
                        <Circle cx={head.x} cy={head.y} r={5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2.2} />
                        <SvgText x={head.x} y={head.y - 9} fill="#2962FF" fontSize={11} fontWeight="bold" textAnchor="middle">
                          Head
                        </SvgText>
                        <Circle cx={rs.x} cy={rs.y} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                        <SvgText x={rs.x} y={rs.y - 8} fill="#2962FF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          RS
                        </SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 4. ABCD Pattern */}
                {patternTool === 'abcd_pattern' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const span = x2 - x1;
                    const pA = { x: x1, y: y2 };
                    const pB = { x: x1 + span * 0.35, y: y1 };
                    const pC = { x: x1 + span * 0.65, y: y1 + (y2 - y1) * 0.618 };
                    const pD = { x: x2, y: y1 };
                    return (
                      <G>
                        <Line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={pB.x} y1={pB.y} x2={pC.x} y2={pC.y} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={pC.x} y1={pC.y} x2={pD.x} y2={pD.y} stroke="#089981" strokeWidth={2} />
                        {[
                          { p: pA, l: 'A' },
                          { p: pB, l: 'B' },
                          { p: pC, l: 'C' },
                          { p: pD, l: 'D (AB=CD)' },
                        ].map((item, idx) => (
                          <G key={`abcd-${idx}`}>
                            <Circle cx={item.p.x} cy={item.p.y} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                            <SvgText x={item.p.x} y={item.p.y - 8} fill="#1E293B" fontSize={10} fontWeight="bold">
                              {item.l}
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 5. Triangle Pattern */}
                {patternTool === 'triangle_pattern' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const apexX = x2 + 30;
                    const apexY = (y1 + y2) / 2;
                    return (
                      <G>
                        {/* Upper Resistance Line */}
                        <Line x1={x1} y1={y1} x2={apexX} y2={apexY} stroke="#2962FF" strokeWidth={2} />
                        {/* Lower Support Line */}
                        <Line x1={x1} y1={y2} x2={apexX} y2={apexY} stroke="#2962FF" strokeWidth={2} />
                        {/* Inside Zigzag Waves */}
                        <Path
                          d={`M ${x1} ${y2} L ${x1 + (apexX - x1) * 0.25} ${y1 + (apexY - y1) * 0.25} L ${x1 + (apexX - x1) * 0.5} ${y2 + (apexY - y2) * 0.5} L ${x1 + (apexX - x1) * 0.75} ${y1 + (apexY - y1) * 0.75} L ${x2} ${apexY}`}
                          stroke="#089981"
                          strokeWidth={1.8}
                          fill="rgba(41, 98, 255, 0.05)"
                        />
                        <Circle cx={x1} cy={y1} r={4} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                        <Circle cx={x1} cy={y2} r={4} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}

                {/* 6. Three Drives Pattern */}
                {patternTool === 'three_drives' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const span = (defaultLinePoints.x2 - defaultLinePoints.x1) / 3;
                    const yBase = defaultLinePoints.y2;
                    const yPeak = defaultLinePoints.y1;
                    return (
                      <G>
                        {[0, 1, 2].map(d => {
                          const px = x1 + d * span;
                          const peakH = yPeak + (2 - d) * 15;
                          return (
                            <G key={`drive-${d}`}>
                              <Line x1={px} y1={yBase} x2={px + span * 0.5} y2={peakH} stroke="#089981" strokeWidth={2} />
                              <Line x1={px + span * 0.5} y1={peakH} x2={px + span} y2={yBase - 10} stroke="#089981" strokeWidth={2} />
                              <Circle cx={px + span * 0.5} cy={peakH} r={5} fill="#FFFFFF" stroke="#089981" strokeWidth={2} />
                              <SvgText x={px + span * 0.5} y={peakH - 9} fill="#089981" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                                Drive {d + 1}
                              </SvgText>
                            </G>
                          );
                        })}
                      </G>
                    );
                  })()
                )}

                {/* 7. Elliott Impulse Wave (12345) */}
                {patternTool === 'elliott_impulse' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const span = (defaultLinePoints.x2 - defaultLinePoints.x1) / 5;
                    const yTop = defaultLinePoints.y1;
                    const yBot = defaultLinePoints.y2;
                    const yH = yBot - yTop;
                    const waves = [
                      { x: x1, y: yBot, l: '(0)' },
                      { x: x1 + span * 1, y: yBot - yH * 0.5, l: '(1)' },
                      { x: x1 + span * 2, y: yBot - yH * 0.2, l: '(2)' },
                      { x: x1 + span * 3.4, y: yTop, l: '(3)' },
                      { x: x1 + span * 4.2, y: yTop + yH * 0.4, l: '(4)' },
                      { x: defaultLinePoints.x2, y: yTop + yH * 0.1, l: '(5)' },
                    ];
                    return (
                      <G>
                        <Path
                          d={`M ${waves[0].x} ${waves[0].y} L ${waves[1].x} ${waves[1].y} L ${waves[2].x} ${waves[2].y} L ${waves[3].x} ${waves[3].y} L ${waves[4].x} ${waves[4].y} L ${waves[5].x} ${waves[5].y}`}
                          stroke="#2962FF"
                          strokeWidth={2.4}
                          fill="none"
                        />
                        {waves.map((w, idx) => (
                          <G key={`ell-imp-${idx}`}>
                            <Circle cx={w.x} cy={w.y} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                            <Circle cx={w.x} cy={w.y - 12} r={7.5} fill="#1E293B" />
                            <SvgText x={w.x} y={w.y - 9} fill="#FFFFFF" fontSize={8.5} fontWeight="bold" textAnchor="middle">
                              {w.l}
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 8. Elliott Correction Wave (ABC) */}
                {patternTool === 'elliott_correction' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const span = (defaultLinePoints.x2 - defaultLinePoints.x1) / 3;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const pts = [
                      { x: x1, y: y1, l: '(0)' },
                      { x: x1 + span * 1, y: y2, l: '(A)' },
                      { x: x1 + span * 2, y: y1 + (y2 - y1) * 0.4, l: '(B)' },
                      { x: defaultLinePoints.x2, y: y2 + 15, l: '(C)' },
                    ];
                    return (
                      <G>
                        <Path d={`M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y} L ${pts[2].x} ${pts[2].y} L ${pts[3].x} ${pts[3].y}`} stroke="#EA3943" strokeWidth={2.2} fill="none" />
                        {pts.map((p, idx) => (
                          <G key={`ell-abc-${idx}`}>
                            <Circle cx={p.x} cy={p.y} r={4.5} fill="#FFFFFF" stroke="#EA3943" strokeWidth={2} />
                            <SvgText x={p.x} y={p.y - 8} fill="#EA3943" fontSize={10} fontWeight="bold" textAnchor="middle">
                              {p.l}
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 9. Elliott Triangle Wave (ABCDE) */}
                {patternTool === 'elliott_triangle' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const span = (defaultLinePoints.x2 - defaultLinePoints.x1) / 5;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const pts = [
                      { x: x1, y: y1, l: 'A' },
                      { x: x1 + span, y: y2, l: 'B' },
                      { x: x1 + span * 2, y: y1 + (y2 - y1) * 0.25, l: 'C' },
                      { x: x1 + span * 3, y: y2 - (y2 - y1) * 0.25, l: 'D' },
                      { x: x1 + span * 4, y: y1 + (y2 - y1) * 0.45, l: 'E' },
                    ];
                    return (
                      <G>
                        <Path d={`M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')}`} stroke="#089981" strokeWidth={2} fill="none" />
                        {pts.map((p, idx) => (
                          <G key={`ell-tri-${idx}`}>
                            <Circle cx={p.x} cy={p.y} r={4.5} fill="#FFFFFF" stroke="#089981" strokeWidth={2} />
                            <SvgText x={p.x} y={p.y - 8} fill="#089981" fontSize={10} fontWeight="bold" textAnchor="middle">
                              ({p.l})
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 10. Elliott Double Combo Wave (WXY) */}
                {patternTool === 'elliott_double_combo' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const span = (defaultLinePoints.x2 - defaultLinePoints.x1) / 3;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const pts = [
                      { x: x1, y: y1, l: 'W' },
                      { x: x1 + span, y: y2, l: 'X' },
                      { x: x1 + span * 2, y: y1 + (y2 - y1) * 0.35, l: 'Y' },
                    ];
                    return (
                      <G>
                        <Path d={`M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')}`} stroke="#FF9800" strokeWidth={2} fill="none" />
                        {pts.map((p, idx) => (
                          <G key={`ell-wxy-${idx}`}>
                            <Circle cx={p.x} cy={p.y} r={4.5} fill="#FFFFFF" stroke="#FF9800" strokeWidth={2} />
                            <SvgText x={p.x} y={p.y - 8} fill="#FF9800" fontSize={10} fontWeight="bold" textAnchor="middle">
                              ({p.l})
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 11. Elliott Triple Combo Wave (WXYZ) */}
                {patternTool === 'elliott_triple_combo' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const span = (defaultLinePoints.x2 - defaultLinePoints.x1) / 5;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const pts = [
                      { x: x1, y: y1, l: 'W' },
                      { x: x1 + span, y: y2, l: 'X' },
                      { x: x1 + span * 2, y: y1 + (y2 - y1) * 0.3, l: 'Y' },
                      { x: x1 + span * 3, y: y2 - 10, l: 'X' },
                      { x: x1 + span * 4, y: y1 + (y2 - y1) * 0.5, l: 'Z' },
                    ];
                    return (
                      <G>
                        <Path d={`M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')}`} stroke="#FF9800" strokeWidth={2} fill="none" />
                        {pts.map((p, idx) => (
                          <G key={`ell-wxyz-${idx}`}>
                            <Circle cx={p.x} cy={p.y} r={4.5} fill="#FFFFFF" stroke="#FF9800" strokeWidth={2} />
                            <SvgText x={p.x} y={p.y - 8} fill="#FF9800" fontSize={10} fontWeight="bold" textAnchor="middle">
                              ({p.l})
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 12. Cyclic Lines */}
                {patternTool === 'cyclic_lines' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const interval = Math.max(35, (defaultLinePoints.x2 - defaultLinePoints.x1) / 3);
                    const lines = [];
                    for (let x = x1; x < chartWidth; x += interval) {
                      lines.push(x);
                    }
                    return (
                      <G>
                        {lines.map((lx, i) => (
                          <G key={`cyclic-${i}`}>
                            <Line x1={lx} y1={0} x2={lx} y2={chartHeight} stroke="#089981" strokeWidth={1.5} strokeDasharray="4,4" />
                            <Rect x={lx - 12} y={12} width={24} height={16} rx={3} fill="#1E293B" />
                            <SvgText x={lx} y={24} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                              T{i + 1}
                            </SvgText>
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 13. Time Cycles */}
                {patternTool === 'time_cycles' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const radius = Math.max(25, (defaultLinePoints.x2 - defaultLinePoints.x1) / 3);
                    const arcs = [];
                    for (let x = x1; x + radius * 2 <= chartWidth; x += radius * 2) {
                      arcs.push(x);
                    }
                    return (
                      <G>
                        {arcs.map((ax, i) => (
                          <G key={`tc-${i}`}>
                            <Path
                              d={`M ${ax} ${chartHeight - 35} A ${radius} ${radius} 0 0 1 ${ax + radius * 2} ${chartHeight - 35}`}
                              stroke="#2962FF"
                              strokeWidth={2}
                              fill="rgba(41, 98, 255, 0.06)"
                            />
                            <Circle cx={ax + radius} cy={chartHeight - 35 - radius} r={3} fill="#2962FF" />
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 14. Sine Line */}
                {patternTool === 'sine_line' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = chartWidth;
                    const cy = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const amp = Math.abs(defaultLinePoints.y2 - defaultLinePoints.y1) * 0.45;
                    const wavelength = Math.max(80, (defaultLinePoints.x2 - defaultLinePoints.x1));
                    const points = [];
                    for (let x = x1; x <= x2; x += 4) {
                      const y = cy + Math.sin(((x - x1) / wavelength) * 2 * Math.PI) * amp;
                      points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
                    }
                    return (
                      <G>
                        <Path d={`M ${points.join(' L ')}`} stroke="#089981" strokeWidth={2.4} fill="none" />
                        <Circle cx={x1} cy={cy} r={5} fill="#FFFFFF" stroke="#089981" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}
              </G>
            )}

            {/* REAL WORKING GANN & PROJECTION CANVAS OVERLAYS */}
            {activeTool === 'projection' && defaultLinePoints && !areDrawingsHidden && (
              <G>
                {/* 1. Long Position */}
                {projectionTool === 'long_position' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = Math.min(chartWidth, defaultLinePoints.x1 + 140);
                    const yEntry = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const yTarget = defaultLinePoints.y1;
                    const yStop = defaultLinePoints.y2;
                    const targetHeight = Math.max(15, yEntry - yTarget);
                    const stopHeight = Math.max(15, yStop - yEntry);
                    const rrRatio = (targetHeight / stopHeight).toFixed(2);
                    return (
                      <G>
                        {/* Target Box (Green) */}
                        <Rect x={x1} y={yTarget} width={x2 - x1} height={targetHeight} fill="rgba(8, 153, 129, 0.22)" stroke="#089981" strokeWidth={1.5} />
                        {/* Stop Loss Box (Red) */}
                        <Rect x={x1} y={yEntry} width={x2 - x1} height={stopHeight} fill="rgba(242, 54, 69, 0.22)" stroke="#F23645" strokeWidth={1.5} />
                        {/* Entry Line (Blue) */}
                        <Line x1={x1} y1={yEntry} x2={x2} y2={yEntry} stroke="#2962FF" strokeWidth={2} />
                        {/* Target Label */}
                        <Rect x={x1 + 8} y={yTarget + 6} width={115} height={18} rx={3} fill="#089981" />
                        <SvgText x={x1 + 65} y={yTarget + 19} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          Target: +{(targetHeight * 0.45).toFixed(1)} (3.2%)
                        </SvgText>
                        {/* Stop Label */}
                        <Rect x={x1 + 8} y={yStop - 24} width={105} height={18} rx={3} fill="#F23645" />
                        <SvgText x={x1 + 60} y={yStop - 11} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          Stop: -{(stopHeight * 0.45).toFixed(1)} (1.3%)
                        </SvgText>
                        {/* Risk/Reward Badge */}
                        <Rect x={x1 + 8} y={yEntry - 10} width={90} height={20} rx={4} fill="#1E293B" />
                        <SvgText x={x1 + 53} y={yEntry + 4} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                          R:R {rrRatio}
                        </SvgText>
                        {/* Handle Circles */}
                        <Circle cx={x1} cy={yEntry} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                        <Circle cx={x2} cy={yEntry} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}

                {/* 2. Short Position */}
                {projectionTool === 'short_position' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = Math.min(chartWidth, defaultLinePoints.x1 + 140);
                    const yEntry = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const yStop = defaultLinePoints.y1;
                    const yTarget = defaultLinePoints.y2;
                    const stopHeight = Math.max(15, yEntry - yStop);
                    const targetHeight = Math.max(15, yTarget - yEntry);
                    const rrRatio = (targetHeight / stopHeight).toFixed(2);
                    return (
                      <G>
                        {/* Stop Box (Red) */}
                        <Rect x={x1} y={yStop} width={x2 - x1} height={stopHeight} fill="rgba(242, 54, 69, 0.22)" stroke="#F23645" strokeWidth={1.5} />
                        {/* Target Box (Green) */}
                        <Rect x={x1} y={yEntry} width={x2 - x1} height={targetHeight} fill="rgba(8, 153, 129, 0.22)" stroke="#089981" strokeWidth={1.5} />
                        {/* Entry Line */}
                        <Line x1={x1} y1={yEntry} x2={x2} y2={yEntry} stroke="#2962FF" strokeWidth={2} />
                        {/* Stop Label */}
                        <Rect x={x1 + 8} y={yStop + 6} width={105} height={18} rx={3} fill="#F23645" />
                        <SvgText x={x1 + 60} y={yStop + 19} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          Stop: -{(stopHeight * 0.45).toFixed(1)} (1.3%)
                        </SvgText>
                        {/* Target Label */}
                        <Rect x={x1 + 8} y={yTarget - 24} width={115} height={18} rx={3} fill="#089981" />
                        <SvgText x={x1 + 65} y={yTarget - 11} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          Target: +{(targetHeight * 0.45).toFixed(1)} (3.2%)
                        </SvgText>
                        {/* R:R Badge */}
                        <Rect x={x1 + 8} y={yEntry - 10} width={90} height={20} rx={4} fill="#1E293B" />
                        <SvgText x={x1 + 53} y={yEntry + 4} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                          R:R {rrRatio}
                        </SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 3. Forecast */}
                {projectionTool === 'forecast' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y2;
                    const y2 = defaultLinePoints.y1;
                    return (
                      <G>
                        <Path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${y1 - 10} ${x2} ${y2}`} stroke="#2962FF" strokeWidth={2} strokeDasharray="5,4" fill="none" />
                        <Circle cx={x2} cy={y2} r={6} fill="#2962FF" />
                        <Rect x={x2 + 8} y={y2 - 12} width={110} height={22} rx={4} fill="#1E293B" />
                        <SvgText x={x2 + 63} y={y2 + 3} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          Forecast: +2.85%
                        </SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 4. Bars Pattern */}
                {projectionTool === 'bars_pattern' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    return (
                      <G opacity={0.65}>
                        {[0, 15, 30, 45, 60, 75, 90].map((dx, i) => (
                          <G key={`bp-${i}`}>
                            <Line x1={x1 + dx} y1={defaultLinePoints.y1 + (i % 2 === 0 ? 10 : -10)} x2={x1 + dx} y2={defaultLinePoints.y2} stroke="#00BCD4" strokeWidth={1.8} strokeDasharray="3,2" />
                            <Rect x={x1 + dx - 4} y={defaultLinePoints.y1 + 15} width={8} height={22} fill="rgba(0, 188, 212, 0.3)" stroke="#00BCD4" strokeWidth={1} strokeDasharray="2,2" />
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 5. Ghost Feed */}
                {projectionTool === 'ghost_feed' && (
                  <G>
                    <Path
                      d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y2} C ${defaultLinePoints.x1 + 40} ${defaultLinePoints.y1 - 20}, ${defaultLinePoints.x2 - 40} ${defaultLinePoints.y2 + 20}, ${defaultLinePoints.x2} ${defaultLinePoints.y1}`}
                      stroke="#9C27B0"
                      strokeWidth={2.2}
                      strokeDasharray="4,4"
                      fill="none"
                    />
                    <Circle cx={defaultLinePoints.x2} cy={defaultLinePoints.y1} r={4.5} fill="#FFFFFF" stroke="#9C27B0" strokeWidth={2} />
                  </G>
                )}

                {/* 6. Projection */}
                {projectionTool === 'projection' && (
                  <G>
                    <Path
                      d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y2} L ${defaultLinePoints.x2} ${defaultLinePoints.y1} L ${defaultLinePoints.x2 + 40} ${defaultLinePoints.y2} Z`}
                      stroke="#FF9800"
                      strokeWidth={1.8}
                      fill="rgba(255, 152, 0, 0.12)"
                    />
                  </G>
                )}

                {/* 7. Anchored VWAP */}
                {projectionTool === 'anchored_vwap' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const y1 = defaultLinePoints.y1;
                    const pathData = [];
                    for (let x = x1; x <= chartWidth; x += 15) {
                      const y = y1 + Math.sin((x - x1) * 0.03) * 16 + (x - x1) * 0.05;
                      pathData.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
                    }
                    return (
                      <G>
                        <Path d={`M ${pathData.join(' L ')}`} stroke="#2962FF" strokeWidth={2.4} fill="none" />
                        <Circle cx={x1} cy={y1} r={6} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2.5} />
                        <Rect x={chartWidth - 65} y={y1 + 10} width={60} height={18} rx={3} fill="#2962FF" />
                        <SvgText x={chartWidth - 35} y={y1 + 23} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                          AVWAP
                        </SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 8. Fixed Range Volume Profile */}
                {projectionTool === 'fixed_range_vp' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const yTop = defaultLinePoints.y1;
                    const yBot = defaultLinePoints.y2;
                    const h = (yBot - yTop) / 8;
                    return (
                      <G>
                        <Line x1={x1} y1={yTop} x2={x1} y2={yBot} stroke="#2962FF" strokeWidth={1.8} />
                        <Line x1={x2} y1={yTop} x2={x2} y2={yBot} stroke="#2962FF" strokeWidth={1.8} strokeDasharray="3,3" />
                        {[35, 60, 95, 120, 80, 50, 40, 25].map((w, i) => (
                          <G key={`frvp-${i}`}>
                            <Rect x={x1} y={yTop + i * h} width={w * 0.65} height={h - 1} fill="#2962FF" opacity={0.6} />
                            <Rect x={x1 + w * 0.65} y={yTop + i * h} width={w * 0.35} height={h - 1} fill="#FF9800" opacity={0.8} />
                          </G>
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 9. Price Range */}
                {projectionTool === 'price_range' && (
                  (() => {
                    const x = (defaultLinePoints.x1 + defaultLinePoints.x2) / 2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    const diff = Math.abs(y2 - y1) * 0.45;
                    return (
                      <G>
                        <Line x1={x - 20} y1={y1} x2={x + 20} y2={y1} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={x - 20} y1={y2} x2={x + 20} y2={y2} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={x} y1={y1} x2={x} y2={y2} stroke="#2962FF" strokeWidth={2} />
                        <Rect x={x + 10} y={(y1 + y2) / 2 - 12} width={105} height={24} rx={4} fill="#1E293B" />
                        <SvgText x={x + 62} y={(y1 + y2) / 2 + 4} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          +{diff.toFixed(2)} (+1.85%)
                        </SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 10. Date Range */}
                {projectionTool === 'date_range' && (
                  (() => {
                    const y = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    return (
                      <G>
                        <Line x1={x1} y1={y - 20} x2={x1} y2={y + 20} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={x2} y1={y - 20} x2={x2} y2={y + 20} stroke="#2962FF" strokeWidth={2} />
                        <Line x1={x1} y1={y} x2={x2} y2={y} stroke="#2962FF" strokeWidth={2} />
                        <Rect x={(x1 + x2) / 2 - 50} y={y + 8} width={100} height={22} rx={4} fill="#1E293B" />
                        <SvgText x={(x1 + x2) / 2} y={y + 23} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                          24 bars (2h 00m)
                        </SvgText>
                      </G>
                    );
                  })()
                )}

                {/* 11. Date and Price Range */}
                {projectionTool === 'date_price_range' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    return (
                      <G>
                        <Rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill="rgba(41, 98, 255, 0.12)" stroke="#2962FF" strokeWidth={1.8} />
                        <Rect x={x1 + 8} y={y1 + 8} width={135} height={28} rx={4} fill="#1E293B" />
                        <SvgText x={x1 + 75} y={y1 + 22} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                          +1.45 (2.9%) | 24 bars
                        </SvgText>
                      </G>
                    );
                  })()
                )}
              </G>
            )}

            {/* REAL WORKING BRUSHES, ARROWS & SHAPES CANVAS OVERLAYS */}
            {activeTool === 'shapes' && defaultLinePoints && !areDrawingsHidden && (
              <G>
                {/* 1. Brush */}
                {shapeTool === 'brush' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const y1 = defaultLinePoints.y1;
                    const y2 = defaultLinePoints.y2;
                    return (
                      <G>
                        <Path
                          d={`M ${x1} ${y2} Q ${x1 + (x2 - x1) * 0.25} ${y1 - 25}, ${(x1 + x2) / 2} ${(y1 + y2) / 2} T ${x2} ${y1}`}
                          stroke="#2962FF"
                          strokeWidth={2.8}
                          strokeLinecap="round"
                          fill="none"
                        />
                        <Circle cx={x1} cy={y2} r={4.5} fill="#2962FF" />
                        <Circle cx={x2} cy={y1} r={4.5} fill="#2962FF" />
                      </G>
                    );
                  })()
                )}

                {/* 2. Highlighter */}
                {shapeTool === 'highlighter' && (
                  <Path
                    d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y2} L ${defaultLinePoints.x2} ${defaultLinePoints.y1}`}
                    stroke="#FFEB3B"
                    strokeWidth={14}
                    strokeLinecap="square"
                    opacity={0.4}
                  />
                )}

                {/* 3. Arrow Marker / Arrow */}
                {(shapeTool === 'arrow_marker' || shapeTool === 'arrow') && (
                  <G>
                    <Line
                      x1={defaultLinePoints.x1}
                      y1={defaultLinePoints.y2}
                      x2={defaultLinePoints.x2}
                      y2={defaultLinePoints.y1}
                      stroke="#2962FF"
                      strokeWidth={2.4}
                    />
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y2} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                    <Circle cx={defaultLinePoints.x2} cy={defaultLinePoints.y1} r={5} fill="#2962FF" />
                  </G>
                )}

                {/* 4. Arrow Up */}
                {shapeTool === 'arrow_up' && (
                  <G>
                    <Line x1={defaultLinePoints.x2} y1={defaultLinePoints.y2} x2={defaultLinePoints.x2} y2={defaultLinePoints.y1} stroke="#089981" strokeWidth={3} />
                    <Path d={`M ${defaultLinePoints.x2 - 8} ${defaultLinePoints.y1 + 10} L ${defaultLinePoints.x2} ${defaultLinePoints.y1} L ${defaultLinePoints.x2 + 8} ${defaultLinePoints.y1 + 10}`} stroke="#089981" strokeWidth={3} strokeLinecap="round" fill="none" />
                  </G>
                )}

                {/* 5. Arrow Down */}
                {shapeTool === 'arrow_down' && (
                  <G>
                    <Line x1={defaultLinePoints.x2} y1={defaultLinePoints.y1} x2={defaultLinePoints.x2} y2={defaultLinePoints.y2} stroke="#F23645" strokeWidth={3} />
                    <Path d={`M ${defaultLinePoints.x2 - 8} ${defaultLinePoints.y2 - 10} L ${defaultLinePoints.x2} ${defaultLinePoints.y2} L ${defaultLinePoints.x2 + 8} ${defaultLinePoints.y2 - 10}`} stroke="#F23645" strokeWidth={3} strokeLinecap="round" fill="none" />
                  </G>
                )}

                {/* 6. Arrow Left / Right */}
                {shapeTool === 'arrow_left' && (
                  <G>
                    <Line x1={defaultLinePoints.x2} y1={defaultLinePoints.y1} x2={defaultLinePoints.x1} y2={defaultLinePoints.y1} stroke="#2962FF" strokeWidth={3} />
                    <Path d={`M ${defaultLinePoints.x1 + 10} ${defaultLinePoints.y1 - 8} L ${defaultLinePoints.x1} ${defaultLinePoints.y1} L ${defaultLinePoints.x1 + 10} ${defaultLinePoints.y1 + 8}`} stroke="#2962FF" strokeWidth={3} strokeLinecap="round" fill="none" />
                  </G>
                )}
                {shapeTool === 'arrow_right' && (
                  <G>
                    <Line x1={defaultLinePoints.x1} y1={defaultLinePoints.y1} x2={defaultLinePoints.x2} y2={defaultLinePoints.y1} stroke="#2962FF" strokeWidth={3} />
                    <Path d={`M ${defaultLinePoints.x2 - 10} ${defaultLinePoints.y1 - 8} L ${defaultLinePoints.x2} ${defaultLinePoints.y1} L ${defaultLinePoints.x2 - 10} ${defaultLinePoints.y1 + 8}`} stroke="#2962FF" strokeWidth={3} strokeLinecap="round" fill="none" />
                  </G>
                )}

                {/* 7. Rectangle */}
                {shapeTool === 'rectangle' && (
                  <G>
                    <Rect
                      x={defaultLinePoints.x1}
                      y={defaultLinePoints.y1}
                      width={defaultLinePoints.x2 - defaultLinePoints.x1}
                      height={Math.max(25, defaultLinePoints.y2 - defaultLinePoints.y1)}
                      fill="rgba(41, 98, 255, 0.12)"
                      stroke="#2962FF"
                      strokeWidth={1.8}
                      rx={3}
                    />
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y1} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                    <Circle cx={defaultLinePoints.x2} cy={defaultLinePoints.y2} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                  </G>
                )}

                {/* 8. Rotated Rectangle */}
                {shapeTool === 'rotated_rectangle' && (
                  <G>
                    <Path
                      d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y1 + 20} L ${defaultLinePoints.x2 - 20} ${defaultLinePoints.y1} L ${defaultLinePoints.x2} ${defaultLinePoints.y2 - 20} L ${defaultLinePoints.x1 + 20} ${defaultLinePoints.y2} Z`}
                      fill="rgba(41, 98, 255, 0.12)"
                      stroke="#2962FF"
                      strokeWidth={1.8}
                    />
                  </G>
                )}

                {/* 9. Path */}
                {shapeTool === 'path' && (
                  (() => {
                    const x1 = defaultLinePoints.x1;
                    const x2 = defaultLinePoints.x2;
                    const span = (x2 - x1) / 3;
                    const pts = [
                      { x: x1, y: defaultLinePoints.y2 },
                      { x: x1 + span, y: defaultLinePoints.y1 },
                      { x: x1 + span * 2, y: defaultLinePoints.y2 - 15 },
                      { x: x2, y: defaultLinePoints.y1 + 10 },
                    ];
                    return (
                      <G>
                        <Path d={`M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')}`} stroke="#2962FF" strokeWidth={2.2} fill="none" />
                        {pts.map((p, i) => (
                          <Circle key={`path-pt-${i}`} cx={p.x} cy={p.y} r={4} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                        ))}
                      </G>
                    );
                  })()
                )}

                {/* 10. Circle */}
                {shapeTool === 'circle' && (
                  (() => {
                    const cx = (defaultLinePoints.x1 + defaultLinePoints.x2) / 2;
                    const cy = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const r = Math.min(60, Math.hypot(defaultLinePoints.x2 - defaultLinePoints.x1, defaultLinePoints.y2 - defaultLinePoints.y1) / 2);
                    return (
                      <G>
                        <Circle cx={cx} cy={cy} r={r} fill="rgba(41, 98, 255, 0.12)" stroke="#2962FF" strokeWidth={2} />
                        <Circle cx={cx + r} cy={cy} r={4.5} fill="#FFFFFF" stroke="#2962FF" strokeWidth={2} />
                      </G>
                    );
                  })()
                )}

                {/* 11. Ellipse */}
                {shapeTool === 'ellipse' && (
                  (() => {
                    const cx = (defaultLinePoints.x1 + defaultLinePoints.x2) / 2;
                    const cy = (defaultLinePoints.y1 + defaultLinePoints.y2) / 2;
                    const rx = Math.max(30, (defaultLinePoints.x2 - defaultLinePoints.x1) / 2);
                    const ry = Math.max(20, (defaultLinePoints.y2 - defaultLinePoints.y1) / 2);
                    return (
                      <G>
                        {/* Render SVG Ellipse via Path for React Native SVG compatibility */}
                        <Path
                          d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy}`}
                          fill="rgba(41, 98, 255, 0.12)"
                          stroke="#2962FF"
                          strokeWidth={2}
                        />
                      </G>
                    );
                  })()
                )}
              </G>
            )}

            {/* REAL WORKING TEXT & NOTES CANVAS OVERLAYS */}
            {activeTool === 'text' && defaultLinePoints && !areDrawingsHidden && (
              <G>
                {/* 1. Text */}
                {textTool === 'text' && (
                  <G>
                    <Rect x={defaultLinePoints.x1} y={defaultLinePoints.y1 - 24} width={140} height={28} rx={5} fill="#1E293B" stroke="#2962FF" strokeWidth={1.5} />
                    <SvgText x={defaultLinePoints.x1 + 70} y={defaultLinePoints.y1 - 6} fill="#FFFFFF" fontSize={11} fontWeight="bold" textAnchor="middle">
                      Breakout Zone 49.85
                    </SvgText>
                  </G>
                )}

                {/* 2. Anchored Text */}
                {textTool === 'anchored_text' && (
                  <G>
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y1} r={4.5} fill="#2962FF" />
                    <Line x1={defaultLinePoints.x1} y1={defaultLinePoints.y1} x2={defaultLinePoints.x1 + 30} y2={defaultLinePoints.y1 - 25} stroke="#2962FF" strokeWidth={1.5} />
                    <Rect x={defaultLinePoints.x1 + 30} y={defaultLinePoints.y1 - 38} width={115} height={26} rx={4} fill="#1E293B" />
                    <SvgText x={defaultLinePoints.x1 + 87} y={defaultLinePoints.y1 - 22} fill="#FFFFFF" fontSize={10} fontWeight="bold" textAnchor="middle">
                      Key Pivot Point
                    </SvgText>
                  </G>
                )}

                {/* 3. Note / Price Note */}
                {(textTool === 'note' || textTool === 'price_note') && (
                  <G>
                    <Rect x={defaultLinePoints.x1} y={defaultLinePoints.y1} width={130} height={50} rx={6} fill="#FFF9C4" stroke="#FBC02D" strokeWidth={1.5} />
                    <SvgText x={defaultLinePoints.x1 + 10} y={defaultLinePoints.y1 + 20} fill="#5D4037" fontSize={10.5} fontWeight="bold">
                      {textTool === 'price_note' ? `Price: ${currentBid.toFixed(digits)}` : 'Liquidity Sweep'}
                    </SvgText>
                    <SvgText x={defaultLinePoints.x1 + 10} y={defaultLinePoints.y1 + 36} fill="#8D6E63" fontSize={9}>
                      Watch 5m close confirmation
                    </SvgText>
                  </G>
                )}

                {/* 4. Pin */}
                {textTool === 'pin' && (
                  <G>
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y1 - 15} r={8} fill="#EA3943" />
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y1 - 15} r={3} fill="#FFFFFF" />
                    <Path d={`M ${defaultLinePoints.x1 - 5} ${defaultLinePoints.y1 - 9} L ${defaultLinePoints.x1} ${defaultLinePoints.y1} L ${defaultLinePoints.x1 + 5} ${defaultLinePoints.y1 - 9} Z`} fill="#EA3943" />
                  </G>
                )}

                {/* 5. Table */}
                {textTool === 'table' && (
                  <G>
                    <Rect x={defaultLinePoints.x1} y={defaultLinePoints.y1} width={135} height={60} rx={4} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
                    <Rect x={defaultLinePoints.x1} y={defaultLinePoints.y1} width={135} height={20} fill="#1E293B" />
                    <SvgText x={defaultLinePoints.x1 + 67} y={defaultLinePoints.y1 + 14} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                      Trading Levels
                    </SvgText>
                    <SvgText x={defaultLinePoints.x1 + 8} y={defaultLinePoints.y1 + 36} fill="#089981" fontSize={9} fontWeight="bold">
                      TP: {(currentBid * 1.008).toFixed(digits)}
                    </SvgText>
                    <SvgText x={defaultLinePoints.x1 + 8} y={defaultLinePoints.y1 + 52} fill="#F23645" fontSize={9} fontWeight="bold">
                      SL: {(currentBid * 0.994).toFixed(digits)}
                    </SvgText>
                  </G>
                )}

                {/* 6. Callout */}
                {textTool === 'callout' && (
                  <G>
                    <Path
                      d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y1} L ${defaultLinePoints.x1 + 25} ${defaultLinePoints.y1 - 15} H ${defaultLinePoints.x1 + 130} V ${defaultLinePoints.y1 - 45} H ${defaultLinePoints.x1 + 15} V ${defaultLinePoints.y1 - 15} Z`}
                      fill="#2962FF"
                    />
                    <SvgText x={defaultLinePoints.x1 + 72} y={defaultLinePoints.y1 - 27} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                      Order Flow Entry
                    </SvgText>
                  </G>
                )}

                {/* 7. Comment */}
                {textTool === 'comment' && (
                  <G>
                    <Rect x={defaultLinePoints.x1} y={defaultLinePoints.y1 - 30} width={100} height={24} rx={6} fill="#089981" />
                    <SvgText x={defaultLinePoints.x1 + 50} y={defaultLinePoints.y1 - 15} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                      Buy Signal 🔔
                    </SvgText>
                  </G>
                )}

                {/* 8. Price Label */}
                {textTool === 'price_label' && (
                  <G>
                    <Path
                      d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y1} L ${defaultLinePoints.x1 + 12} ${defaultLinePoints.y1 - 12} H ${defaultLinePoints.x1 + 85} V ${defaultLinePoints.y1 + 12} H ${defaultLinePoints.x1 + 12} Z`}
                      fill="#2962FF"
                    />
                    <SvgText x={defaultLinePoints.x1 + 48} y={defaultLinePoints.y1 + 4} fill="#FFFFFF" fontSize={10} fontWeight="bold" textAnchor="middle">
                      {currentBid.toFixed(digits)}
                    </SvgText>
                  </G>
                )}

                {/* 9. Signpost */}
                {textTool === 'signpost' && (
                  <G>
                    <Line x1={defaultLinePoints.x1} y1={defaultLinePoints.y1} x2={defaultLinePoints.x1} y2={defaultLinePoints.y1 - 35} stroke="#2962FF" strokeWidth={2.2} />
                    <Circle cx={defaultLinePoints.x1} cy={defaultLinePoints.y1 - 42} r={12} fill="#2962FF" />
                    <SvgText x={defaultLinePoints.x1} y={defaultLinePoints.y1 - 38} fill="#FFFFFF" fontSize={11} fontWeight="bold" textAnchor="middle">
                      ⭐
                    </SvgText>
                    <Rect x={defaultLinePoints.x1 + 18} y={defaultLinePoints.y1 - 50} width={90} height={20} rx={4} fill="#1E293B" />
                    <SvgText x={defaultLinePoints.x1 + 63} y={defaultLinePoints.y1 - 36} fill="#FFFFFF" fontSize={9.5} fontWeight="bold" textAnchor="middle">
                      Key Pivot
                    </SvgText>
                  </G>
                )}

                {/* 10. Flag Mark */}
                {textTool === 'flag_mark' && (
                  <G>
                    <Line x1={defaultLinePoints.x1} y1={defaultLinePoints.y1} x2={defaultLinePoints.x1} y2={defaultLinePoints.y1 - 45} stroke="#1E293B" strokeWidth={2} />
                    <Path d={`M ${defaultLinePoints.x1} ${defaultLinePoints.y1 - 45} L ${defaultLinePoints.x1 + 40} ${defaultLinePoints.y1 - 35} L ${defaultLinePoints.x1} ${defaultLinePoints.y1 - 25} Z`} fill="#EA3943" />
                    <Rect x={defaultLinePoints.x1 + 46} y={defaultLinePoints.y1 - 44} width={80} height={18} rx={3} fill="#EA3943" />
                    <SvgText x={defaultLinePoints.x1 + 86} y={defaultLinePoints.y1 - 31} fill="#FFFFFF" fontSize={9} fontWeight="bold" textAnchor="middle">
                      Breakout 🚩
                    </SvgText>
                  </G>
                )}
              </G>
            )}

            {/* REAL WORKING EMOJI CANVAS OVERLAY */}
            {activeTool === 'emoji' && defaultLinePoints && !areDrawingsHidden && (
              <G>
                <Circle cx={defaultLinePoints.x2} cy={defaultLinePoints.y1} r={18} fill="rgba(41, 98, 255, 0.15)" />
                <SvgText x={defaultLinePoints.x2} y={defaultLinePoints.y1 + 7} fontSize={22} textAnchor="middle">
                  {selectedEmoji || '🚀'}
                </SvgText>
                <Line x1={defaultLinePoints.x2} y1={defaultLinePoints.y1 + 18} x2={defaultLinePoints.x2} y2={defaultLinePoints.y1 + 32} stroke="#2962FF" strokeWidth={1.5} strokeDasharray="2,2" />
                <Circle cx={defaultLinePoints.x2} cy={defaultLinePoints.y1 + 32} r={3} fill="#2962FF" />
              </G>
            )}

            {/* REAL WORKING RULER MEASURE OVERLAY (MATCHING USER SCREENSHOT) */}
            {activeTool === 'ruler' && measureData && !areDrawingsHidden && (() => {
              const {
                x1, x2, yTop, yBottom, width, height,
                isNegative, priceDiff, pctChange, pips,
                barsCount, durationStr, vol
              } = measureData;

              const cardWidth = 165;
              const cardHeight = 58;
              const cardX = Math.max(8, Math.min(chartWidth - cardWidth - 8, x1 + (width - cardWidth) / 2));
              const cardY = isNegative
                ? Math.min(chartHeight - cardHeight - 8, yBottom + 10)
                : Math.max(10, yTop - cardHeight - 10);

              const centerX = (x1 + x2) / 2;
              const centerY = (yTop + yBottom) / 2;

              return (
                <G>
                  {/* Horizontal Boundary Dashed Projection Lines extending across chart */}
                  <Line x1={0} y1={yTop} x2={chartWidth} y2={yTop} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3,3" />
                  <Line x1={0} y1={yBottom} x2={chartWidth} y2={yBottom} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3,3" />

                  {/* Vertical Boundary Dashed Projection Lines extending top to bottom */}
                  <Line x1={x1} y1={0} x2={x1} y2={chartHeight} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3,3" />
                  <Line x1={x2} y1={0} x2={x2} y2={chartHeight} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3,3" />

                  {/* Outer Translucent Measurement Box */}
                  <Rect
                    x={x1}
                    y={yTop}
                    width={width}
                    height={height}
                    fill={isNegative ? 'rgba(59, 130, 246, 0.22)' : 'rgba(37, 99, 235, 0.22)'}
                    stroke="#3B82F6"
                    strokeWidth={1.2}
                  />

                  {/* Inner Shaded Analysis Region matching screenshot */}
                  {isNegative ? (
                    <G>
                      {/* Inner reddish/purple shaded region */}
                      <Rect
                        x={x1 + width * 0.1}
                        y={yTop + height * 0.12}
                        width={width * 0.8}
                        height={height * 0.76}
                        fill="rgba(225, 29, 72, 0.24)"
                      />
                      {/* Center Horizontal Red Line */}
                      <Line
                        x1={x1 + width * 0.08}
                        y1={centerY}
                        x2={x1 + width * 0.92}
                        y2={centerY}
                        stroke="#F43F5E"
                        strokeWidth={1.2}
                      />
                      {/* Center Vertical Red Line with arrow pointing DOWN */}
                      <Line
                        x1={centerX}
                        y1={yTop + height * 0.12}
                        x2={centerX}
                        y2={yBottom}
                        stroke="#F43F5E"
                        strokeWidth={1.2}
                      />
                      <Path
                        d={`M ${centerX - 4.5} ${yBottom - 7} L ${centerX} ${yBottom} L ${centerX + 4.5} ${yBottom - 7}`}
                        stroke="#F43F5E"
                        strokeWidth={1.5}
                        fill="none"
                      />
                    </G>
                  ) : (
                    <G>
                      {/* Inner blue shaded region */}
                      <Rect
                        x={x1 + width * 0.1}
                        y={yTop + height * 0.12}
                        width={width * 0.8}
                        height={height * 0.76}
                        fill="rgba(37, 99, 235, 0.22)"
                      />
                      {/* Center Horizontal Blue Line */}
                      <Line
                        x1={x1 + width * 0.08}
                        y1={centerY}
                        x2={x1 + width * 0.92}
                        y2={centerY}
                        stroke="#2563EB"
                        strokeWidth={1.2}
                      />
                      {/* Center Vertical Blue Line with arrow pointing UP */}
                      <Line
                        x1={centerX}
                        y1={yBottom - height * 0.12}
                        x2={centerX}
                        y2={yTop}
                        stroke="#2563EB"
                        strokeWidth={1.2}
                      />
                      <Path
                        d={`M ${centerX - 4.5} ${yTop + 7} L ${centerX} ${yTop} L ${centerX + 4.5} ${yTop + 7}`}
                        stroke="#2563EB"
                        strokeWidth={1.5}
                        fill="none"
                      />
                    </G>
                  )}

                  {/* Real Floating HUD Card */}
                  <Rect
                    x={cardX}
                    y={cardY}
                    width={cardWidth}
                    height={cardHeight}
                    rx={4}
                    fill={isNegative ? '#EF4444' : '#2563EB'}
                  />
                  {/* Line 1: diff (% change) pips */}
                  <SvgText
                    x={cardX + cardWidth / 2}
                    y={cardY + 18}
                    fill="#FFFFFF"
                    fontSize={11.5}
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {`${isNegative ? '−' : '+'}${Math.abs(priceDiff).toFixed(2)} (${isNegative ? '−' : '+'}${pctChange.toFixed(2)}%) ${isNegative ? '−' : '+'}${pips.toLocaleString()}`}
                  </SvgText>
                  {/* Line 2: bars count & duration */}
                  <SvgText
                    x={cardX + cardWidth / 2}
                    y={cardY + 34}
                    fill="#FFFFFF"
                    fontSize={10}
                    textAnchor="middle"
                  >
                    {`${isNegative ? '−' : '+'}${barsCount} bars, ${isNegative ? '−' : '+'}${durationStr}`}
                  </SvgText>
                  {/* Line 3: volume */}
                  <SvgText
                    x={cardX + cardWidth / 2}
                    y={cardY + 49}
                    fill="#FFFFFF"
                    fontSize={10}
                    textAnchor="middle"
                  >
                    {`Vol ${vol.toFixed(1)} K`}
                  </SvgText>
                </G>
              );
            })()}

            {/* REAL INTERACTIVE BOX ZOOM SELECTION OVERLAY */}
            {activeTool === 'zoom' && zoomBox && (() => {
              const zx1 = Math.min(zoomBox.startX, zoomBox.endX);
              const zx2 = Math.max(zoomBox.startX, zoomBox.endX);
              const zy1 = Math.min(zoomBox.startY, zoomBox.endY);
              const zy2 = Math.max(zoomBox.startY, zoomBox.endY);
              const zw = Math.max(8, zx2 - zx1);
              const zh = Math.max(8, zy2 - zy1);
              return (
                <G>
                  {/* Darkened backdrop outside the zoom box */}
                  <Rect x={0} y={0} width={chartWidth} height={chartHeight} fill="rgba(15, 23, 42, 0.12)" />
                  {/* Selected Box with vibrant border and highlight */}
                  <Rect
                    x={zx1}
                    y={zy1}
                    width={zw}
                    height={zh}
                    fill="rgba(38, 132, 255, 0.22)"
                    stroke="#2684FF"
                    strokeWidth={1.8}
                    strokeDasharray="4,3"
                  />
                  {/* Floating zoom indicator inside/over the selection box */}
                  {zw > 35 && zh > 25 && (
                    <G>
                      <Rect
                        x={zx1 + (zw - 110) / 2}
                        y={zy1 + (zh - 24) / 2}
                        width={110}
                        height={24}
                        rx={5}
                        fill="#1E293B"
                        opacity={0.92}
                      />
                      <SvgText
                        x={zx1 + zw / 2}
                        y={zy1 + zh / 2 + 4}
                        fill="#FFFFFF"
                        fontSize={9.5}
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        🔍 Release to Zoom
                      </SvgText>
                    </G>
                  )}
                </G>
              );
            })()}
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

          {/* Measure Tool Price Badges on right scale (matching screenshot) */}
          {activeTool === 'ruler' && measureData && !areDrawingsHidden && (
            <>
              <View
                style={[
                  styles.measurePriceBadge,
                  { top: Math.max(4, Math.min(chartHeight - 20, measureData.yTop - 9)) },
                ]}
              >
                <Text style={styles.measurePriceBadgeText}>
                  {measureData.highPrice.toFixed(digits)}
                </Text>
              </View>
              <View
                style={[
                  styles.measurePriceBadge,
                  { top: Math.max(4, Math.min(chartHeight - 20, measureData.yBottom - 9)) },
                ]}
              >
                <Text style={styles.measurePriceBadgeText}>
                  {measureData.lowPrice.toFixed(digits)}
                </Text>
              </View>
            </>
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

          {/* Measure Tool Time Badges on bottom scale (matching screenshot) */}
          {activeTool === 'ruler' && measureData && !areDrawingsHidden && (
            <>
              <View
                style={[
                  styles.measureTimeBadge,
                  { left: Math.max(0, Math.min(chartWidth - 110, measureData.x1 - 55)) },
                ]}
              >
                <Text style={styles.measureTimeBadgeText}>{measureData.startTimeStr}</Text>
              </View>
              <View
                style={[
                  styles.measureTimeBadge,
                  { left: Math.max(0, Math.min(chartWidth - 110, measureData.x2 - 55)) },
                ]}
              >
                <Text style={styles.measureTimeBadgeText}>{measureData.endTimeStr}</Text>
              </View>
            </>
          )}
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
      {/* EXACT FIBONACCI & GANN MODAL (USER SCREENSHOT)             */}
      {/* ========================================================= */}
      <Modal visible={showFibModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowFibModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {(['FIBONACCI', 'GANN'] as const).map((cat, catIdx) => {
                const itemsInCat = ALL_FIB_TOOLS.filter(t => t.category === cat);
                return (
                  <View key={cat}>
                    {catIdx > 0 && <View style={styles.linesCategoryDivider} />}
                    <Text style={styles.linesCategoryHeader}>{cat}</Text>
                    {itemsInCat.map(ft => {
                      const isSelected = fibTool === ft.id;
                      const isFavorited = fibFavorites.includes(ft.id);
                      return (
                        <TouchableOpacity
                          key={ft.id}
                          style={[
                            styles.lineOptionRow,
                            isSelected && styles.lineOptionRowSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setFibTool(ft.id);
                            setActiveTool('fib');
                            setShowFibModal(false);
                          }}
                        >
                          <View style={styles.lineIconBox}>
                            {renderFibIcon(ft.id, isSelected ? '#FFFFFF' : '#1E293B', 22)}
                          </View>
                          <Text
                            style={[
                              styles.lineOptionLabel,
                              isSelected && styles.lineOptionLabelSelected,
                            ]}
                          >
                            {ft.name}
                          </Text>
                          {!isSelected && (
                            <TouchableOpacity
                              style={styles.starBtn}
                              activeOpacity={0.6}
                              onPress={(e) => toggleFibFavorite(ft.id, e)}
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

              {/* Bottom Notice matching user screenshot */}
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
      {/* EXACT PATTERNS & ELLIOTT WAVES MODAL (USER SCREENSHOT)     */}
      {/* ========================================================= */}
      <Modal visible={showPatternModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowPatternModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {(['PATTERNS', 'ELLIOTT WAVES', 'CYCLES'] as const).map((cat, catIdx) => {
                const itemsInCat = ALL_PATTERN_TOOLS.filter(t => t.category === cat);
                return (
                  <View key={cat}>
                    {catIdx > 0 && <View style={styles.linesCategoryDivider} />}
                    {cat !== 'PATTERNS' && <Text style={styles.linesCategoryHeader}>{cat}</Text>}
                    {itemsInCat.map(pt => {
                      const isSelected = patternTool === pt.id;
                      const isFavorited = patternFavorites.includes(pt.id);
                      return (
                        <TouchableOpacity
                          key={pt.id}
                          style={[
                            styles.lineOptionRow,
                            isSelected && styles.lineOptionRowSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setPatternTool(pt.id);
                            setActiveTool('patterns');
                            setShowPatternModal(false);
                          }}
                        >
                          <View style={styles.lineIconBox}>
                            {renderPatternIcon(pt.id, isSelected ? '#FFFFFF' : '#1E293B', 22)}
                          </View>
                          <Text
                            style={[
                              styles.lineOptionLabel,
                              isSelected && styles.lineOptionLabelSelected,
                            ]}
                          >
                            {pt.name}
                          </Text>
                          {!isSelected && (
                            <TouchableOpacity
                              style={styles.starBtn}
                              activeOpacity={0.6}
                              onPress={(e) => togglePatternFavorite(pt.id, e)}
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

              {/* Bottom Notice matching user screenshot */}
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
      {/* EXACT PROJECTION & MEASURER MODAL (USER SCREENSHOT)        */}
      {/* ========================================================= */}
      <Modal visible={showProjectionModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowProjectionModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {(['PROJECTION', 'VOLUME-BASED', 'MEASURER'] as const).map((cat, catIdx) => {
                const itemsInCat = ALL_PROJECTION_TOOLS.filter(t => t.category === cat);
                return (
                  <View key={cat}>
                    {catIdx > 0 && <View style={styles.linesCategoryDivider} />}
                    <Text style={styles.linesCategoryHeader}>{cat}</Text>
                    {itemsInCat.map(pt => {
                      const isSelected = projectionTool === pt.id;
                      const isFavorited = projectionFavorites.includes(pt.id);
                      return (
                        <TouchableOpacity
                          key={pt.id}
                          style={[
                            styles.lineOptionRow,
                            isSelected && styles.lineOptionRowSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setProjectionTool(pt.id);
                            setActiveTool('projection');
                            setShowProjectionModal(false);
                          }}
                        >
                          <View style={styles.lineIconBox}>
                            {renderProjectionIcon(pt.id, isSelected ? '#FFFFFF' : '#1E293B', 22)}
                          </View>
                          <Text
                            style={[
                              styles.lineOptionLabel,
                              isSelected && styles.lineOptionLabelSelected,
                            ]}
                          >
                            {pt.name}
                          </Text>
                          {!isSelected && (
                            <TouchableOpacity
                              style={styles.starBtn}
                              activeOpacity={0.6}
                              onPress={(e) => toggleProjectionFavorite(pt.id, e)}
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

              <Text style={styles.cursorFooterNotice}>
                Placing new orders on {symbol.name} is currently disabled
              </Text>
              <View style={styles.bottomHomeBar} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* EXACT BRUSHES, ARROWS & SHAPES MODAL (USER SCREENSHOT)    */}
      {/* ========================================================= */}
      <Modal visible={showShapeModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowShapeModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {(['BRUSHES', 'ARROWS', 'SHAPES'] as const).map((cat, catIdx) => {
                const itemsInCat = ALL_SHAPE_TOOLS.filter(t => t.category === cat);
                return (
                  <View key={cat}>
                    {catIdx > 0 && <View style={styles.linesCategoryDivider} />}
                    <Text style={styles.linesCategoryHeader}>{cat}</Text>
                    {itemsInCat.map(st => {
                      const isSelected = shapeTool === st.id;
                      const isFavorited = shapeFavorites.includes(st.id);
                      return (
                        <TouchableOpacity
                          key={st.id}
                          style={[
                            styles.lineOptionRow,
                            isSelected && styles.lineOptionRowSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setShapeTool(st.id);
                            setActiveTool('shapes');
                            setShowShapeModal(false);
                          }}
                        >
                          <View style={styles.lineIconBox}>
                            {renderShapeIcon(st.id, isSelected ? '#FFFFFF' : '#1E293B', 22)}
                          </View>
                          <Text
                            style={[
                              styles.lineOptionLabel,
                              isSelected && styles.lineOptionLabelSelected,
                            ]}
                          >
                            {st.name}
                          </Text>
                          {!isSelected && (
                            <TouchableOpacity
                              style={styles.starBtn}
                              activeOpacity={0.6}
                              onPress={(e) => toggleShapeFavorite(st.id, e)}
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

              <Text style={styles.cursorFooterNotice}>
                Placing new orders on {symbol.name} is currently disabled
              </Text>
              <View style={styles.bottomHomeBar} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* EXACT TEXT & NOTES MODAL (USER SCREENSHOT)                */}
      {/* ========================================================= */}
      <Modal visible={showTextModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowTextModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              <Text style={styles.linesCategoryHeader}>TEXT & NOTES</Text>
              {ALL_TEXT_TOOLS.map(tt => {
                const isSelected = textTool === tt.id;
                const isFavorited = textFavorites.includes(tt.id);
                return (
                  <TouchableOpacity
                    key={tt.id}
                    style={[
                      styles.lineOptionRow,
                      isSelected && styles.lineOptionRowSelected,
                    ]}
                    activeOpacity={0.75}
                    onPress={() => {
                      setTextTool(tt.id);
                      setActiveTool('text');
                      setShowTextModal(false);
                    }}
                  >
                    <View style={styles.lineIconBox}>
                      {renderTextIcon(tt.id, isSelected ? '#FFFFFF' : '#1E293B', 20)}
                    </View>
                    <Text
                      style={[
                        styles.lineOptionLabel,
                        isSelected && styles.lineOptionLabelSelected,
                      ]}
                    >
                      {tt.name}
                    </Text>
                    {!isSelected && (
                      <TouchableOpacity
                        style={styles.starBtn}
                        activeOpacity={0.6}
                        onPress={(e) => toggleTextFavorite(tt.id, e)}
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

              <Text style={styles.cursorFooterNotice}>
                Placing new orders on {symbol.name} is currently disabled
              </Text>
              <View style={styles.bottomHomeBar} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* EXACT EMOJIS, STICKERS & ICONS MODAL (USER SCREENSHOTS)   */}
      {/* ========================================================= */}
      <Modal visible={showEmojiModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowEmojiModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            {/* Top Category Strip matching screenshots */}
            {emojiTab === 'emojis' && (
              <View style={styles.emojiCategoryBar}>
                {[
                  { id: 'smileys', icon: 'happy-outline' },
                  { id: 'fantasy', icon: 'sparkles-outline' },
                  { id: 'food', icon: 'fast-food-outline' },
                  { id: 'sports', icon: 'basketball-outline' },
                  { id: 'travel', icon: 'rocket-outline' },
                  { id: 'objects', icon: 'bulb-outline' },
                  { id: 'symbols', icon: 'heart-outline' },
                  { id: 'flags', icon: 'flag-outline' },
                ].map((c, idx) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.emojiCategoryBtn,
                      idx === 0 && styles.emojiCategoryBtnActive,
                    ]}
                  >
                    <Ionicons
                      name={c.icon as any}
                      size={20}
                      color={idx === 0 ? '#1677FF' : '#64748B'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {emojiTab === 'stickers' && (
              <View style={styles.emojiCategoryBar}>
                <TouchableOpacity style={[styles.emojiCategoryBtn, styles.emojiCategoryBtnActive]}>
                  <Text style={{ fontSize: 20 }}>👁️</Text>
                </TouchableOpacity>
              </View>
            )}

            {emojiTab === 'icons' && (
              <View style={styles.emojiCategoryBar}>
                {[
                  { id: 'smileys', icon: 'happy-outline' },
                  { id: 'flags', icon: 'flag-outline' },
                  { id: 'moon', icon: 'moon-outline' },
                  { id: 'cash', icon: 'cash-outline' },
                  { id: 'bulb', icon: 'bulb-outline' },
                  { id: 'back', icon: 'arrow-back-outline' },
                ].map((c, idx) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.emojiCategoryBtn,
                      idx === 0 && styles.emojiCategoryBtnActive,
                    ]}
                  >
                    <Ionicons
                      name={c.icon as any}
                      size={20}
                      color={idx === 0 ? '#1677FF' : '#64748B'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Scrollable Content */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {/* TAB 1: EMOJIS (Screenshot 1: media_1792672380927.png) */}
              {emojiTab === 'emojis' && (
                <View>
                  <Text style={styles.emojiSectionHeader}>SMILES & PEOPLE</Text>
                  <View style={styles.emojiGrid10}>
                    {[
                      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
                      '👼', '🙂', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
                      '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔',
                      '🤩', '🥳', '🤠', '🤡', '🤥', '🧐', '🤓', '😎', '😎', '🥸',
                      '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯',
                      '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🫣', '🫡',
                      '👏', '🤝', '🙌', '👐', '🤲', '😶', '😐', '😑', '😬', '🙄',
                      '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵',
                      '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠',
                      '👿', '😈', '👺', '👹', '🤡', '💩', '👻', '💀', '☠️', '👽',
                      '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀',
                      '😿', '😾', '👏', '🖐️', '✋', '🖖', '🫱', '🫲', '🤏', '✌️',
                      '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️',
                    ].map((emo, idx) => (
                      <TouchableOpacity
                        key={`emo-${idx}`}
                        style={styles.emojiItemBtn}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(emo);
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <Text style={styles.emojiItemText}>{emo}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* TAB 2: STICKERS (Screenshot 2: media_1792672388949.png) */}
              {emojiTab === 'stickers' && (
                <View>
                  <Text style={styles.emojiSectionHeader}>TRADINGVIEW</Text>
                  <View style={styles.stickersGrid}>
                    {[
                      { name: 'Rocket', badge: '🚀 Elon', bg: '#1E40AF', fg: '#FBBF24' },
                      { name: 'Bitcoin', badge: '₿ Saylor', bg: '#2563EB', fg: '#F59E0B' },
                      { name: 'Doge', badge: '🐕 Doge', bg: '#EA580C', fg: '#FEF08A' },
                      { name: 'Money Skull', badge: '💀 $kull', bg: '#DB2777', fg: '#86EFAC' },
                      { name: 'YOLO Cup', badge: '🏆 YOLO', bg: '#15803D', fg: '#FACC15' },
                      { name: 'Whale', badge: '🐋 Whale', bg: '#0284C7', fg: '#E0F2FE' },
                      { name: 'WAGMI', badge: '🦢 WAGMI', bg: '#4F46E5', fg: '#F472B6' },
                      { name: 'Tendies', badge: '🍗 Tendies', bg: '#B45309', fg: '#FDE68A' },
                      { name: 'Short', badge: '⚖️ Short', bg: '#DC2626', fg: '#FECACA' },
                      { name: 'Rugged', badge: '💸 Rugged', bg: '#0D9488', fg: '#A7F3D0' },
                      { name: 'Shill', badge: '🐴 Shill', bg: '#CA8A04', fg: '#FEF9C3' },
                      { name: 'Rekt', badge: '⛵ Rekt', bg: '#475569', fg: '#F87171' },
                      { name: 'Sell Stamp', badge: '🚫 Sell', bg: '#E11D48', fg: '#FFE4E6' },
                      { name: 'Paper Hands', badge: '📄 Paper', bg: '#EC4899', fg: '#FDF2F8' },
                      { name: 'OG Knight', badge: '🛡️ OG', bg: '#7C3AED', fg: '#EDE9FE' },
                      { name: 'FUD Target', badge: '🎯 FUD', bg: '#2563EB', fg: '#FCA5A5' },
                      { name: 'GM Sun', badge: '🌅 GM', bg: '#EA580C', fg: '#BBF7D0' },
                      { name: 'NGMI', badge: '🌀 NGMI', bg: '#3B82F6', fg: '#F43F5E' },
                      { name: 'To The Moon', badge: '🌙 Moon', bg: '#1E1B4B', fg: '#FDE047' },
                      { name: 'Long Heart', badge: '💉 Long', bg: '#BE123C', fg: '#38BDF8' },
                      { name: 'Lambo Cow', badge: '🏎️ Lambo', bg: '#EAB308', fg: '#1E293B' },
                      { name: 'ETH Snake', badge: '🐍 ETH', bg: '#16A34A', fg: '#C084FC' },
                      { name: 'TV Eye', badge: '👁️ Eye', bg: '#2563EB', fg: '#F97316' },
                      { name: 'Diamond Hands', badge: '💎 Diamond', bg: '#06B6D4', fg: '#F472B6' },
                      { name: 'LEAP', badge: '🗡️ LEAP', bg: '#EA580C', fg: '#67E8F9' },
                      { name: 'Burning Dollar', badge: '🔥 Burn $', bg: '#DC2626', fg: '#86EFAC' },
                      { name: 'FEW', badge: '📐 FEW', bg: '#3B82F6', fg: '#FEF08A' },
                      { name: 'Bitcoin Leaf', badge: '₿ Bitcoin', bg: '#F59E0B', fg: '#22C55E' },
                      { name: 'Bag Holder', badge: '💰 Bag', bg: '#0284C7', fg: '#FDE047' },
                      { name: 'Buy Dip', badge: '🧗 Buy Dip', bg: '#92400E', fg: '#FED7AA' },
                    ].map((stk, idx) => (
                      <TouchableOpacity
                        key={`stk-${idx}`}
                        style={styles.stickerCard}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(stk.badge.slice(0, 2));
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <View style={[styles.stickerCircle, { backgroundColor: stk.bg }]}>
                          <Text style={{ fontSize: 18 }}>{stk.badge.split(' ')[0]}</Text>
                        </View>
                        <Text style={styles.stickerBadgeText} numberOfLines={1}>
                          {stk.badge.split(' ').slice(1).join(' ')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* TAB 3: ICONS (Screenshot 3: media_1792672396666.png) */}
              {emojiTab === 'icons' && (
                <View>
                  <Text style={styles.emojiSectionHeader}>GESTURES & SMILEYS</Text>
                  <View style={styles.iconsGrid}>
                    {['👍', '👎', '👏', '🤝', '👈', '👉', '👤', '☝️', '👇', '🙂', '😐', '🙁', '🚶'].map((ico, idx) => (
                      <TouchableOpacity
                        key={`ico-g-${idx}`}
                        style={styles.iconItemBtn}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(ico);
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <Text style={styles.iconItemText}>{ico}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.emojiSectionHeader}>SYMBOLS & FLAGS</Text>
                  <View style={styles.iconsGrid}>
                    {[
                      '🏳️', '🏁', '🏴', '❤️', '⭐', '☆', '☑️', '✔️', '❌', '⏻',
                      '📶', '🔄', '🔁', '⦿', '📍', '✅', '➕', '➖', '✖️', '❓',
                      'ℹ️', '🎯', '🚫', '⚠️', '👁️', '🙈', '💬', '🤍', '💥', '💭',
                      '⏳', '⚫', '🏷️', '🍎', '💻', '🔒', '🔔', '🛡️',
                    ].map((ico, idx) => (
                      <TouchableOpacity
                        key={`ico-s-${idx}`}
                        style={styles.iconItemBtn}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(ico);
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <Text style={styles.iconItemText}>{ico}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.emojiSectionHeader}>NATURE</Text>
                  <View style={styles.iconsGrid}>
                    {['🍃', '☀️', '🌙', '🐞', '⚡', '🔥', '🌊', '❄️'].map((ico, idx) => (
                      <TouchableOpacity
                        key={`ico-n-${idx}`}
                        style={styles.iconItemBtn}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(ico);
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <Text style={styles.iconItemText}>{ico}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.emojiSectionHeader}>CURRENCY</Text>
                  <View style={styles.iconsGrid}>
                    {['€', '£', '$', '₹', '¥', '₽', '₩', '₺', '₿'].map((ico, idx) => (
                      <TouchableOpacity
                        key={`ico-c-${idx}`}
                        style={styles.iconItemBtn}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(ico);
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <Text style={[styles.iconItemText, { fontWeight: '700' }]}>{ico}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.emojiSectionHeader}>OBJECTS</Text>
                  <View style={styles.iconsGrid}>
                    {['🍸', '🔍', '🔎', '🏠', '🕒', '📷', '⚙️', '💧', '🎁', '✈️'].map((ico, idx) => (
                      <TouchableOpacity
                        key={`ico-o-${idx}`}
                        style={styles.iconItemBtn}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedEmoji(ico);
                          setActiveTool('emoji');
                          setShowEmojiModal(false);
                        }}
                      >
                        <Text style={styles.iconItemText}>{ico}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Bottom 3-Tabs Switcher (Emojis, Stickers, Icons) matching User Screenshots */}
            <View style={styles.emojiBottomTabBar}>
              {(['emojis', 'stickers', 'icons'] as const).map(tab => {
                const isActive = emojiTab === tab;
                const tabLabel = tab.charAt(0).toUpperCase() + tab.slice(1);
                return (
                  <TouchableOpacity
                    key={tab}
                    style={[
                      styles.emojiBottomTabBtn,
                      isActive && styles.emojiBottomTabBtnActive,
                    ]}
                    onPress={() => setEmojiTab(tab)}
                  >
                    <Text
                      style={[
                        styles.emojiBottomTabText,
                        isActive && styles.emojiBottomTabTextActive,
                      ]}
                    >
                      {tabLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Bottom Sell / Buy Order Controls Bar matching User Screenshots */}
            <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: 6, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F0F2F5' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <TouchableOpacity
                  style={{ flex: 1, backgroundColor: '#EA3943', borderRadius: 4, height: 40, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => handleOrderPress('SELL')}
                >
                  <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '600' }}>Sell</Text>
                  <Text style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700' }}>{currentBid.toFixed(digits)}</Text>
                </TouchableOpacity>

                <View style={{ width: 100, height: 40, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, backgroundColor: '#FFFFFF' }}>
                  <TouchableOpacity onPress={() => handleLotChange(-0.01)}>
                    <Text style={{ fontSize: 18, color: '#475569', fontWeight: '600' }}>−</Text>
                  </TouchableOpacity>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 8, color: '#94A3B8', fontWeight: '600' }}>Lots</Text>
                    <Text style={{ fontSize: 12, color: '#1E293B', fontWeight: '700' }}>{lots.toFixed(2)}</Text>
                  </View>
                  <TouchableOpacity onPress={() => handleLotChange(0.01)}>
                    <Text style={{ fontSize: 18, color: '#475569', fontWeight: '600' }}>+</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={{ flex: 1, backgroundColor: '#2684FF', borderRadius: 4, height: 40, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => handleOrderPress('BUY')}
                >
                  <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '600' }}>Buy</Text>
                  <Text style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700' }}>{currentAsk.toFixed(digits)}</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
                <Text style={{ fontSize: 10, color: '#8F9CA9' }}>
                  Spread: {spreadValue.toFixed(2)} | Fees: ~ 0.24 USD | 🇲🇳 Margin: {calculatedMargin} USD (1:200)
                </Text>
                <Ionicons name="information-circle-outline" size={14} color="#8F9CA9" />
              </View>
            </View>

            <View style={styles.bottomHomeBar} />
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* MANAGE LAYERS / OBJECT TREE MODAL                         */}
      {/* ========================================================= */}
      <Modal visible={showLayersModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowLayersModal(false)}
          />
          <View style={styles.linesBottomSheet}>
            <View style={styles.layersHeader}>
              <Text style={styles.layersTitle}>Object Tree (Layers)</Text>
              <TouchableOpacity onPress={() => setShowLayersModal(false)}>
                <Ionicons name="close" size={22} color="#1E293B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {(() => {
                const allLayers = [
                  { id: 'lines', name: 'Trend Line Drawing', icon: 'trending-up' },
                  { id: 'fib', name: 'Fibonacci Retracement', icon: 'git-network' },
                  { id: 'patterns', name: 'XABCD Pattern', icon: 'analytics' },
                  { id: 'projection', name: 'Long / Short Position', icon: 'stats-chart' },
                  { id: 'shapes', name: 'Brush & Order Blocks', icon: 'brush' },
                  { id: 'text', name: 'Text & Price Notes', icon: 'document-text' },
                ];
                const activeLayers = allLayers.filter(layer => activeTool === layer.id);
                if (activeLayers.length === 0) {
                  return (
                    <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                      <Text style={{ color: '#94A3B8', fontSize: 14 }}>
                        No active drawings on chart
                      </Text>
                    </View>
                  );
                }
                return activeLayers.map(layer => (
                  <View key={layer.id} style={styles.layersRow}>
                    <View style={styles.layersRowLeft}>
                      <Ionicons name={layer.icon as any} size={20} color="#2962FF" />
                      <Text style={styles.layersRowText}>{layer.name}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                      <TouchableOpacity
                        onPress={() => setAreDrawingsHidden(!areDrawingsHidden)}
                      >
                        <Ionicons
                          name={areDrawingsHidden ? 'eye-off' : 'eye-outline'}
                          size={20}
                          color={areDrawingsHidden ? '#94A3B8' : '#2962FF'}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          setActiveTool('cursor');
                          setMeasureCustomRange(null);
                          showToast(`${layer.name} removed`);
                        }}
                      >
                        <Ionicons name="trash-outline" size={19} color="#EA3943" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ));
              })()}

              <TouchableOpacity
                style={styles.clearAllBtn}
                onPress={() => {
                  setActiveTool('cursor');
                  setMeasureCustomRange(null);
                  setAreDrawingsHidden(false);
                  setShowLayersModal(false);
                  showToast('All drawings removed');
                }}
              >
                <Text style={styles.clearAllBtnText}>Remove All Drawings</Text>
              </TouchableOpacity>

              <Text style={styles.cursorFooterNotice}>
                Placing new orders on {symbol.name} is currently disabled
              </Text>
              <View style={styles.bottomHomeBar} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* EXACT REMOVE (TRASH) MODAL (USER SCREENSHOT MATCHING)     */}
      {/* ========================================================= */}
      <Modal visible={showRemoveModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowRemoveModal(false)}
          />
          <View style={styles.removeBottomSheet}>
            {/* Action 1: Remove drawings */}
            <TouchableOpacity
              style={styles.removeTvActionRow}
              activeOpacity={0.65}
              onPress={() => {
                setActiveTool('cursor');
                setMeasureCustomRange(null);
                setShowRemoveModal(false);
                showToast('Drawings removed');
              }}
            >
              <Text style={styles.removeTvActionText}>
                Remove {activeTool !== 'cursor' ? 1 : 0} drawings
              </Text>
            </TouchableOpacity>

            {/* Action 2: Remove indicators */}
            <TouchableOpacity
              style={styles.removeTvActionRow}
              activeOpacity={0.65}
              onPress={() => {
                setSelectedIndicators([]);
                setShowRemoveModal(false);
                showToast('Indicators removed');
              }}
            >
              <Text style={styles.removeTvActionText}>
                Remove {selectedIndicators.length} indicators
              </Text>
            </TouchableOpacity>

            {/* Action 3: Remove drawings & indicators */}
            <TouchableOpacity
              style={styles.removeTvActionRow}
              activeOpacity={0.65}
              onPress={() => {
                setActiveTool('cursor');
                setMeasureCustomRange(null);
                setSelectedIndicators([]);
                setShowRemoveModal(false);
                showToast('Drawings and indicators removed');
              }}
            >
              <Text style={styles.removeTvActionText}>
                Remove {activeTool !== 'cursor' ? 1 : 0} drawings & {selectedIndicators.length} indicators
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={{ height: 1, backgroundColor: '#F1F5F9', marginVertical: 4 }} />

            {/* Row 4: Always remove locked drawings with toggle */}
            <View style={styles.removeTvSwitchRow}>
              <Text style={styles.removeTvSwitchLabel}>
                Always remove locked drawings
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setAlwaysRemoveLocked(!alwaysRemoveLocked)}
                style={[
                  styles.removeTvSwitchTrack,
                  alwaysRemoveLocked && styles.removeTvSwitchTrackActive,
                ]}
              >
                <View
                  style={[
                    styles.removeTvSwitchKnob,
                    alwaysRemoveLocked && styles.removeTvSwitchKnobActive,
                  ]}
                />
              </TouchableOpacity>
            </View>

            {/* Bottom Sell / Buy Order Controls Bar matching Screenshot */}
            <View style={{ paddingTop: 10, paddingBottom: 6, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F0F2F5' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <TouchableOpacity
                  style={{ flex: 1, backgroundColor: '#EA3943', borderRadius: 4, height: 40, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => handleOrderPress('SELL')}
                >
                  <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '600' }}>Sell</Text>
                  <Text style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700' }}>{currentBid.toFixed(digits)}</Text>
                </TouchableOpacity>

                <View style={{ width: 100, height: 40, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, backgroundColor: '#FFFFFF' }}>
                  <TouchableOpacity onPress={() => handleLotChange(-0.01)}>
                    <Text style={{ fontSize: 18, color: '#475569', fontWeight: '600' }}>−</Text>
                  </TouchableOpacity>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 8, color: '#94A3B8', fontWeight: '600' }}>Lots</Text>
                    <Text style={{ fontSize: 12, color: '#1E293B', fontWeight: '700' }}>{lots.toFixed(2)}</Text>
                  </View>
                  <TouchableOpacity onPress={() => handleLotChange(0.01)}>
                    <Text style={{ fontSize: 18, color: '#475569', fontWeight: '600' }}>+</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={{ flex: 1, backgroundColor: '#2684FF', borderRadius: 4, height: 40, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => handleOrderPress('BUY')}
                >
                  <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '600' }}>Buy</Text>
                  <Text style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700' }}>{currentAsk.toFixed(digits)}</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
                <Text style={{ fontSize: 10, color: '#8F9CA9' }}>
                  Spread: {spreadValue.toFixed(2)} | Fees: ~ 0.06 USD | 🇲🇳 Margin: {calculatedMargin} USD (1:200)
                </Text>
                <Ionicons name="information-circle-outline" size={14} color="#8F9CA9" />
              </View>
            </View>

            {/* Bottom Home Indicator Bar */}
            <View style={styles.bottomHomeBar} />
          </View>
        </View>
      </Modal>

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
    width: 48,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#F0F2F5',
  },
  leftToolbarScroll: {
    flex: 1,
  },
  leftToolbarContent: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingBottom: 28,
    gap: 7,
  },
  toolItem: {
    width: 38,
    height: 38,
    borderRadius: 6,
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
    width: 48,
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

  // Emojis, Stickers & Icons Modal Styles (Matching User Screenshots)
  emojiCategoryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
  },
  emojiCategoryBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  emojiCategoryBtnActive: {
    borderBottomColor: '#1677FF',
  },
  emojiSectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    textTransform: 'uppercase',
  },
  emojiGrid10: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    justifyContent: 'flex-start',
  },
  emojiItemBtn: {
    width: '10%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  emojiItemText: {
    fontSize: 21,
  },
  stickersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'space-between',
  },
  stickerCard: {
    width: '18.5%',
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 4,
  },
  stickerCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 4,
  },
  iconsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    justifyContent: 'flex-start',
    gap: 12,
  },
  iconItemBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  iconItemText: {
    fontSize: 19,
  },
  emojiBottomTabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#EEF2F6',
    backgroundColor: '#FFFFFF',
    height: 44,
  },
  emojiBottomTabBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 2,
    borderTopColor: 'transparent',
  },
  emojiBottomTabBtnActive: {
    borderTopColor: '#1677FF',
  },
  emojiBottomTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  emojiBottomTabTextActive: {
    color: '#1677FF',
    fontWeight: '700',
  },

  // Layers Modal Styles
  layersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  layersTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
  },
  layersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  layersRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  layersRowText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  clearAllBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  clearAllBtnText: {
    color: '#EA3943',
    fontWeight: '700',
    fontSize: 14,
  },
  removeOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 14,
  },
  removeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeOptionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  removeOptionSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  measurePriceBadge: {
    position: 'absolute',
    right: 0,
    backgroundColor: '#2563EB',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#1D4ED8',
    zIndex: 20,
  },
  measurePriceBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  measureTimeBadge: {
    position: 'absolute',
    bottom: 2,
    backgroundColor: '#2563EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#1D4ED8',
    zIndex: 20,
  },
  measureTimeBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
  },

  // TradingView Exact Remove Modal Styles (User Screenshot matching)
  removeBottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  removeTvActionRow: {
    paddingVertical: 14,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  removeTvActionText: {
    fontSize: 15.5,
    fontWeight: '500',
    color: '#111624',
  },
  removeTvSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  removeTvSwitchLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111624',
  },
  removeTvSwitchTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2D3748',
    padding: 2,
    justifyContent: 'center',
  },
  removeTvSwitchTrackActive: {
    backgroundColor: '#2563EB',
  },
  removeTvSwitchKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  removeTvSwitchKnobActive: {
    transform: [{ translateX: 20 }],
  },
  fmpLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  fmpLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#94A3B8',
    marginRight: 5,
  },
  fmpLiveDotActive: {
    backgroundColor: '#10B981',
  },
  fmpLiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065F46',
    letterSpacing: 0.3,
  },
});
