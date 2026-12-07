import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { PORT } from './config/utils.js';
import authRouter from './routes/auth.js';
import contactRouter from './routes/contact.js';
import postsRouter from './routes/posts.js';
import { connectToRedis } from './services/redis.js';
const app = express();
const port = PORT || 5000;

app.disable('x-powered-by'); // Hide the Express version header from attackers.
app.use(express.json({ limit: '100kb' })); // Limit JSON body size to block huge payloads.
app.use(express.urlencoded({ extended: true, limit: '100kb' })); // Limit form body size too.
app.use(cors());
app.use(cookieParser());
app.use(compression());

// Connect to database
connectDB();

// Connect to redis
connectToRedis();

// API route
app.use('/api/posts', postsRouter);
app.use('/api/auth', authRouter);
app.use('/api/contact', contactRouter);

// Check 1: Is the backend process running?
app.get('/health/live', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Check 2: Is MongoDB connected?
app.get('/health/ready', (req, res) => {
  if (mongoose.connection.readyState === 1) {
    return res.status(200).json({ status: 'ready' });
  }
  return res.status(503).json({ status: 'not ready' });   // MongoDB is not connected, so backend isn't ready.
});

app.get('/', (req, res) => {
  res.send('Synopsis API is up. Try /api/posts');
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

export default app;
