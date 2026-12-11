const { connectDB } = require('../server/config/db');
const { createApp } = require('../server/server');

const app = createApp();
let dbPromise = null;

module.exports = async (req, res) => {
  if (!dbPromise) {
    dbPromise = connectDB().catch((err) => {
      dbPromise = null;
      console.error('[Vercel API] MongoDB connection error:', err.message);
    });
  }
  await dbPromise;
  return app(req, res);
};
