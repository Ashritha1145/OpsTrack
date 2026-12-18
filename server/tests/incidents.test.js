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
    const admin = await User.create({
      name: 'Ops Admin',
      email: 'admin@test.local',
      password: 'Password123!',
      role: 'admin',
    });
    const alice = await User.create({
      name: 'Alice Nair',
      email: 'alice@test.local',
      password: 'Password123!',
      role: 'user',
    });
    const bob = await User.create({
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

    adminUser = admin;
    aliceUser = alice;
    bobUser = bob;
    adminToken = adminRes.body.data.token;
    aliceToken = aliceRes.body.data.token;
    bobToken = bobRes.body.data.token;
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

  it('creates an incident with server-enforced Open status, incidentNumber, and activity log', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Primary VPN concentrator unreachable',
        description: 'Engineers cannot establish IPSec tunnels since 09:00 UTC.',
        category: 'Network',
        priority: 'Critical',
        status: 'Closed', // should be ignored by server
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('Open');
    expect(res.body.data.incidentNumber).toMatch(/^INC-\d{4}-[A-F0-9]{6}$/);
    expect(res.body.data.reportedBy._id).toBe(aliceUser._id.toString());
    expect(res.body.data.activityLog).toHaveLength(1);
    expect(res.body.data.activityLog[0].action).toBe('Incident Created');
  });

  it('rejects invalid incident input with 400 and invalid ObjectId with 400', async () => {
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

  it('retrieves accessible incidents and enforces ownership restrictions', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Database deadlock on billing service',
        description: 'Batch job triggered row locks on invoices table.',
        category: 'Database',
        priority: 'High',
      });

    const incidentId = createRes.body.data._id;

    // Reporter (Alice) can view
    const aliceGet = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceGet.statusCode).toBe(200);

    // Unrelated user (Bob) cannot view or edit
    const bobGet = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobGet.statusCode).toBe(403);

    const bobPatch = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Unauthorized title change attempt' });
    expect(bobPatch.statusCode).toBe(403);

    // Reporter cannot arbitrarily change priority
    const alicePriorityPatch = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ priority: 'Low' });
    expect(alicePriorityPatch.statusCode).toBe(403);

    // Reporter can edit title/description/category while Open
    const aliceValidPatch = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Database deadlock on billing batch worker' });
    expect(aliceValidPatch.statusCode).toBe(200);
    expect(aliceValidPatch.body.data.activityLog.length).toBe(2);
  });

  it('allows admin assignment and rejects unauthorized assignment by standard users', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Cloud NAT gateway packet loss',
        description: 'Outbound requests timing out in us-east-1a.',
        category: 'Cloud Infrastructure',
        priority: 'High',
      });

    const incidentId = createRes.body.data._id;

    const userAssign = await request(app)
      .patch(`/api/incidents/${incidentId}/assign`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ assignedTo: bobUser._id.toString() });
    expect(userAssign.statusCode).toBe(403);

    const adminAssign = await request(app)
      .patch(`/api/incidents/${incidentId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: bobUser._id.toString() });

    expect(adminAssign.statusCode).toBe(200);
    expect(adminAssign.body.data.assignedTo._id).toBe(bobUser._id.toString());

    // Now Bob (as assignee) can retrieve the incident
    const bobGet = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobGet.statusCode).toBe(200);
  });

  it('enforces valid status transitions, mandatory resolution notes, admin-only close, and closed lock', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'SSO SAML assertion validation error',
        description: 'IdP clock skew causing invalid signature errors.',
        category: 'Security',
        priority: 'Critical',
      });
    const incidentId = createRes.body.data._id;

    await request(app)
      .patch(`/api/incidents/${incidentId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: bobUser._id.toString() });

    // Invalid direct skip Open -> Resolved
    const skipRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Resolved', resolutionNotes: 'Skipped step' });
    expect(skipRes.statusCode).toBe(400);

    // Unassigned reporter (Alice) cannot move to In Progress
    const aliceStart = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'In Progress' });
    expect(aliceStart.statusCode).toBe(403);

    // Assigned user (Bob) moves Open -> In Progress
    const bobStart = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'In Progress' });
    expect(bobStart.statusCode).toBe(200);
    expect(bobStart.body.data.status).toBe('In Progress');

    // Missing resolution notes rejected when resolving
    const missingNotes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Resolved', resolutionNotes: '   ' });
    expect(missingNotes.statusCode).toBe(400);

    // Assigned user resolves with mandatory resolutionNotes
    const bobResolve = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Synchronized NTP daemon on SSO nodes and verified logins.',
      });
    expect(bobResolve.statusCode).toBe(200);
    expect(bobResolve.body.data.status).toBe('Resolved');
    expect(bobResolve.body.data.resolvedAt).toBeTruthy();

    // Standard user (even assigned) cannot close a resolved incident
    const bobClose = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'Closed' });
    expect(bobClose.statusCode).toBe(403);

    // Admin closes resolved incident
    const adminClose = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Closed' });
    expect(adminClose.statusCode).toBe(200);
    expect(adminClose.body.data.status).toBe('Closed');

    // Closed incident cannot be modified through normal PATCH
    const modifyClosed = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Should fail on closed incident' });
    expect(modifyClosed.statusCode).toBe(400);
  });

  it('enforces administrator-only deletion', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Printer spooler stuck on floor 3',
        description: 'Print queue fails to clear stale PDF jobs.',
        category: 'Hardware',
        priority: 'Low',
      });
    const incidentId = createRes.body.data._id;

    const userDelete = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(userDelete.statusCode).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDelete.statusCode).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(afterDelete.statusCode).toBe(404);
  });

  it('supports search, filtering, pagination, and role-scoped dashboard stats', async () => {
    const inc1 = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Core Firewall packet inspection spike',
        description: 'High CPU utilization on perimeter firewall.',
        category: 'Security',
        priority: 'Critical',
      });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        title: 'Laptop battery swelling report',
        description: 'Replacement battery needed for engineering laptop.',
        category: 'Hardware',
        priority: 'Low',
      });

    await request(app)
      .patch(`/api/incidents/${inc1.body.data._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: adminUser._id.toString() });

    const searchRes = await request(app)
      .get('/api/incidents?search=Firewall&priority=Critical&category=Security&page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.data.incidents).toHaveLength(1);
    expect(searchRes.body.data.pagination.total).toBe(1);

    // Alice only sees her own 1 incident in dashboard stats
    const aliceStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceStats.statusCode).toBe(200);
    expect(aliceStats.body.data.scope).toBe('personal');
    expect(aliceStats.body.data.total).toBe(1);
    expect(aliceStats.body.data.critical).toBe(1);

    // Admin sees global stats (both incidents)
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
