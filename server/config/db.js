const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_portal';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);
  } catch (error) {
    isConnected = false;
    console.warn(`⚠️  MongoDB Connection Warning: ${error.message}`);
    console.warn(`👉 Tip: Set your MongoDB Atlas URI in server/.env (e.g. MONGODB_URI=mongodb+srv://...)`);
    console.warn(`👉 Server will continue running in in-memory simulation mode so login/APIs can still be tested.`);
  }
};

const getStatus = () => isConnected;

module.exports = { connectDB, getStatus };
