import { Router } from 'express';
import { z } from 'zod';
import {
  getTasks,
  createTask,
  updateTask,
  completeTask,
  deleteTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const querySchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  from: z.string().regex(dateRegex).optional(),
  to: z.string().regex(dateRegex).optional(),
});

const recurrenceSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'custom']).default('daily'),
  days_of_week: z.array(z.number().int().min(0).max(6)).optional(),
  end_date: z.string().regex(dateRegex).nullable().optional(),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  category: z.enum(['health', 'work', 'study', 'personal']).default('personal'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  date: z.string().regex(dateRegex).optional(),
  time: z.string().max(20).optional(),
  is_recurring: z.boolean().default(false),
  recurrence_rule: recurrenceSchema.optional(),
  notes: z.string().max(1000).optional(),
  goal_id: z.string().nullable().optional(),
});

const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.enum(['pending', 'completed', 'skipped', 'rescheduled']).optional(),
});

const completeTaskSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  completed: z.boolean().optional(),
});

export const taskRouter = Router();
taskRouter.use(requireAuth);

taskRouter.get('/', validateQuery(querySchema), getTasks);
taskRouter.post('/', validateBody(createTaskSchema), createTask);
taskRouter.put('/:id', validateBody(updateTaskSchema), updateTask);
taskRouter.patch('/:id/complete', validateBody(completeTaskSchema), completeTask);
taskRouter.delete('/:id', deleteTask);
