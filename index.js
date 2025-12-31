/**
 * Telegram API Proxy Server
 * Deploy this on Railway to proxy Telegram API requests
 * 
 * Usage:
 *   Set TELEGRAM_API_ROOT=https://your-railway-app.up.railway.app
 *   in your main bot's environment
 * 
 * IMPORTANT: This proxy uses axios instead of http-proxy-middleware
 * to properly handle POST request bodies.
 */

const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;
const TELEGRAM_API = 'https://api.telegram.org';

// Optional: Secret key for authentication
const PROXY_SECRET = process.env.PROXY_SECRET || '';

// Enable CORS for all origins
app.use(cors());

// Parse JSON and URL-encoded bodies
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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
    version: '2.0.0',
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

// Generic proxy handler for all Telegram bot API methods
app.all('/bot:token/*', authMiddleware, async (req, res) => {
  const token = req.params.token;
  const method = req.params[0]; // Everything after /bot<token>/
  const telegramUrl = `${TELEGRAM_API}/bot${token}/${method}`;

  console.log(`[PROXY] ${req.method} /bot***/${method}`);

  try {
    const axiosConfig = {
      method: req.method,
      url: telegramUrl,
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/json',
      },
      timeout: 30000,
    };

    // Forward query parameters for GET requests
    if (req.method === 'GET' && Object.keys(req.query).length > 0) {
      axiosConfig.params = req.query;
    }

    // Forward body for POST/PUT/PATCH requests
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
      axiosConfig.data = req.body;
    }

    const response = await axios(axiosConfig);
    
    // Forward response status and body
    res.status(response.status).json(response.data);
  } catch (error) {
    if (error.response) {
      // Telegram API returned an error
      console.error(`[PROXY ERROR] Telegram API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      res.status(error.response.status).json(error.response.data);
    } else if (error.request) {
      // Request was made but no response received
      console.error(`[PROXY ERROR] No response from Telegram: ${error.message}`);
      res.status(502).json({ 
        error: 'Proxy error', 
        message: 'No response from Telegram API',
        details: error.message 
      });
    } else {
      // Something else went wrong
      console.error(`[PROXY ERROR] Request failed: ${error.message}`);
      res.status(500).json({ 
        error: 'Proxy error', 
        message: error.message 
      });
    }
  }
});

// Proxy /file/* requests (for downloading files)
app.get('/file/bot:token/*', authMiddleware, async (req, res) => {
  const token = req.params.token;
  const filePath = req.params[0];
  const telegramUrl = `${TELEGRAM_API}/file/bot${token}/${filePath}`;

  console.log(`[PROXY] GET file: /file/bot***/${filePath}`);

  try {
    const response = await axios({
      method: 'GET',
      url: telegramUrl,
      responseType: 'stream',
      timeout: 60000,
    });

    // Forward content type and other relevant headers
    if (response.headers['content-type']) {
      res.setHeader('Content-Type', response.headers['content-type']);
    }
    if (response.headers['content-length']) {
      res.setHeader('Content-Length', response.headers['content-length']);
    }

    // Pipe the file stream to response
    response.data.pipe(res);
  } catch (error) {
    console.error(`[PROXY ERROR] File download failed: ${error.message}`);
    res.status(error.response?.status || 502).json({ 
      error: 'File download failed', 
      message: error.message 
    });
  }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Telegram API Proxy v2.0 running on port ${PORT}`);
  console.log(`📡 Proxying requests to ${TELEGRAM_API}`);
  if (PROXY_SECRET) {
    console.log(`🔐 Authentication enabled (X-Proxy-Secret header required)`);
  }
});
