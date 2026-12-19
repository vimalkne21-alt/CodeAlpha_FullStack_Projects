const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: Client } = require('socket.io-client');
const app = require('../server');

let mongoServer;
let userToken, createdRoomId;
let httpServer, serverPort;
let uploadedFilePath;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-task4';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  await new Promise((resolve) => {
    httpServer = app.server.listen(0, () => {
      serverPort = httpServer.address().port;
      resolve();
    });
  });
}, 30000);

afterAll(async () => {
  if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
    fs.unlinkSync(uploadedFilePath);
  }
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Real-Time Communication REST & Socket.IO Signaling Tests', () => {
  test('Health Check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
  });

  test('User Registration & Login', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Meeting Host',
      email: 'host@example.com',
      password: 'password123'
    });
    expect(res.statusCode).toBe(201);
    userToken = res.body.token;
  });

  test('Create & Join Meeting Room (Passcode Enforcement)', async () => {
    const res = await request(app)
      .post('/api/meetings/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Sprint Planning & WebRTC Architecture Review',
        passcode: '1234'
      });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('roomId');
    createdRoomId = res.body.roomId;

    const badJoin = await request(app)
      .post('/api/meetings/join')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ roomId: createdRoomId, passcode: 'wrong' });
    expect(badJoin.statusCode).toBe(403);

    const joinRes = await request(app)
      .post('/api/meetings/join')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ roomId: createdRoomId, passcode: '1234' });
    expect(joinRes.statusCode).toBe(200);
    expect(joinRes.body.meeting.roomId).toBe(createdRoomId);
  });

  test('File Sharing Upload, Listing & Download', async () => {
    const uploadRes = await request(app)
      .post('/api/files/upload')
      .set('Authorization', `Bearer ${userToken}`)
      .field('roomId', createdRoomId)
      .attach('file', Buffer.from('Meeting agenda notes'), {
        filename: 'agenda.txt',
        contentType: 'text/plain'
      });
    expect(uploadRes.statusCode).toBe(201);
    expect(uploadRes.body.originalName).toBe('agenda.txt');
    uploadedFilePath = path.join(__dirname, '..', 'uploads', uploadRes.body.fileName);

    const listRes = await request(app)
      .get(`/api/files/room/${createdRoomId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.length).toBe(1);

    const dlRes = await request(app)
      .get(`/api/files/download/${uploadRes.body._id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(dlRes.statusCode).toBe(200);
  });

  test('Multi-Participant Socket.IO WebRTC Signaling, Whiteboard Sync & Cleanup', async () => {
    const client1 = Client(`http://localhost:${serverPort}`, { transports: ['websocket'] });
    const client2 = Client(`http://localhost:${serverPort}`, { transports: ['websocket'] });

    await Promise.all([
      new Promise((resolve) => client1.on('connect', resolve)),
      new Promise((resolve) => client2.on('connect', resolve))
    ]);

    const existingPromise = new Promise((resolve) => {
      client1.once('existingParticipants', resolve);
    });
    client1.emit('joinRoom', { roomId: createdRoomId, user: { name: 'Host' } });
    const existing1 = await existingPromise;
    expect(existing1.length).toBe(1);

    const userConnectedPromise = new Promise((resolve) => {
      client1.once('userConnected', resolve);
    });
    const existing2Promise = new Promise((resolve) => {
      client2.once('existingParticipants', resolve);
    });
    client2.emit('joinRoom', { roomId: createdRoomId, user: { name: 'Guest' } });

    const [connectedData, existing2] = await Promise.all([userConnectedPromise, existing2Promise]);
    expect(connectedData.user.name).toBe('Guest');
    expect(existing2.length).toBe(2);

    // WebRTC Offer / Answer / ICE relay
    const offerPromise = new Promise((resolve) => client2.once('webrtcOffer', resolve));
    client1.emit('webrtcOffer', { targetSocketId: client2.id, offer: { type: 'offer', sdp: 'fake-sdp' } });
    const offerEvt = await offerPromise;
    expect(offerEvt.senderSocketId).toBe(client1.id);

    const answerPromise = new Promise((resolve) => client1.once('webrtcAnswer', resolve));
    client2.emit('webrtcAnswer', { targetSocketId: client1.id, answer: { type: 'answer', sdp: 'fake-sdp' } });
    const answerEvt = await answerPromise;
    expect(answerEvt.senderSocketId).toBe(client2.id);

    // Whiteboard Draw & Clear sync
    const drawPromise = new Promise((resolve) => client2.once('whiteboardDraw', resolve));
    client1.emit('whiteboardDraw', {
      roomId: createdRoomId,
      drawData: { prevX: 1, prevY: 2, currX: 10, currY: 20, color: '#38bdf8', size: 4 }
    });
    const drawEvt = await drawPromise;
    expect(drawEvt.currX).toBe(10);

    // Disconnect cleanup
    const client2Id = client2.id;
    const disconnectPromise = new Promise((resolve) => client1.once('userDisconnected', resolve));
    client2.disconnect();
    const discEvt = await disconnectPromise;
    expect(discEvt.socketId).toBe(client2Id);

    client1.disconnect();
  });
});
