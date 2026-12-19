const express = require('express');
const router = express.Router();
const Meeting = require('../models/Meeting');
const { auth } = require('../middleware/auth');

// Generate unique room ID helper
const generateRoomId = () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 9; i++) {
    if (i === 3 || i === 6) result += '-';
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// POST Create Meeting Room
router.post('/create', auth, async (req, res) => {
  try {
    const { title, passcode } = req.body;
    const roomId = generateRoomId();

    const meeting = new Meeting({
      roomId,
      title: title || 'CodeAlpha Real-Time Video Call',
      host: req.user.id,
      passcode: passcode || ''
    });

    await meeting.save();
    res.status(201).json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Join / Verify Meeting Room Access
router.post('/join', auth, async (req, res) => {
  try {
    const { roomId, passcode } = req.body;
    if (!roomId) return res.status(400).json({ error: 'Room ID is required.' });

    const meeting = await Meeting.findOne({ roomId: roomId.trim().toLowerCase() }).populate('host', 'name email avatarUrl');
    if (!meeting) return res.status(404).json({ error: 'Meeting room not found.' });

    if (meeting.passcode && meeting.passcode !== passcode) {
      return res.status(403).json({ error: 'Invalid meeting passcode.' });
    }

    res.json({
      message: 'Access granted',
      meeting
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Meeting Details by Room ID
router.get('/:roomId', auth, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId.toLowerCase() }).populate('host', 'name email avatarUrl');
    if (!meeting) return res.status(404).json({ error: 'Meeting not found.' });
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
