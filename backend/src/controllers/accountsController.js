const { loadDb, saveDb, recalculateAccount, recalculateAllAccounts } = require('../store/db');

// GET /api/accounts
exports.getAllAccounts = (req, res) => {
  recalculateAllAccounts();
  const db = loadDb();
  return res.json({
    success: true,
    activeAccountId: db.activeAccountId,
    accounts: db.accounts,
  });
};

// GET /api/accounts/active
exports.getActiveAccount = (req, res) => {
  const db = loadDb();
  const activeAccount = recalculateAccount(db.activeAccountId) || db.accounts[0];
  return res.json({
    success: true,
    account: activeAccount,
  });
};

// POST /api/accounts/switch
exports.switchAccount = (req, res) => {
  const { accountNumber, type } = req.body;
  const db = loadDb();

  let target = null;
  if (accountNumber) {
    target = db.accounts.find(a => a.accountNumber === accountNumber);
  } else if (type) {
    target = db.accounts.find(a => a.type.toLowerCase() === type.toLowerCase());
  } else {
    const current = db.accounts.find(a => a.accountNumber === db.activeAccountId);
    const nextType = current && current.type === 'Demo' ? 'Real' : 'Demo';
    target = db.accounts.find(a => a.type === nextType) || db.accounts[0];
  }

  if (!target) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  db.activeAccountId = target.accountNumber;
  saveDb();

  const refreshedAccount = recalculateAccount(target.accountNumber);

  return res.json({
    success: true,
    activeAccountId: target.accountNumber,
    account: refreshedAccount,
  });
};

// POST /api/accounts/reset
exports.resetAccount = (req, res) => {
  const { accountNumber, balance = 10000 } = req.body;
  const db = loadDb();
  const targetId = accountNumber || db.activeAccountId;
  const acc = db.accounts.find(a => a.accountNumber === targetId);

  if (!acc) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  acc.balance = Number(balance);
  acc.equity = Number(balance);
  acc.margin = 0;
  acc.freeMargin = Number(balance);
  acc.marginLevel = 0;

  // Clear active positions for this account
  db.positions = db.positions.filter(p => p.accountId !== targetId);
  saveDb();

  return res.json({
    success: true,
    message: `Account #${targetId} reset to $${balance}`,
    account: acc,
  });
};

