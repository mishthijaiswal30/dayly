import { Router } from 'express';
import { z } from 'zod';
import {
  getWeightLogs,
  createWeightLog,
  deleteWeightLog,
  getMeasurements,
  createMeasurement,
  deleteMeasurement,
  getProgressPhotos,
  uploadProgressPhoto,
  getProgressPhotoImage,
  deleteProgressPhoto,
  getHealthLogs,
  upsertHealthLog,
  getReminders,
  createReminder,
  updateReminder,
  deleteReminder,
} from '../controllers/wellnessController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const rangeQuerySchema = z.object({
  from: z.string().regex(dateRegex).optional(),
  to: z.string().regex(dateRegex).optional(),
});

const weightSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  weight_kg: z.number().min(20).max(400),
  body_fat_pct: z.number().min(2).max(70).nullable().optional(),
  notes: z.string().max(400).optional(),
});

const measurementSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  waist: z.number().min(0).max(300).nullable().optional(),
  chest: z.number().min(0).max(300).nullable().optional(),
  hips: z.number().min(0).max(300).nullable().optional(),
  arms: z.number().min(0).max(200).nullable().optional(),
  thighs: z.number().min(0).max(200).nullable().optional(),
});

const photoSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  caption: z.string().max(200).optional(),
  data_url: z.string().min(20),
});

const healthLogSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  sleep_hours: z.number().min(0).max(24).nullable().optional(),
  sleep_quality: z.number().int().min(1).max(5).nullable().optional(),
  mood: z.number().int().min(1).max(5).nullable().optional(),
  energy: z.number().int().min(1).max(5).nullable().optional(),
  steps: z.number().int().min(0).max(200000).optional(),
  bp_systolic: z.number().min(50).max(260).nullable().optional(),
  bp_diastolic: z.number().min(30).max(180).nullable().optional(),
  blood_sugar: z.number().min(20).max(600).nullable().optional(),
  resting_hr: z.number().min(25).max(220).nullable().optional(),
});

const reminderSchema = z.object({
  type: z.enum(['task', 'meal', 'workout', 'water', 'weight', 'supplement', 'review']),
  title: z.string().trim().max(120).optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  days_of_week: z.array(z.number().int().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]),
  enabled: z.boolean().default(true),
});

export const weightRouter = Router();
weightRouter.use(requireAuth);
weightRouter.get('/', validateQuery(rangeQuerySchema), getWeightLogs);
weightRouter.post('/', validateBody(weightSchema), createWeightLog);
weightRouter.delete('/:id', deleteWeightLog);

export const measurementRouter = Router();
measurementRouter.use(requireAuth);
measurementRouter.get('/', getMeasurements);
measurementRouter.post('/', validateBody(measurementSchema), createMeasurement);
measurementRouter.delete('/:id', deleteMeasurement);

export const photoRouter = Router();
photoRouter.use(requireAuth);
photoRouter.get('/', getProgressPhotos);
photoRouter.post('/', validateBody(photoSchema), uploadProgressPhoto);
photoRouter.get('/:id/image', getProgressPhotoImage);
photoRouter.delete('/:id', deleteProgressPhoto);

export const healthLogRouter = Router();
healthLogRouter.use(requireAuth);
healthLogRouter.get('/', validateQuery(rangeQuerySchema), getHealthLogs);
healthLogRouter.post('/', validateBody(healthLogSchema), upsertHealthLog);

export const reminderRouter = Router();
reminderRouter.use(requireAuth);
reminderRouter.get('/', getReminders);
reminderRouter.post('/', validateBody(reminderSchema), createReminder);
reminderRouter.put('/:id', validateBody(reminderSchema.partial()), updateReminder);
reminderRouter.delete('/:id', deleteReminder);
