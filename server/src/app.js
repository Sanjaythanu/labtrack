import express from 'express';
import cors from 'cors';
import { router } from './routes.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use('/api', router);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((error, req, res, next) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A component with this name already exists' });
  }
  const status = error.status ?? 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Server error' : error.message });
});
