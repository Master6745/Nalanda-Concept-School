const mongoose = require('mongoose');

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.log('✅ MongoDB connection established.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('🔄 MongoDB reconnected.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected.');
  });

  mongoose.connection.on('error', (err) => {
    console.warn('⚠️  MongoDB connection error:', err.message);
  });
}

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_portal';
  attachConnectionListeners();

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`⚠️  MongoDB Connection Warning: ${error.message}`);
    console.warn(
      '👉 Tip: Set your MongoDB Atlas URI in server/.env (e.g. MONGODB_URI=mongodb+srv://...)'
    );
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        '👉 Server will continue running in in-memory simulation mode so login/APIs can still be tested.'
      );
    }
  }
};

const getStatus = () => mongoose.connection.readyState === 1;

module.exports = { connectDB, getStatus };
