import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../src/app.js';

// Uses a separate database, which is wiped on every run.
const uri = process.env.TEST_MONGO_URI ?? 'mongodb://127.0.0.1:27017/labtrack_test';
const api = request(app);
const dueDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
let id;

before(async () => {
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  await mongoose.model('Component').init();
});
after(() => mongoose.disconnect());

const issue = (quantity, extra = {}) => api.post('/api/loans')
  .send({ component: id, student: 'Test', rollNo: 'ec001', quantity, dueDate, ...extra });

test('creates a component and rejects bad or duplicate input', async () => {
  const body = { name: 'Arduino Uno', category: 'Board', total: 3 };
  const res = await api.post('/api/components').send(body).expect(201);
  id = res.body._id;
  assert.equal(res.body.available, 3);
  await api.post('/api/components').send(body).expect(409);
  await api.post('/api/components').send({ name: 'X', category: 'Y', total: 1.5 }).expect(400);
});

test('validates loans', async () => {
  await issue(0).expect(400);
  await issue(1, { dueDate: '2000-01-01' }).expect(400);
  await issue(4).expect(409);
  await api.delete('/api/components/bad-id').expect(400);
});

test('concurrent requests cannot over-issue stock', async () => {
  const results = await Promise.all([issue(2), issue(2)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('return restores stock once, then delete works', async () => {
  await api.delete(`/api/components/${id}`).expect(409);
  const { body: [loan] } = await api.get('/api/loans').expect(200);
  await api.patch(`/api/loans/${loan._id}/return`).expect(200);
  await api.patch(`/api/loans/${loan._id}/return`).expect(404);
  const { body: [component] } = await api.get('/api/components?search=ardu').expect(200);
  assert.equal(component.available, 3);
  await api.delete(`/api/components/${id}`).expect(204);
});
