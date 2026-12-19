const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');

let mongoServer;
let userToken;
let adminToken;
let createdProductId;

const TEST_ADMIN_KEY = 'test-admin-reg-key-jest';

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-jest';
  process.env.ADMIN_REGISTRATION_KEY = TEST_ADMIN_KEY;
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}, 30000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('E-Commerce REST API Tests', () => {
  test('Health Check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');
  });

  test('Public User Registration (Role is strictly forced to "user")', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email: 'customer@example.com',
      password: 'password123',
      role: 'admin' // Attempting privilege escalation
    });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.role).toBe('user'); // Security check: must remain 'user'
    userToken = res.body.token;
  });

  test('Admin Secure Registration & Login', async () => {
    const failRes = await request(app).post('/api/auth/register-admin').send({
      name: 'Fake Admin',
      email: 'fakeadmin@example.com',
      password: 'adminpassword',
      adminKey: 'wrong-key'
    });
    expect(failRes.statusCode).toBe(403);

    const regRes = await request(app).post('/api/auth/register-admin').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'adminpassword',
      adminKey: TEST_ADMIN_KEY
    });
    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.user.role).toBe('admin');
    adminToken = regRes.body.token;
  });

  test('Fetch Product Listing', async () => {
    const res = await request(app).get('/api/products');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('products');
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  test('Admin Create Product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Smart Mug',
        description: 'Keep drinks hot all day long.',
        price: 79.99,
        category: 'Lifestyle',
        stock: 12,
        imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80'
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Test Smart Mug');
    createdProductId = res.body._id;
  });

  test('Add to Cart & Checkout Order', async () => {
    // Add to cart
    const cartRes = await request(app)
      .post('/api/cart/add')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: createdProductId, quantity: 2 });
    expect(cartRes.statusCode).toBe(200);
    expect(cartRes.body.items.length).toBeGreaterThan(0);

    // Checkout
    const orderRes = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        shippingAddress: {
          street: '123 Market St',
          city: 'San Francisco',
          state: 'CA',
          zipCode: '94105',
          country: 'USA'
        }
      });
    expect(orderRes.statusCode).toBe(201);
    expect(orderRes.body.order.totalAmount).toBe(159.98);
  });

  test('Fetch User Orders & Verify Cart Cleared + Stock Deducted', async () => {
    const res = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);

    const cartRes = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${userToken}`);
    expect(cartRes.statusCode).toBe(200);
    expect(cartRes.body.items.length).toBe(0);

    const prodRes = await request(app).get(`/api/products/${createdProductId}`);
    expect(prodRes.statusCode).toBe(200);
    expect(prodRes.body.stock).toBe(10);
  });

  test('Checkout Stock Rollback on Insufficient Stock', async () => {
    const secondProdRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Limited Edition Item',
        description: 'Only 1 in stock',
        price: 50.0,
        category: 'Lifestyle',
        stock: 2,
        imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80'
      });
    expect(secondProdRes.statusCode).toBe(201);
    const secondId = secondProdRes.body._id;

    await request(app)
      .post('/api/cart/add')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: createdProductId, quantity: 2 });

    await request(app)
      .post('/api/cart/add')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: secondId, quantity: 2 });

    // Reduce second product stock to 1 behind the scenes so checkout fails mid-loop
    const Product = require('../models/Product');
    await Product.findByIdAndUpdate(secondId, { stock: 1 });

    const failOrderRes = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        shippingAddress: {
          street: '123 Market St',
          city: 'San Francisco',
          state: 'CA',
          zipCode: '94105',
          country: 'USA'
        }
      });
    expect(failOrderRes.statusCode).toBe(400);

    // First product stock must still be 10 (no deduction)
    const firstProdAfter = await request(app).get(`/api/products/${createdProductId}`);
    expect(firstProdAfter.body.stock).toBe(10);
  });
});
