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
const issueFor = (component, quantity) => api.post('/api/loans')
  .send({ component, student: 'Stock Test', rollNo: 'st001', quantity, dueDate });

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

test('updates total stock atomically with loans and preserves issued units', async () => {
  const { body: component } = await api.post('/api/components')
    .send({ name: 'Stock Test Component', category: 'Test', total: 4 }).expect(201);
  const path = `/api/components/${component._id}`;

  const reduced = await api.patch(path).send({ total: 2 }).expect(200);
  assert.equal(reduced.body.total, 2);
  assert.equal(reduced.body.available, 2);
  await api.patch(path).send({ total: 0 }).expect(400);
  await api.patch(path).send({ total: 1.5 }).expect(400);
  await api.patch(path).send({ total: 'text' }).expect(400);
  await api.patch('/api/components/000000000000000000000000').send({ total: 2 }).expect(404);

  await issueFor(component._id, 1).expect(201);
  const [stockUpdate, concurrentLoan] = await Promise.all([
    api.patch(path).send({ total: 5 }),
    issueFor(component._id, 1),
  ]);
  assert.equal(stockUpdate.status, 200);
  assert.equal(concurrentLoan.status, 201);

  const { body: [updated] } = await api.get('/api/components?search=Stock Test Component').expect(200);
  assert.equal(updated.total, 5);
  assert.equal(updated.available, 3);

  await issueFor(component._id, 3).expect(201);
  const { body: atIssuedCount } = await api.patch(path).send({ total: 5 }).expect(200);
  assert.equal(atIssuedCount.total, 5);
  assert.equal(atIssuedCount.available, 0);
  await api.patch(path).send({ total: 3 }).expect(409);
  const { body: [stillUpdated] } = await api.get('/api/components?search=Stock Test Component').expect(200);
  assert.equal(stillUpdated.total, 5);
  assert.equal(stillUpdated.available, 0);

  const { body: loans } = await api.get('/api/loans').expect(200);
  const stockLoans = loans.filter((loan) => loan.component.name === 'Stock Test Component');
  for (const loan of stockLoans) {
    await api.patch(`/api/loans/${loan._id}/return`).expect(200);
  }
  const { body: [returned] } = await api.get('/api/components?search=Stock Test Component').expect(200);
  assert.equal(returned.available, returned.total);
  await api.delete(path).expect(204);
});

test('component deletion and loan issue cannot both succeed concurrently', async () => {
  await api.delete('/api/components/000000000000000000000000').expect(404);
  const { body: component } = await api.post('/api/components')
    .send({ name: 'Delete Race Component', category: 'Test', total: 1 }).expect(201);
  const path = `/api/components/${component._id}`;

  const [deletion, loan] = await Promise.all([
    api.delete(path),
    issueFor(component._id, 1),
  ]);
  const statuses = [deletion.status, loan.status];
  assert.equal(statuses.filter((status) => status >= 200 && status < 300).length, 1);
  assert.ok(
    (deletion.status === 204 && loan.status === 409)
      || (deletion.status === 409 && loan.status === 201),
  );

  if (loan.status === 201) {
    await api.patch(`/api/loans/${loan.body._id}/return`).expect(200);
    await api.delete(path).expect(204);
  }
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
