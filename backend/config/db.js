const mongoose = require('mongoose');

let fallbackMode = false;

const isFallbackMode = () => fallbackMode || !process.env.MONGO_URI;

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    fallbackMode = true;
    console.warn('MONGO_URI is not defined. Starting with in-memory fallback store.');
    return;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    const dbName = conn.connection.name || 'unknown';
    console.log(`✓ MongoDB Connected`);
    console.log(`Database: ${dbName}`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    console.warn('Falling back to in-memory store. You can still use the app without MongoDB.');
    fallbackMode = true;
  }
};

module.exports = { connectDB, isFallbackMode };

