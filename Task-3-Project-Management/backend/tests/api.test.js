const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: Client } = require('socket.io-client');
const app = require('../server');

let mongoServer;
let ownerToken, memberToken, outsiderToken;
let memberId;
let createdProjectId, createdTaskId;
let httpServer, serverPort;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-task3';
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
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Project Management REST API & Socket.IO Multi-User Tests', () => {
  test('Health Check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
  });

  test('Register Multiple Users (Owner, Member, Outsider)', async () => {
    const r1 = await request(app).post('/api/auth/register').send({
      name: 'Owner User',
      email: 'owner@example.com',
      password: 'password123'
    });
    expect(r1.statusCode).toBe(201);
    ownerToken = r1.body.token;

    const r2 = await request(app).post('/api/auth/register').send({
      name: 'Team Member',
      email: 'member@example.com',
      password: 'password123'
    });
    expect(r2.statusCode).toBe(201);
    memberToken = r2.body.token;
    memberId = r2.body.user.id;

    const r3 = await request(app).post('/api/auth/register').send({
      name: 'Outsider User',
      email: 'outsider@example.com',
      password: 'password123'
    });
    expect(r3.statusCode).toBe(201);
    outsiderToken = r3.body.token;
  });

  test('Create Project & Team Member Management + Authorization', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Sprint 2025 Mobile App Redesign',
        description: 'Complete redesign of user onboarding flow.'
      });
    expect(res.statusCode).toBe(201);
    createdProjectId = res.body._id;

    // Outsider cannot view board or add members
    const outsiderBoard = await request(app)
      .get(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(outsiderBoard.statusCode).toBe(403);

    const outsiderInvite = await request(app)
      .post(`/api/projects/${createdProjectId}/members`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ email: 'member@example.com' });
    expect(outsiderInvite.statusCode).toBe(403);

    // Owner invites Team Member
    const inviteRes = await request(app)
      .post(`/api/projects/${createdProjectId}/members`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'member@example.com' });
    expect(inviteRes.statusCode).toBe(201);
    expect(inviteRes.body.user.email).toBe('member@example.com');
  });

  test('Real-Time Socket.IO Task Sync, Assignment, Priority, Due Date & Comments', async () => {
    const memberSocket = Client(`http://localhost:${serverPort}`, { transports: ['websocket'] });
    await new Promise((resolve) => memberSocket.on('connect', resolve));
    memberSocket.emit('joinProject', createdProjectId);

    // Wait slightly for room join
    await new Promise((r) => setTimeout(r, 50));

    const taskCreatedPromise = new Promise((resolve) => {
      memberSocket.once('taskCreated', (payload) => resolve(payload));
    });

    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        projectId: createdProjectId,
        title: 'Design Figma Wireframes',
        description: 'Create high fidelity mockups for dark mode.',
        priority: 'High',
        assigneeId: memberId,
        dueDate: '2026-12-31'
      });
    expect(taskRes.statusCode).toBe(201);
    createdTaskId = taskRes.body._id;

    const socketPayload = await taskCreatedPromise;
    expect(socketPayload.task._id).toBe(createdTaskId);
    expect(socketPayload.activity.action).toBe('CREATED_TASK');

    // Member updates task status & edits title
    const taskUpdatedPromise = new Promise((resolve) => {
      memberSocket.once('taskUpdated', (payload) => resolve(payload));
    });

    const updateRes = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'In Progress', title: 'Design Figma Wireframes v2', priority: 'Urgent' });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.status).toBe('In Progress');
    expect(updateRes.body.priority).toBe('Urgent');

    const updateSocketPayload = await taskUpdatedPromise;
    expect(updateSocketPayload.task.status).toBe('In Progress');

    // Member adds comment
    const commentRes = await request(app)
      .post(`/api/tasks/${createdTaskId}/comments`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ text: 'Working on dark mode variants now.' });
    expect(commentRes.statusCode).toBe(201);

    const commentsList = await request(app)
      .get(`/api/tasks/${createdTaskId}/comments`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(commentsList.statusCode).toBe(200);
    expect(commentsList.body.length).toBe(1);

    memberSocket.disconnect();
  });

  test('Fetch Project Board Activity History, Delete Task & Remove Member', async () => {
    const boardRes = await request(app)
      .get(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(boardRes.statusCode).toBe(200);
    expect(boardRes.body.tasks.length).toBe(1);
    expect(boardRes.body.activities.length).toBeGreaterThanOrEqual(4);

    // Outsider cannot delete task
    const outsiderDel = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(outsiderDel.statusCode).toBe(403);

    const delTaskRes = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delTaskRes.statusCode).toBe(200);

    const remMemberRes = await request(app)
      .delete(`/api/projects/${createdProjectId}/members/${memberId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(remMemberRes.statusCode).toBe(200);
  });
});
