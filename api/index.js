const { connectDB } = require('../server/config/db');
const { createApp } = require('../server/server');

let app = null;
let dbPromise = null;

module.exports = async (req, res) => {
  try {
    if (!app) {
      app = createApp();
    }
    if (!dbPromise) {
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
