// These tests need no database: they cover model validation and the
// request checks that happen before any database call.
const request = require('supertest');
const app = require('../src/app');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';
// A supertest client that is already logged in.
const client = () => request.agent(app).set('Authorization', `Bearer ${jwt.sign({ sub: 'a'.repeat(24) }, 'test-secret')}`);
const Incident = require('../src/models/Incident');
const Deployment = require('../src/models/Deployment');

describe('Incident model validation', () => {
  test('rejects a document with no required fields', () => {
    const error = new Incident({}).validateSync();
    expect(error.errors.title).toBeDefined();
    expect(error.errors.service).toBeDefined();
    expect(error.errors.reportedBy).toBeDefined();
  });

  test('rejects an unknown severity and a too-short title', () => {
    const error = new Incident({ title: 'ab', service: 'api', reportedBy: 'Sam', severity: 'Huge' }).validateSync();
    expect(error.errors.title.message).toMatch(/at least 3/);
    expect(error.errors.severity).toBeDefined();
  });

  test('accepts a valid incident and applies defaults', () => {
    const incident = new Incident({ title: 'DB slow', service: 'orders', reportedBy: 'Sam' });
    expect(incident.validateSync()).toBeUndefined();
    expect(incident.severity).toBe('Medium');
    expect(incident.status).toBe('Open');
  });
});

describe('Deployment model validation', () => {
  test('rejects a badly formatted version', () => {
    const error = new Deployment({ service: 'api', version: 'latest', deployedBy: 'Sam' }).validateSync();
    expect(error.errors.version).toBeDefined();
  });

  test.each(['1.4.2', 'v1.4.2'])('accepts version %s', (version) => {
    expect(new Deployment({ service: 'api', version, deployedBy: 'Sam' }).validateSync()).toBeUndefined();
  });
});

describe('API checks that run before the database', () => {
  test('GET /api/health returns ok', async () => {
    const res = await client().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('unknown route returns 404 JSON', async () => {
    const res = await client().get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/not found/i);
  });

  test('malformed id returns 400', async () => {
    const res = await client().get('/api/incidents/abc');
    expect(res.status).toBe(400);
  });

  test('invalid filter value returns 400', async () => {
    const res = await client().get('/api/incidents?severity=Bad');
    expect(res.status).toBe(400);
  });

  test('operator injection in a filter is rejected', async () => {
    const res = await client().get('/api/incidents?status[$ne]=Open');
    expect(res.status).toBe(400);
  });

  test('malformed JSON body returns 400', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/valid JSON/);
  });
});

test('rejects protected routes without a token', async () => {
  expect((await request(app).get('/api/incidents')).status).toBe(401);
});
