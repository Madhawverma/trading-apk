const { loadDb, saveDb, recalculateAccount } = require('../store/db');

const PAYMENT_METHODS = [
  {
    id: 'usdt_trc20',
    name: 'Tether (USDT TRC20)',
    time: 'Instant · 0% Fee',
    min: 10,
    max: 100000,
    fee: '0%',
    type: 'crypto',
  },
  {
    id: 'upi_inr',
    name: 'Instant UPI / NetBanking',
    time: 'Instant · 0% Fee',
    min: 15,
    max: 50000,
    fee: '0%',
    type: 'bank',
  },
  {
    id: 'card',
    name: 'Visa / Mastercard / Apple Pay',
    time: 'Instant · 0% Fee',
    min: 20,
    max: 20000,
    fee: '0%',
    type: 'card',
  },
  {
    id: 'binance_pay',
    name: 'Binance Pay',
    time: 'Instant · 0% Fee',
    min: 10,
    max: 100000,
    fee: '0%',
    type: 'crypto',
  },
  {
    id: 'skrill',
    name: 'Skrill / Neteller',
    time: 'Instant · 0% Fee',
    min: 10,
    max: 20000,
    fee: '0%',
    type: 'ewallet',
  },
];

// GET /api/wallet/methods
exports.getMethods = (req, res) => {
  return res.json({
    success: true,
    methods: PAYMENT_METHODS,
  });
};

// GET /api/wallet/balance
exports.getBalance = (req, res) => {
  const { accountId } = req.query;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;
  const acc = recalculateAccount(targetAccountId);

  if (!acc) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  return res.json({
    success: true,
    accountNumber: acc.accountNumber,
    type: acc.type,
    currency: acc.currency,
    balance: acc.balance,
    equity: acc.equity,
    freeMargin: acc.freeMargin,
    margin: acc.margin,
  });
};

// POST /api/wallet/deposit
exports.deposit = (req, res) => {
  const { amount, method = 'Instant UPI / NetBanking', accountId } = req.body;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;
  const acc = db.accounts.find(a => a.accountNumber === targetAccountId);

  if (!acc) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  const depositAmt = Number(amount);
  if (isNaN(depositAmt) || depositAmt <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid deposit amount' });
  }

  acc.balance = Number((acc.balance + depositAmt).toFixed(2));

  const transaction = {
    id: `tx_${Date.now()}`,
    accountId: targetAccountId,
    type: 'DEPOSIT',
    amount: depositAmt,
    currency: acc.currency || 'USD',
    method,
    status: 'COMPLETED',
    timestamp: new Date().toISOString(),
  };

  db.transactions.unshift(transaction);
  saveDb();

  const updatedAccount = recalculateAccount(targetAccountId);

  return res.json({
    success: true,
    message: `Successfully deposited $${depositAmt.toFixed(2)} USD`,
    transaction,
    account: updatedAccount,
  });
};

// POST /api/wallet/withdraw
exports.withdraw = (req, res) => {
  const { amount, method = 'Tether (USDT TRC20)', destination, accountId } = req.body;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;
  const acc = db.accounts.find(a => a.accountNumber === targetAccountId);

  if (!acc) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  const withdrawAmt = Number(amount);
  if (isNaN(withdrawAmt) || withdrawAmt <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid withdrawal amount' });
  }

  recalculateAccount(targetAccountId);
  if (withdrawAmt > acc.freeMargin) {
    return res.status(400).json({
      success: false,
      message: `Insufficient free margin. Maximum withdrawable: $${acc.freeMargin.toFixed(2)}`,
    });
  }

  acc.balance = Number((acc.balance - withdrawAmt).toFixed(2));

  const transaction = {
    id: `tx_${Date.now()}`,
    accountId: targetAccountId,
    type: 'WITHDRAWAL',
    amount: withdrawAmt,
    currency: acc.currency || 'USD',
    method,
    destination: destination || 'Wallet / Bank',
    status: 'COMPLETED',
    timestamp: new Date().toISOString(),
  };

  db.transactions.unshift(transaction);
  saveDb();

  const updatedAccount = recalculateAccount(targetAccountId);

  return res.json({
    success: true,
    message: `Successfully requested withdrawal of $${withdrawAmt.toFixed(2)} USD`,
    transaction,
    account: updatedAccount,
  });
};

// GET /api/wallet/transactions
exports.getTransactions = (req, res) => {
  const { accountId } = req.query;
  const db = loadDb();
  const targetAccountId = accountId || db.activeAccountId;

  const list = db.transactions.filter(t => !t.accountId || t.accountId === targetAccountId);

  return res.json({
    success: true,
    count: list.length,
    transactions: list,
  });
};

