/**
 * Telegram API Proxy Server
 * Deploy this on Railway to proxy Telegram API requests
 * 
 * Usage:
 *   Set TELEGRAM_API_ROOT=https://your-railway-app.up.railway.app
 *   in your main bot's environment
 */

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Optional: Secret key for authentication
const PROXY_SECRET = process.env.PROXY_SECRET || '';

// Enable CORS
app.use(cors());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Telegram API Proxy',
    status: 'running',
    usage: 'Set TELEGRAM_API_ROOT to this server URL in your bot config',
  });
});

// Optional authentication middleware
const authMiddleware = (req, res, next) => {
  if (PROXY_SECRET) {
    const authHeader = req.headers['x-proxy-secret'];
    if (authHeader !== PROXY_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }
  next();
};

// Proxy all /bot* requests to Telegram API
app.use(
  '/bot:token(*)',
  authMiddleware,
  createProxyMiddleware({
    target: 'https://api.telegram.org',
    changeOrigin: true,
    secure: true,
    logLevel: 'warn',
    onProxyReq: (proxyReq, req, res) => {
      // Log requests (optional, remove in production for privacy)
      console.log(`[PROXY] ${req.method} ${req.path}`);
    },
    onError: (err, req, res) => {
      console.error('[PROXY ERROR]', err.message);
      res.status(502).json({ error: 'Proxy error', message: err.message });
    },
  })
);

// Proxy /file/* requests (for downloading files)
app.use(
  '/file/bot:token(*)',
  authMiddleware,
  createProxyMiddleware({
    target: 'https://api.telegram.org',
    changeOrigin: true,
    secure: true,
    logLevel: 'warn',
  })
);

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Telegram API Proxy running on port ${PORT}`);
  console.log(`📡 Proxying requests to https://api.telegram.org`);
  if (PROXY_SECRET) {
    console.log(`🔐 Authentication enabled (X-Proxy-Secret header required)`);
  }
});

