const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the configured MONGO_URI environment variable.
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not configured');
  }
  await mongoose.connect(mongoUri);
  console.log('MongoDB connected successfully');
}

module.exports = connectDB;
