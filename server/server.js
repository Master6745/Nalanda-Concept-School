const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');

const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const adminRoutes = require('./routes/admin');
const noticeRoutes = require('./routes/notices');

const app = express();

// Middleware
app.use(cors({
  origin: (origin, callback) => callback(null, true), // Dynamically allow all origins (file://, localhost, live-server)
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Serve frontend static files if requested from this server
app.use(express.static(path.join(__dirname, '..')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notices', noticeRoutes);

// Root health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    school: 'NALANDA CONCEPT SCHOOL - SD EDUCATION',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// 404 Handler for API
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB and start server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`🎓 NALANDA CONCEPT SCHOOL - PORTAL BACKEND API SERVER`);
    console.log(`🚀 Running at: http://localhost:${PORT}`);
    console.log(`🔒 Auth API:   http://localhost:${PORT}/api/auth/login`);
    console.log(`📊 Health:     http://localhost:${PORT}/api/health`);
    console.log(`======================================================\n`);
  });
});
