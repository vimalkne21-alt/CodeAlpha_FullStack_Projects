const mongoose = require('mongoose');

const fileShareSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  originalName: { type: String, required: true },
  fileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FileShare', fileShareSchema);
