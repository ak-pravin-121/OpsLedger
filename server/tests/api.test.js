// Full workflow tests against a throwaway in-memory MongoDB (no Atlas needed).
// The first run downloads a MongoDB binary, so it needs internet access once.
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';
// A supertest client that is already logged in.
const client = () => request.agent(app).set('Authorization', `Bearer ${jwt.sign({ sub: 'a'.repeat(24) }, 'test-secret')}`);
const Incident = require('../src/models/Incident');
const Deployment = require('../src/models/Deployment');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  await Promise.all([Incident.deleteMany({}), Deployment.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const validIncident = { title: 'Checkout failing', service: 'payments', severity: 'High', reportedBy: 'Asha' };
const validDeployment = { service: 'payments', version: 'v1.2.3', environment: 'production', deployedBy: 'Asha' };

describe('Incidents', () => {
  test('creates an incident and returns 201', async () => {
    const res = await client().post('/api/incidents').send(validIncident);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Open');
    expect(await Incident.countDocuments()).toBe(1);
  });

  test('returns field errors for invalid input', async () => {
    const res = await client().post('/api/incidents').send({ title: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.errors.title).toBeDefined();
    expect(res.body.errors.service).toBeDefined();
    expect(await Incident.countDocuments()).toBe(0);
  });

  test('ignores fields that are not whitelisted', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ ...validIncident, resolvedAt: '2020-01-01', _id: '507f1f77bcf86cd799439011' });
    expect(res.status).toBe(201);
    expect(res.body.data.resolvedAt).toBeNull();
    expect(res.body.data._id).not.toBe('507f1f77bcf86cd799439011');
  });

  test('filters by severity, status and search text', async () => {
    await Incident.create(validIncident);
    await Incident.create({ ...validIncident, title: 'Slow search', service: 'search', severity: 'Low', status: 'Resolved' });

    const bySeverity = await client().get('/api/incidents?severity=High');
    expect(bySeverity.body.data).toHaveLength(1);

    const byStatus = await client().get('/api/incidents?status=Resolved');
    expect(byStatus.body.data[0].title).toBe('Slow search');

    const bySearch = await client().get('/api/incidents?q=SEARCH');
    expect(bySearch.body.data).toHaveLength(1);
  });

  test('sets resolvedAt when resolved and clears it when reopened', async () => {
    const created = await client().post('/api/incidents').send(validIncident);
    const id = created.body.data._id;

    const resolved = await client().put(`/api/incidents/${id}`).send({ status: 'Resolved' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.resolvedAt).not.toBeNull();

    const reopened = await client().put(`/api/incidents/${id}`).send({ status: 'Open' });
    expect(reopened.body.data.resolvedAt).toBeNull();
  });

  test('rejects an invalid update', async () => {
    const created = await client().post('/api/incidents').send(validIncident);
    const res = await client().put(`/api/incidents/${created.body.data._id}`).send({ severity: 'Nope' });
    expect(res.status).toBe(400);
    expect(res.body.errors.severity).toBeDefined();
  });

  test('deletes an incident, then returns 404 for it', async () => {
    const created = await client().post('/api/incidents').send(validIncident);
    const id = created.body.data._id;

    expect((await client().delete(`/api/incidents/${id}`)).status).toBe(204);
    expect((await client().get(`/api/incidents/${id}`)).status).toBe(404);
    expect((await client().delete(`/api/incidents/${id}`)).status).toBe(404);
  });
});

describe('Deployments', () => {
  test('creates and lists deployments', async () => {
    const created = await client().post('/api/deployments').send(validDeployment);
    expect(created.status).toBe(201);

    const list = await client().get('/api/deployments?environment=production');
    expect(list.body.data).toHaveLength(1);
  });

  test('rejects a bad version', async () => {
    const res = await client().post('/api/deployments').send({ ...validDeployment, version: 'latest' });
    expect(res.status).toBe(400);
    expect(res.body.errors.version).toBeDefined();
  });

  test('deletes a deployment', async () => {
    const created = await client().post('/api/deployments').send(validDeployment);
    expect((await client().delete(`/api/deployments/${created.body.data._id}`)).status).toBe(204);
    expect(await Deployment.countDocuments()).toBe(0);
  });
});

describe('Stats', () => {
  test('summarises incidents and deployments', async () => {
    await Incident.create({ ...validIncident, severity: 'Critical' });
    await Incident.create({ ...validIncident, status: 'Resolved' });
    await Deployment.create(validDeployment);
    await Deployment.create({ ...validDeployment, result: 'Failed' });

    const res = await client().get('/api/stats');
    expect(res.status).toBe(200);
    expect(res.body.data.openIncidents).toBe(1);
    expect(res.body.data.criticalOpen).toBe(1);
    expect(res.body.data.resolvedIncidents).toBe(1);
    expect(res.body.data.deploymentsThisWeek).toBe(2);
    expect(res.body.data.failedThisWeek).toBe(1);
    expect(res.body.data.openBySeverity.Critical).toBe(1);
    expect(res.body.data.openBySeverity.Low).toBe(0);
  });
});
