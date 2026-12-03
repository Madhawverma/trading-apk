require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const accountsRoutes = require('./routes/accounts');
const marketRoutes = require('./routes/market');
const tradingRoutes = require('./routes/trading');
const walletRoutes = require('./routes/wallet');
const insightsRoutes = require('./routes/insights');
const { setupWebSocket } = require('./ws/ticker');
const { loadDb } = require('./store/db');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

// Enable CORS for all origins (Expo Go, React Native, Web, Local network)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'Exness Backend Engine',
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountsRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/trading', tradingRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/insights', insightsRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Initialize database
loadDb();

// Setup WebSocket real-time server
setupWebSocket(server);

// Start HTTP & WebSocket Server
server.listen(PORT, HOST, () => {
  console.log('====================================================');
  console.log(`🚀 Exness Trading Backend Server is RUNNING!`);
  console.log(`📡 HTTP Server: http://localhost:${PORT}`);
  console.log(`🌐 WebSocket:   ws://localhost:${PORT}/ws`);
  console.log(`✨ Status:      http://localhost:${PORT}/api/health`);
  console.log('====================================================');
});
