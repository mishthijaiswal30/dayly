import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { seedReferenceLibraries } from './services/seedLibrary.js';
import { startScheduler } from './services/scheduler.js';

const PORT = Number(process.env.PORT || 5000);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dayly';

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
    await seedReferenceLibraries();
    startScheduler();

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Dayly API server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start Dayly API server:', err);
    process.exit(1);
  }
}

start();
