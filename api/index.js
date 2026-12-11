let app = null;
let dbPromise = null;

module.exports = async (req, res) => {
  try {
    if (!app) {
      const { createApp } = require('../server/server');
      app = createApp();
    }
    if (!dbPromise) {
      const { connectDB } = require('../server/config/db');
      dbPromise = connectDB().catch((err) => {
        dbPromise = null;
        console.error('[Vercel API] MongoDB connection error:', err.message);
      });
    }
    await dbPromise;
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API] Invocation error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Serverless function error',
    });
  }
};
