const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /api/health', () => {
  const app = createApp();

  it('returns 200 OK with API health metadata', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('OpsTrack API is healthy');
    expect(res.body.data).toHaveProperty('status', 'ok');
    expect(res.body.data).toHaveProperty('database');
    expect(res.body.data).toHaveProperty('timestamp');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
