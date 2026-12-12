import { Router } from 'express';
import { Component, Loan } from './models.js';

export const router = Router();
const fail = (status, message) => Object.assign(new Error(message), { status });

router.get('/components', async (req, res) => {
  // Escape the search text so it is matched literally, not as a regex.
  const search = String(req.query.search ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  res.json(await Component.find({ name: new RegExp(search, 'i') }).sort('name'));
});

router.post('/components', async (req, res) => {
  const { name, category, total } = req.body ?? {};
  res.status(201).json(await Component.create({ name, category, total, available: total }));
});

router.patch('/components/:id', async (req, res) => {
  const { total } = req.body ?? {};
  if (!Number.isSafeInteger(total) || total < 1) {
    throw fail(400, 'Total must be a positive whole number');
  }
  const component = await Component.findOneAndUpdate(
    {
      _id: req.params.id,
      $expr: { $lte: [{ $subtract: ['$total', '$available'] }, total] },
    },
    [{
      $set: {
        total,
        available: { $subtract: [total, { $subtract: ['$total', '$available'] }] },
      },
    }],
    { returnDocument: 'after', updatePipeline: true },
  );
  if (!component) {
    if (!(await Component.exists({ _id: req.params.id }))) throw fail(404, 'Component not found');
    throw fail(409, 'Total cannot be less than issued units');
  }
  res.json(component);
});

router.delete('/components/:id', async (req, res) => {
  const { id } = req.params;
  const component = await Component.findOneAndDelete({
    _id: id,
    $expr: { $eq: ['$available', '$total'] },
  });
  if (!component) {
    if (!(await Component.exists({ _id: id }))) throw fail(404, 'Component not found');
    throw fail(409, 'Return all issued units before deleting this component');
  }
  res.status(204).end();
});

router.get('/loans', async (req, res) => {
  res.json(await Loan.find({ returnedAt: null }).populate('component', 'name').sort('dueDate'));
});

router.post('/loans', async (req, res) => {
  const { component, student, rollNo, quantity, dueDate } = req.body ?? {};
  const loan = new Loan({ component, student, rollNo, quantity, dueDate });
  await loan.validate();
  if (loan.dueDate.toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10)) {
    throw fail(400, 'Due date cannot be in the past');
  }
  // One atomic check-and-decrement, so two requests cannot take the same unit.
  const stock = await Component.findOneAndUpdate(
    { _id: loan.component, available: { $gte: loan.quantity } },
    { $inc: { available: -loan.quantity } },
  );
  if (!stock) throw fail(409, 'Not enough units available');
  try {
    await loan.save();
  } catch (error) {
    await Component.updateOne({ _id: loan.component }, { $inc: { available: loan.quantity } });
    throw error;
  }
  res.status(201).json(loan);
});

router.patch('/loans/:id/return', async (req, res) => {
  // Matching on returnedAt: null stops the same loan being returned twice.
  const loan = await Loan.findOneAndUpdate(
    { _id: req.params.id, returnedAt: null },
    { returnedAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!loan) throw fail(404, 'Open loan not found');
  await Component.updateOne({ _id: loan.component }, { $inc: { available: loan.quantity } });
  res.json(loan);
});