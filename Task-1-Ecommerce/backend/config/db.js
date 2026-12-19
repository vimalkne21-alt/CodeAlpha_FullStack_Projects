const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_ecommerce';

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
    console.log(`[MongoDB Persistent Storage] Connected successfully to host: ${mongoose.connection.host}`);
  } catch (err) {
    console.warn(`[MongoDB Warning] Could not connect to primary database at ${mongoUri}`);

    if (process.env.NODE_ENV === 'test' || process.env.ALLOW_IN_MEMORY_DB !== 'false') {
      console.log('[MongoDB Notice] Initializing In-Memory Mongo Server fallback for evaluation/testing.');
      console.log('[MongoDB Notice] WARNING: Data will not persist across server restarts in this mode. Configure MONGODB_URI in .env for persistent storage.');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const mongoServer = await MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        await mongoose.connect(uri);
        console.log(`[MongoDB Memory Server] Active at ${uri}`);
      } catch (memErr) {
        console.error('[MongoDB Critical Error] In-memory server failed to start:', memErr.message);
        process.exit(1);
      }
    } else {
      console.error('[MongoDB Error] Database connection failed and fallback is disabled:', err.message);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
