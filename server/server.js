const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { connectDB, getStatus } = require('./config/db');
const { getAllowedOrigins, getJwtSecret, isProduction } = require('./config/env');
const { sanitizeInput, apiLimiter } = require('./middleware/security');

const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const adminRoutes = require('./routes/admin');
const noticeRoutes = require('./routes/notices');
const publishedResultRoutes = require('./routes/publishedResults');
const admissionRoutes = require('./routes/admissions');

function createApp() {
  // Validate JWT secret eagerly on startup
  getJwtSecret();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://images.unsplash.com',
            'https://*.googleusercontent.com',
            'https://drive.google.com',
          ],
          connectSrc: ["'self'", 'https://www.googleapis.com', 'https://*.googleusercontent.com'],
          frameSrc: ["'self'", 'https://www.google.com', 'https://maps.google.com'],
          objectSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // Production-grade CORS Allowlist (supports Vercel, Hostinger custom domains, and CORS_ORIGINS)
  const allowedOrigins = getAllowedOrigins();
  const corsOptionsDelegate = (req, callback) => {
    const rawOrigin = req.headers.origin;
    if (!rawOrigin) {
      return callback(null, { origin: true, credentials: true });
    }

    const normalizedOrigin = rawOrigin.trim().replace(/\/+$/, '').toLowerCase();
    let originHost = '';
    try {
      originHost = new URL(normalizedOrigin).host.toLowerCase();
    } catch {
      originHost = '';
    }

    const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();

    const isVercelPreview = /^https:\/\/nalanda-concept-school(-[a-z0-9-]+)?\.vercel\.app$/.test(
      normalizedOrigin
    );
    const isSameHost = Boolean(originHost && requestHost && originHost === requestHost);
    const isAllowed =
      allowedOrigins.includes(normalizedOrigin) || isSameHost || isVercelPreview;

    if (isAllowed) {
      return callback(null, {
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
        optionsSuccessStatus: 204,
      });
    }

    const corsErr = new Error('CORS policy: Origin not allowed');
    corsErr.status = 403;
    return callback(corsErr);
  };

  app.use(cors(corsOptionsDelegate));
  app.options('*', cors(corsOptionsDelegate));

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ limit: '2mb', extended: true }));
  app.use(sanitizeInput);
  app.use('/api', apiLimiter);

  // Prevent caching of sensitive authenticated API responses
  app.use(['/api/admin', '/api/student', '/api/auth'], (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notices', noticeRoutes);
  app.use('/api/published-results', publishedResultRoutes);
  app.use('/api/admissions', admissionRoutes);

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'online',
      database: getStatus() ? 'connected' : 'disconnected',
      school: 'NALANDA CONCEPT SCHOOL - SD EDUCATION',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  // 404 Handler for API
  app.use('/api/*', (req, res) => {
    res.status(404).json({ success: false, message: 'API route not found' });
  });

  // Serve built React + Vite frontend when available
  const distPath = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global Error Handler
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ success: false, message: 'Malformed JSON request body.' });
    }
    if (err && err.status === 403) {
      return res.status(403).json({ success: false, message: err.message });
    }
    console.error('Unhandled Server Error:', err);
    return res.status(err.status || 500).json({
      success: false,
      message: err.status && err.status < 500 ? err.message : 'Internal server error',
      ...(isProduction() ? {} : { error: err.message }),
    });
  });

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  const app = createApp();

  connectDB().then(() => {
    const server = app.listen(PORT, () => {
      console.log(`\n======================================================`);
      console.log(`🎓 NALANDA CONCEPT SCHOOL - PORTAL BACKEND API SERVER`);
      console.log(`🚀 Running at: http://localhost:${PORT}`);
      console.log(`🔒 Auth API:   http://localhost:${PORT}/api/auth/login`);
      console.log(`📊 Health:     http://localhost:${PORT}/api/health`);
      console.log(`======================================================\n`);
    });

    const shutdown = (signal) => {
      console.log(`\nReceived ${signal}. Shutting down gracefully...`);
      server.close(() => {
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 8000).unref();
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  });
}

module.exports = { createApp };
