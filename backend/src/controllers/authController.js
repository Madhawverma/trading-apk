const { loadDb, saveDb } = require('../store/db');

// POST /api/auth/login
exports.login = (req, res) => {
  const { email, password } = req.body;
  const db = loadDb();

  if (!email || email === db.user.email || email.includes('@')) {
    const user = {
      ...db.user,
      email: email || db.user.email,
    };
    return res.json({
      success: true,
      token: 'jwt_mock_token_exness_' + Date.now(),
      user,
    });
  }

  return res.status(401).json({
    success: false,
    message: 'Invalid email or password',
  });
};

// POST /api/auth/register
exports.register = (req, res) => {
  const { email, fullName, country, phone } = req.body;
  const db = loadDb();

  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  db.user.email = email;
  if (fullName) db.user.fullName = fullName;
  if (country) db.user.country = country;
  if (phone) db.user.phone = phone;
  saveDb();

  return res.json({
    success: true,
    token: 'jwt_mock_token_exness_' + Date.now(),
    user: db.user,
  });
};

// GET /api/auth/profile
exports.getProfile = (req, res) => {
  const db = loadDb();
  return res.json({
    success: true,
    user: db.user,
  });
};

// PUT /api/auth/profile
exports.updateProfile = (req, res) => {
  const db = loadDb();
  const { fullName, phone, country } = req.body;

  if (fullName) db.user.fullName = fullName;
  if (phone) db.user.phone = phone;
  if (country) db.user.country = country;

  saveDb();
  return res.json({
    success: true,
    user: db.user,
    message: 'Profile updated successfully',
  });
};

// GET /api/auth/verification
exports.getVerification = (req, res) => {
  const db = loadDb();
  return res.json({
    success: true,
    verification: {
      status: 'VERIFIED',
      level: db.user.verificationLevel,
      identityVerified: true,
      addressVerified: true,
      economicProfile: 'Completed',
      depositLimit: 'Unlimited',
      withdrawalLimit: 'Unlimited',
    },
  });
};

