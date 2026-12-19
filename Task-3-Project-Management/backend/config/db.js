const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_projectmanagement';
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
    console.log(`[MongoDB] Connected to ${mongoose.connection.host}`);
  } catch (err) {
    console.log('[MongoDB] Local connection failed, starting in-memory database fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const uri = mongoServer.getUri();
      await mongoose.connect(uri);
      console.log(`[MongoDB Memory Server] Connected to ${uri}`);
    } catch (memErr) {
      console.error('[MongoDB Error]', memErr.message);
    }
  }
};

module.exports = connectDB;
