const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const { connectTestDB, clearTestDB, disconnectTestDB } = require('./setup');

describe('Authentication & User RBAC APIs', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDB();
  }, 120000);

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('registers a new standard user and never elevates role from request body', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Nair',
      email: 'Alice.Nair@Example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice.nair@example.com');
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice Nair',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'ALICE@example.com',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid registration data with 400 and validation errors', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('logs in a registered user and returns JWT + profile without password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob Kulkarni',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('bob@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects invalid login credentials with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob Kulkarni',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword!',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks unauthorized access to /api/auth/me and allows authenticated access', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.statusCode).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Priya Menon',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.data.token}`);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.user.email).toBe('priya@example.com');
  });

  it('restricts GET /api/users to admin role only', async () => {
    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Standard User',
      email: 'user@example.com',
      password: 'Password123!',
    });

    const forbiddenRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${userRes.body.data.token}`);
    expect(forbiddenRes.statusCode).toBe(403);

    await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPassword123!',
      role: 'admin',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'AdminPassword123!',
    });

    const adminRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminLogin.body.data.token}`);

    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.success).toBe(true);
    expect(adminRes.body.data.length).toBe(2);
    expect(adminRes.body.data[0].password).toBeUndefined();
  });
});
