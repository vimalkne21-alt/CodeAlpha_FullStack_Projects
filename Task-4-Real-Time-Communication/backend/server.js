const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());
app.set('io', io);

// Room participants tracking
const rooms = {};

// Socket.IO Real-Time & WebRTC Signaling
io.on('connection', (socket) => {
  console.log(`[WebRTC Signaling] Socket connected: ${socket.id}`);

  // Join Meeting Room
  socket.on('joinRoom', ({ roomId, user }) => {
    socket.join(`meeting_${roomId}`);
    if (!rooms[roomId]) rooms[roomId] = {};
    rooms[roomId][socket.id] = user || { name: 'Guest User', id: socket.id };

    console.log(`[WebRTC Signaling] Socket ${socket.id} (${user?.name}) joined meeting_${roomId}`);

    // Notify other participants in the room
    socket.to(`meeting_${roomId}`).emit('userConnected', {
      socketId: socket.id,
      user: rooms[roomId][socket.id]
    });

    // Send existing participants list to joining user
    const participants = Object.keys(rooms[roomId]).map(id => ({
      socketId: id,
      user: rooms[roomId][id]
    }));
    socket.emit('existingParticipants', participants);
  });

  // WebRTC Signaling Events
  socket.on('webrtcOffer', ({ targetSocketId, offer }) => {
    io.to(targetSocketId).emit('webrtcOffer', {
      senderSocketId: socket.id,
      offer
    });
  });

  socket.on('webrtcAnswer', ({ targetSocketId, answer }) => {
    io.to(targetSocketId).emit('webrtcAnswer', {
      senderSocketId: socket.id,
      answer
    });
  });

  socket.on('webrtcIceCandidate', ({ targetSocketId, candidate }) => {
    io.to(targetSocketId).emit('webrtcIceCandidate', {
      senderSocketId: socket.id,
      candidate
    });
  });

  // Collaborative Whiteboard Events
  socket.on('whiteboardDraw', ({ roomId, drawData }) => {
    socket.to(`meeting_${roomId}`).emit('whiteboardDraw', drawData);
  });

  socket.on('whiteboardClear', ({ roomId }) => {
    socket.to(`meeting_${roomId}`).emit('whiteboardClear');
  });

  // Disconnection Handling
  socket.on('disconnecting', () => {
    for (const room of socket.rooms) {
      if (room.startsWith('meeting_')) {
        const roomId = room.replace('meeting_', '');
        if (rooms[roomId]) {
          delete rooms[roomId][socket.id];
          if (Object.keys(rooms[roomId]).length === 0) {
            delete rooms[roomId];
          }
          io.to(room).emit('userDisconnected', { socketId: socket.id });
        }
      }
    }
  });

  socket.on('disconnect', () => {
    console.log(`[WebRTC Signaling] Socket disconnected: ${socket.id}`);
  });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/meetings', require('./routes/meetings'));
app.use('/api/files', require('./routes/files'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Task 4 Real-Time WebRTC Communication Backend is active.' });
});

const PORT = process.env.PORT || 5004;
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`[Task 4 Server] WebRTC & Socket.IO running on port ${PORT}`);
    });
  });
}

app.server = server;
module.exports = app;
