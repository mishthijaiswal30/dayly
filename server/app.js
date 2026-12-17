import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

import { authRouter, meRouter } from './routes/authRoutes.js';
import { taskRouter } from './routes/taskRoutes.js';
import { routineRouter } from './routes/routineRoutes.js';
import { habitRouter } from './routes/habitRoutes.js';
import { exerciseRouter, workoutRouter, splitRouter } from './routes/workoutRoutes.js';
import {
  foodRouter,
  mealRouter,
  waterRouter,
  dietPlanRouter,
} from './routes/nutritionRoutes.js';
import {
  weightRouter,
  measurementRouter,
  photoRouter,
  healthLogRouter,
  reminderRouter,
} from './routes/wellnessRoutes.js';
import { goalRouter, reviewRouter } from './routes/goalRoutes.js';
import { reportRouter } from './routes/reportRoutes.js';
import { dashboardRouter } from './routes/dashboardRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_URL || true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 5000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);

  app.get('/api/v1/health', (req, res) => {
    const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({ status: 'ok', db: dbState, version: '1.0.0' });
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/me', meRouter);
  app.use('/api/v1/tasks', taskRouter);
  app.use('/api/v1/routines', routineRouter);
  app.use('/api/v1/habits', habitRouter);
  app.use('/api/v1/exercises', exerciseRouter);
  app.use('/api/v1/workouts', workoutRouter);
  app.use('/api/v1/workout-splits', splitRouter);
  app.use('/api/v1/foods', foodRouter);
  app.use('/api/v1/meals', mealRouter);
  app.use('/api/v1/water', waterRouter);
  app.use('/api/v1/diet-plans', dietPlanRouter);
  app.use('/api/v1/weight', weightRouter);
  app.use('/api/v1/measurements', measurementRouter);
  app.use('/api/v1/progress-photos', photoRouter);
  app.use('/api/v1/health-logs', healthLogRouter);
  app.use('/api/v1/reminders', reminderRouter);
  app.use('/api/v1/goals', goalRouter);
  app.use('/api/v1/reviews', reviewRouter);
  app.use('/api/v1/reports', reportRouter);
  app.use('/api/v1/dashboard', dashboardRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
