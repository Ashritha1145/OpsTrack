const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const { connectTestDB, clearTestDB, disconnectTestDB } = require('./setup');

describe('Incident Management & Dashboard APIs', () => {
  const app = createApp();
  let adminToken;
  let adminUser;
  let aliceToken;
  let aliceUser;
  let bobToken;
  let bobUser;

  async function seedUsersAndTokens() {
    adminUser = await User.create({
      name: 'Ops Admin',
      email: 'admin@test.local',
      password: 'Password123!',
      role: 'admin',
    });
    aliceUser = await User.create({
      name: 'Alice Nair',
      email: 'alice@test.local',
      password: 'Password123!',
      role: 'user',
    });
    bobUser = await User.create({
      name: 'Bob Kulkarni',
      email: 'bob@test.local',
      password: 'Password123!',
      role: 'user',
    });

    const [adminRes, aliceRes, bobRes] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'admin@test.local', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'alice@test.local', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'bob@test.local', password: 'Password123!' }),
    ]);

    adminToken = adminRes.body.data.token;
    aliceToken = aliceRes.body.data.token;
    bobToken = bobRes.body.data.token;
  }

  async function createSampleIncident(token = aliceToken, overrides = {}) {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Primary VPN concentrator unreachable',
        description: 'Engineers cannot establish IPSec tunnels since 09:00 UTC.',
        category: 'Network',
        priority: 'High',
        ...overrides,
      });
    return res.body.data;
  }

  beforeAll(async () => {
    await connectTestDB();
  }, 120000);

  beforeEach(async () => {
    await clearTestDB();
    await seedUsersAndTokens();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('7. creates an incident with server-enforced Open status, incidentNumber, and activity log', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Core VPN tunnel flapping',
        description: 'Remote users experiencing packet loss every 10 minutes.',
        category: 'Network',
        priority: 'Critical',
        status: 'Closed',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('Open');
    expect(res.body.data.incidentNumber).toMatch(/^INC-\d{4}-[A-F0-9]{6}$/);
    expect(res.body.data.reportedBy._id).toBe(aliceUser._id.toString());
    expect(res.body.data.activityLog).toHaveLength(1);
    expect(res.body.data.activityLog[0].action).toBe('Incident Created');
  });

  it('8. rejects invalid incident input and malformed ObjectId with 400', async () => {
    const badCreate = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Bad',
        description: 'Too short',
        category: 'InvalidCategory',
        priority: 'Urgent',
      });

    expect(badCreate.statusCode).toBe(400);
    expect(badCreate.body.success).toBe(false);
    expect(Array.isArray(badCreate.body.errors)).toBe(true);

    const badId = await request(app)
      .get('/api/incidents/not-a-valid-object-id')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(badId.statusCode).toBe(400);
  });

  it('9. retrieves incident details and scoped incident lists', async () => {
    const incident = await createSampleIncident(aliceToken);

    const listRes = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.incidents).toHaveLength(1);

    const detailRes = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body.data.incidentNumber).toBe(incident.incidentNumber);
  });

  it('10. enforces incident ownership and prevents standard users from escalating priority or editing others tickets', async () => {
    const incident = await createSampleIncident(aliceToken);

    const bobGet = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobGet.statusCode).toBe(403);

    const bobPatch = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Unauthorized title change' });
    expect(bobPatch.statusCode).toBe(403);

    const alicePriorityPatch = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ priority: 'Low' });
    expect(alicePriorityPatch.statusCode).toBe(403);

    const aliceValidPatch = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Updated VPN gateway stability issue' });
    expect(aliceValidPatch.statusCode).toBe(200);
    expect(aliceValidPatch.body.data.activityLog).toHaveLength(2);
  });

  it('11. allows administrators to assign incidents and grants assignee access', async () => {
    const incident = await createSampleIncident(aliceToken);

    const assignRes = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: bobUser._id.toString() });

    expect(assignRes.statusCode).toBe(200);
    expect(assignRes.body.data.assignedTo._id).toBe(bobUser._id.toString());

    const bobGet = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobGet.statusCode).toBe(200);
  });

  it('12. rejects unauthorized incident assignment by standard users with 403', async () => {
    const incident = await createSampleIncident(aliceToken);

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ assignedTo: bobUser._id.toString() });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('13. allows valid status transitions Open -> In Progress -> Resolved -> Closed with activity logs', async () => {
    const incident = await createSampleIncident(aliceToken);
    await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: bobUser._id.toString() });

    const inProgressRes = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'In Progress' });
    expect(inProgressRes.statusCode).toBe(200);
    expect(inProgressRes.body.data.status).toBe('In Progress');

    const resolvedRes = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Restarted IPSec daemon and verified tunnel uptime.',
      });
    expect(resolvedRes.statusCode).toBe(200);
    expect(resolvedRes.body.data.status).toBe('Resolved');
    expect(resolvedRes.body.data.resolvedAt).toBeTruthy();

    const closedRes = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Closed' });
    expect(closedRes.statusCode).toBe(200);
    expect(closedRes.body.data.status).toBe('Closed');
    expect(closedRes.body.data.activityLog.length).toBeGreaterThanOrEqual(5);
  });

  it('14. rejects invalid status transitions, unauthorized progress/close, and edits on Closed incidents', async () => {
    const incident = await createSampleIncident(aliceToken);
    await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: bobUser._id.toString() });

    const skipRes = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Resolved', resolutionNotes: 'Skipped In Progress' });
    expect(skipRes.statusCode).toBe(400);

    const unassignedProgress = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'In Progress' });
    expect(unassignedProgress.statusCode).toBe(403);

    await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'In Progress' });
    await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Resolved', resolutionNotes: 'Fixed gateway route.' });

    const userClose = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Closed' });
    expect(userClose.statusCode).toBe(403);

    await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Closed' });

    const editClosed = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Attempt edit after closed' });
    expect(editClosed.statusCode).toBe(400);
  });

  it('15. rejects resolving an incident when resolution notes are missing', async () => {
    const incident = await createSampleIncident(aliceToken);
    await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: bobUser._id.toString() });
    await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'In Progress' });

    const missingNotes = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Resolved', resolutionNotes: '   ' });

    expect(missingNotes.statusCode).toBe(400);
    expect(missingNotes.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: expect.stringMatching(/resolution notes/i),
        }),
      ])
    );
  });

  it('16. enforces administrator-only incident deletion', async () => {
    const incident = await createSampleIncident(aliceToken);

    const userDelete = await request(app)
      .delete(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(userDelete.statusCode).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDelete.statusCode).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(afterDelete.statusCode).toBe(404);
  });

  it('17. supports search, filtering, and pagination', async () => {
    await createSampleIncident(aliceToken, {
      title: 'Core Firewall packet inspection spike',
      category: 'Security',
      priority: 'Critical',
    });
    await createSampleIncident(bobToken, {
      title: 'Laptop battery swelling report',
      category: 'Hardware',
      priority: 'Low',
    });

    const searchRes = await request(app)
      .get('/api/incidents?search=Firewall&priority=Critical&category=Security&page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.data.incidents).toHaveLength(1);
    expect(searchRes.body.data.pagination.total).toBe(1);
    expect(searchRes.body.data.incidents[0].title).toContain('Firewall');
  });

  it('19. rejects empty and unknown incident update fields', async () => {
    const incident = await createSampleIncident(aliceToken);

    const emptyUpdate = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(emptyUpdate.statusCode).toBe(400);
    expect(emptyUpdate.body.message).toBe('Invalid request data');

    const unknownUpdate = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Closed' });

    expect(unknownUpdate.statusCode).toBe(400);
    expect(unknownUpdate.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: 'Update contains unsupported incident fields' }),
      ])
    );
  });

  it('20. trims assigned user IDs for assignment', async () => {
    const incident = await createSampleIncident(aliceToken);
    const paddedId = `  ${bobUser._id.toString()}  `;

    const assignRes = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: paddedId });

    expect(assignRes.statusCode).toBe(200);
    expect(assignRes.body.data.assignedTo._id).toBe(bobUser._id.toString());
  });

  it('21. rejects non-text and excessively long search query values', async () => {
    const arraySearch = await request(app)
      .get('/api/incidents?search[]=Firewall&search[]=Other')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(arraySearch.statusCode).toBe(400);
    expect(arraySearch.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'search', message: 'Search must be text' }),
      ])
    );

    const longSearch = await request(app)
      .get(`/api/incidents?search=${'a'.repeat(101)}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(longSearch.statusCode).toBe(400);
  });

  it('22. calculates role-scoped and global dashboard statistics from database records', async () => {
    await createSampleIncident(aliceToken, { priority: 'Critical', category: 'Security' });
    await createSampleIncident(bobToken, { priority: 'Low', category: 'Hardware' });

    const aliceStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceStats.statusCode).toBe(200);
    expect(aliceStats.body.data.scope).toBe('personal');
    expect(aliceStats.body.data.total).toBe(1);
    expect(aliceStats.body.data.critical).toBe(1);

    const adminStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminStats.statusCode).toBe(200);
    expect(adminStats.body.data.scope).toBe('global');
    expect(adminStats.body.data.total).toBe(2);
    expect(adminStats.body.data.open).toBe(2);
    expect(adminStats.body.data.recentIncidents).toHaveLength(2);
  });
});
