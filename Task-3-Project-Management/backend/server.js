const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.use(cors());
app.use(express.json());
app.set('io', io);

// Socket.IO Connection Handler
io.on('connection', (socket) => {
  console.log(`[Socket.IO Task 3] Client connected: ${socket.id}`);

  socket.on('joinProject', (projectId) => {
    socket.join(`project_${projectId}`);
    console.log(`[Socket.IO Task 3] Socket ${socket.id} joined room project_${projectId}`);
  });

  socket.on('leaveProject', (projectId) => {
    socket.leave(`project_${projectId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO Task 3] Client disconnected: ${socket.id}`);
  });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/tasks', require('./routes/tasks'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Task 3 Project Management Backend is running with Socket.IO.' });
});

const PORT = process.env.PORT || 5003;
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`[Task 3 Server] Running on port ${PORT}`);
    });
  });
}

app.server = server;
module.exports = app;
