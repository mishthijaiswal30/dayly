import { Router } from 'express';
import { z } from 'zod';
import {
  getRoutines,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  applyRoutineToDate,
} from '../controllers/routineController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const routineItemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  order: z.number().int().min(0).optional(),
});

const createRoutineSchema = z.object({
  name: z.string().trim().min(1, 'Routine name is required').max(120),
  time_of_day: z.enum(['morning', 'afternoon', 'night', 'anytime']).default('morning'),
  category: z.enum(['health', 'work', 'study', 'personal']).default('health'),
  items: z.array(routineItemSchema).default([]),
});

const updateRoutineSchema = createRoutineSchema.partial();

const applySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const routineRouter = Router();
routineRouter.use(requireAuth);

routineRouter.get('/', getRoutines);
routineRouter.post('/', validateBody(createRoutineSchema), createRoutine);
routineRouter.put('/:id', validateBody(updateRoutineSchema), updateRoutine);
routineRouter.delete('/:id', deleteRoutine);
routineRouter.post('/:id/apply', validateBody(applySchema), applyRoutineToDate);
