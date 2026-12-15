import { Router } from 'express';
import { z } from 'zod';
import {
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit,
  checkHabit,
} from '../controllers/habitController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const createHabitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required').max(140),
  target_per_day: z.number().int().min(1).max(50).default(1),
  unit: z.string().trim().max(40).default('check-in'),
  color: z.string().trim().max(30).default('#E87A96'),
});

const updateHabitSchema = createHabitSchema.partial();

const checkHabitSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  count: z.number().int().min(0).optional(),
  increment: z.number().int().min(1).optional(),
});

export const habitRouter = Router();
habitRouter.use(requireAuth);

habitRouter.get('/', getHabits);
habitRouter.post('/', validateBody(createHabitSchema), createHabit);
habitRouter.put('/:id', validateBody(updateHabitSchema), updateHabit);
habitRouter.delete('/:id', deleteHabit);
habitRouter.post('/:id/check', validateBody(checkHabitSchema), checkHabit);
