const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the provided URI.
 * Throws if MONGODB_URI is missing or the connection fails.
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };
