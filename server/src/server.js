import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';

const { PORT = 5000, MONGO_URI = 'mongodb://127.0.0.1:27017/labtrack' } = process.env;

try {
  await mongoose.connect(MONGO_URI);
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}
