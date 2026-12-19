const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');

let mongoServer;
let user1Token, user1Id, user2Token, user2Id;
let createdPostId;
let uploadedFilePath;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-task2';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}, 30000);

afterAll(async () => {
  if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
    fs.unlinkSync(uploadedFilePath);
  }
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Social Media Platform REST API Tests', () => {
  test('Health Check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
  });

  test('User Registration & Login', async () => {
    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Alice Cooper',
      username: 'alice',
      email: 'alice@example.com',
      password: 'password123'
    });
    expect(res1.statusCode).toBe(201);
    user1Token = res1.body.token;
    user1Id = res1.body.user.id;

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Marley',
      username: 'bob',
      email: 'bob@example.com',
      password: 'password123'
    });
    expect(res2.statusCode).toBe(201);
    user2Token = res2.body.token;
    user2Id = res2.body.user.id;

    const loginRes = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'alice',
      password: 'password123'
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body).toHaveProperty('token');

    const badLogin = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'alice',
      password: 'wrongpassword'
    });
    expect(badLogin.statusCode).toBe(400);
  });

  test('Profile Fetching & Editing', async () => {
    const updateRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ name: 'Alice Updated', bio: 'Full-stack builder' });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.name).toBe('Alice Updated');
    expect(updateRes.body.bio).toBe('Full-stack builder');

    const profileRes = await request(app)
      .get('/api/users/profile/alice')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.body.user.name).toBe('Alice Updated');
  });

  test('Image Upload Authentication & Success', async () => {
    const unauthRes = await request(app).post('/api/posts/upload');
    expect(unauthRes.statusCode).toBe(401);

    // Minimal valid 1x1 PNG buffer
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    const uploadRes = await request(app)
      .post('/api/posts/upload')
      .set('Authorization', `Bearer ${user1Token}`)
      .attach('image', pngBuffer, { filename: 'test.png', contentType: 'image/png' });
    expect(uploadRes.statusCode).toBe(201);
    expect(uploadRes.body.imageUrl).toMatch(/^\/uploads\/post-/);
    uploadedFilePath = path.join(__dirname, '..', uploadRes.body.imageUrl);
  });

  test('Create, Edit & Authorization on Posts', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        content: 'Hello World! Testing social media platform.',
        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80'
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.content).toBe('Hello World! Testing social media platform.');
    createdPostId = res.body._id;

    // Unauthorized edit by user2
    const unauthEdit = await request(app)
      .put(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ content: 'Hacked!' });
    expect(unauthEdit.statusCode).toBe(403);

    // Authorized edit by owner
    const editRes = await request(app)
      .put(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Edited post content!' });
    expect(editRes.statusCode).toBe(200);
    expect(editRes.body.content).toBe('Edited post content!');
  });

  test('Like, Unlike & Comment on Post', async () => {
    const likeRes = await request(app)
      .post(`/api/posts/${createdPostId}/like`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(likeRes.statusCode).toBe(200);
    expect(likeRes.body.isLiked).toBe(true);
    expect(likeRes.body.likesCount).toBe(1);

    const unlikeRes = await request(app)
      .post(`/api/posts/${createdPostId}/like`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(unlikeRes.statusCode).toBe(200);
    expect(unlikeRes.body.isLiked).toBe(false);
    expect(unlikeRes.body.likesCount).toBe(0);

    const commentRes = await request(app)
      .post(`/api/posts/${createdPostId}/comments`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ content: 'Awesome post Alice!' });
    expect(commentRes.statusCode).toBe(201);
    expect(commentRes.body.content).toBe('Awesome post Alice!');

    const commentsList = await request(app).get(`/api/posts/${createdPostId}/comments`);
    expect(commentsList.statusCode).toBe(200);
    expect(commentsList.body.length).toBe(1);
  });

  test('Follow, Unfollow, Followers/Following Lists, Explore & Feed', async () => {
    const followRes = await request(app)
      .post(`/api/users/follow/${user2Id}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(followRes.statusCode).toBe(200);
    expect(followRes.body.isFollowing).toBe(true);

    const followersRes = await request(app).get(`/api/users/${user2Id}/followers`);
    expect(followersRes.statusCode).toBe(200);
    expect(followersRes.body.length).toBe(1);
    expect(followersRes.body[0].username).toBe('alice');

    const followingRes = await request(app).get(`/api/users/${user1Id}/following`);
    expect(followingRes.statusCode).toBe(200);
    expect(followingRes.body.length).toBe(1);
    expect(followingRes.body[0].username).toBe('bob');

    const exploreRes = await request(app).get('/api/users/search?q=bob');
    expect(exploreRes.statusCode).toBe(200);
    expect(exploreRes.body.some(u => u.username === 'bob')).toBe(true);

    const feedRes = await request(app)
      .get('/api/posts?feedType=following')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(feedRes.statusCode).toBe(200);
    expect(feedRes.body.length).toBe(1);

    // Unfollow
    const unfollowRes = await request(app)
      .post(`/api/users/follow/${user2Id}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(unfollowRes.statusCode).toBe(200);
    expect(unfollowRes.body.isFollowing).toBe(false);
  });

  test('Delete Post Authorization & Cleanup', async () => {
    const unauthDel = await request(app)
      .delete(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(unauthDel.statusCode).toBe(403);

    const delRes = await request(app)
      .delete(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(delRes.statusCode).toBe(200);
  });
});
