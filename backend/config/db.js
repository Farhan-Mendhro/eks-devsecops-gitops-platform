import mongoose from 'mongoose';
import { MONGODB_URI } from './utils.js';

let retryTimer = null;

function clearRetryTimer() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
}

export default async function connectDB() {
  // The application frontend can run in preview mode without a database.
  // Configure MONGODB_URI when database-backed API features are needed.
  if (!MONGODB_URI) {
    console.warn('MONGODB_URI is not set; starting API without database features.');
    return false;
  }

  try {
    await mongoose.connect(MONGODB_URI);
    clearRetryTimer();
    console.log('Database connected.');
    return true;
  } catch (err) {
    console.error('MongoDB connection failed:', err?.message || 'Unknown error');
    console.warn('API server will remain available; retrying MongoDB connection in 5 seconds.');
    if (!retryTimer) {
      retryTimer = setTimeout(() => {
        retryTimer = null;
        connectDB();
      }, 5000);
    }
    return false;
  }
}
