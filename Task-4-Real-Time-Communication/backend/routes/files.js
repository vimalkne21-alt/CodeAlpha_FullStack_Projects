const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const FileShare = require('../models/FileShare');
const { auth } = require('../middleware/auth');

// Storage config
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

// File validation filter: max 10MB, restrict executable extensions for security
const fileFilter = (req, file, cb) => {
  const forbiddenExts = ['.exe', '.sh', '.bat', '.cmd', '.vbs'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (forbiddenExts.includes(ext)) {
    return cb(new Error('Executable file types are restricted for security reasons.'));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter
});

// POST Upload Shared File
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    const { roomId } = req.body;
    if (!roomId) return res.status(400).json({ error: 'Room ID is required.' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    const fileShare = new FileShare({
      roomId: roomId.toLowerCase(),
      originalName: req.file.originalname,
      fileName: req.file.filename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploader: req.user.id
    });

    await fileShare.save();

    const populated = await FileShare.findById(fileShare._id).populate('uploader', 'name avatarUrl');

    const io = req.app.get('io');
    if (io) {
      io.to(`meeting_${roomId}`).emit('fileShared', { file: populated });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Shared Files for Room
router.get('/room/:roomId', auth, async (req, res) => {
  try {
    const files = await FileShare.find({ roomId: req.params.roomId.toLowerCase() })
      .sort({ createdAt: -1 })
      .populate('uploader', 'name avatarUrl');
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Download File
router.get('/download/:id', auth, async (req, res) => {
  try {
    const fileRecord = await FileShare.findById(req.params.id);
    if (!fileRecord) return res.status(404).json({ error: 'File not found.' });

    const filePath = path.join(uploadDir, fileRecord.fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File binary not found on disk.' });
    }

    res.download(filePath, fileRecord.originalName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
