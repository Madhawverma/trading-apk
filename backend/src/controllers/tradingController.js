const { loadDb, saveDb, recalculateAccount } = require('../store/db');

// GET /api/trading/positions
exports.getPositions = (req, res) => {
  const { accountId } = req.query;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;

  recalculateAccount(targetAccountId);
  const activePositions = db.positions.filter(p => p.accountId === targetAccountId);

  return res.json({
    success: true,
    accountId: targetAccountId,
    count: activePositions.length,
    positions: activePositions,
  });
};

// POST /api/trading/order
exports.createOrder = (req, res) => {
  const { symbolId, type, lots, sl, tp, accountId } = req.body;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;
  const acc = db.accounts.find(a => a.accountNumber === targetAccountId);

  if (!acc) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  const cleanId = (symbolId || '').toUpperCase().replace('/', '');
  const sym = db.symbols.find(s => s.id.toUpperCase().replace('/', '') === cleanId);
  if (!sym) {
    return res.status(400).json({ success: false, message: `Instrument ${symbolId} not found` });
  }

  const orderLots = Number(lots) || 0.10;
  const orderType = (type || 'BUY').toUpperCase();
  if (orderType !== 'BUY' && orderType !== 'SELL') {
    return res.status(400).json({ success: false, message: 'Invalid order type. Must be BUY or SELL' });
  }

  // Open price: Buy opens at Ask, Sell opens at Bid
  const openPrice = orderType === 'BUY' ? sym.ask : sym.bid;
  const contractSize = sym.contractSize || (sym.category === 'Forex' ? 100000 : sym.category === 'Metals' ? 100 : 1);
  const leverageNum = parseInt(acc.leverage.replace('1:', ''), 10) || 2000;
  const requiredMargin = (orderLots * contractSize * openPrice) / leverageNum;

  // Margin check
  if (acc.freeMargin < requiredMargin && acc.balance > 0) {
    return res.status(400).json({
      success: false,
      message: `Not enough free margin. Required: $${requiredMargin.toFixed(2)}, Available: $${acc.freeMargin.toFixed(2)}`,
    });
  }

  const newPosition = {
    id: `pos-${Date.now().toString().slice(-6)}`,
    accountId: targetAccountId,
    symbolId: sym.id,
    symbolName: sym.name,
    type: orderType,
    lots: orderLots,
    openPrice,
    currentPrice: openPrice,
    sl: sl ? Number(sl) : undefined,
    tp: tp ? Number(tp) : undefined,
    pnl: 0.00,
    openTime: new Date().toLocaleTimeString('en-US', { hour12: false }),
  };

  db.positions.push(newPosition);
  saveDb();

  const updatedAccount = recalculateAccount(targetAccountId);

  return res.status(201).json({
    success: true,
    message: `Order executed: ${orderType} ${orderLots} ${sym.name} @ ${openPrice}`,
    position: newPosition,
    account: updatedAccount,
  });
};

// POST /api/trading/positions/:id/close
exports.closePosition = (req, res) => {
  const { id } = req.params;
  const db = loadDb();

  const posIndex = db.positions.findIndex(p => p.id === id);
  if (posIndex === -1) {
    return res.status(404).json({ success: false, message: 'Position not found or already closed' });
  }

  const pos = db.positions[posIndex];
  const acc = db.accounts.find(a => a.accountNumber === pos.accountId);
  const sym = db.symbols.find(s => s.id === pos.symbolId);

  const closePrice = sym ? (pos.type === 'BUY' ? sym.bid : sym.ask) : pos.currentPrice;
  const contractSize = sym ? (sym.contractSize || 100000) : 100000;

  let finalPnl = 0;
  if (pos.type === 'BUY') {
    finalPnl = (closePrice - pos.openPrice) * pos.lots * contractSize;
  } else {
    finalPnl = (pos.openPrice - closePrice) * pos.lots * contractSize;
  }
  finalPnl = Number(finalPnl.toFixed(2));

  if (acc) {
    acc.balance = Number((acc.balance + finalPnl).toFixed(2));
  }

  const closedOrder = {
    ...pos,
    closePrice,
    closeTime: new Date().toLocaleTimeString('en-US', { hour12: false }),
    pnl: finalPnl,
  };

  db.positions.splice(posIndex, 1);
  db.closedOrders.unshift(closedOrder);
  saveDb();

  const updatedAccount = recalculateAccount(pos.accountId);

  return res.json({
    success: true,
    message: `Position #${id} closed at ${closePrice}. PnL: ${finalPnl >= 0 ? '+' : ''}$${finalPnl.toFixed(2)}`,
    closedOrder,
    account: updatedAccount,
  });
};

// PATCH /api/trading/positions/:id
exports.updatePosition = (req, res) => {
  const { id } = req.params;
  const { sl, tp } = req.body;
  const db = loadDb();

  const pos = db.positions.find(p => p.id === id);
  if (!pos) {
    return res.status(404).json({ success: false, message: 'Position not found' });
  }

  if (sl !== undefined) pos.sl = sl !== null ? Number(sl) : undefined;
  if (tp !== undefined) pos.tp = tp !== null ? Number(tp) : undefined;
  saveDb();

  return res.json({
    success: true,
    message: 'Stop Loss / Take Profit updated',
    position: pos,
  });
};

// GET /api/trading/history
exports.getHistory = (req, res) => {
  const { accountId } = req.query;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;

  const orders = db.closedOrders.filter(o => !o.accountId || o.accountId === targetAccountId);

  return res.json({
    success: true,
    accountId: targetAccountId,
    count: orders.length,
    history: orders,
  });
};

// GET /api/trading/performance
exports.getPerformance = (req, res) => {
  const { accountId } = req.query;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;
  const orders = db.closedOrders.filter(o => !o.accountId || o.accountId === targetAccountId);

  let grossProfit = 0;
  let grossLoss = 0;
  let winningTrades = 0;
  let losingTrades = 0;
  let bestTrade = 0;
  let worstTrade = 0;

  for (const o of orders) {
    const pnl = o.pnl || 0;
    if (pnl > 0) {
      grossProfit += pnl;
      winningTrades++;
      if (pnl > bestTrade) bestTrade = pnl;
    } else if (pnl < 0) {
      grossLoss += Math.abs(pnl);
      losingTrades++;
      if (pnl < worstTrade) worstTrade = pnl;
    }
  }

  const totalTrades = orders.length;
  const netProfit = Number((grossProfit - grossLoss).toFixed(2));
  const winRate = totalTrades > 0 ? Number(((winningTrades / totalTrades) * 100).toFixed(1)) : 0;
  const profitFactor = grossLoss > 0 ? Number((grossProfit / grossLoss).toFixed(2)) : (grossProfit > 0 ? 99.9 : 0);

  return res.json({
    success: true,
    performance: {
      totalTrades,
      winningTrades,
      losingTrades,
      winRate,
      grossProfit: Number(grossProfit.toFixed(2)),
      grossLoss: Number(grossLoss.toFixed(2)),
      netProfit,
      profitFactor,
      bestTrade: Number(bestTrade.toFixed(2)),
      worstTrade: Number(worstTrade.toFixed(2)),
    },
  });
};

