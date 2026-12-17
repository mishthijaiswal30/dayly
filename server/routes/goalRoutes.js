import { Router } from 'express';
import { z } from 'zod';
import {
  getGoals,
  getGoalTree,
  createGoal,
  updateGoal,
  deleteGoal,
  addMilestone,
  toggleMilestone,
  deleteMilestone,
  getReviews,
  createReview,
} from '../controllers/goalController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const milestoneSchema = z.object({
  title: z.string().trim().min(1).max(200),
  due_date: z.string().nullable().optional(),
  status: z.enum(['pending', 'completed']).optional(),
  order: z.number().int().min(0).optional(),
});

const createGoalSchema = z.object({
  parent_goal_id: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(200),
  category: z.enum(['health', 'career', 'study', 'finance', 'personal']).default('personal'),
  goal_type: z.enum(['measurable', 'milestone']).default('measurable'),
  horizon: z.enum(['week', 'month', '3month', '6month', 'year']),
  start_date: z.string().optional(),
  end_date: z.string(),
  start_value: z.number().default(0),
  target_value: z.number().default(100),
  current_value: z.number().default(0),
  unit: z.string().trim().max(30).default('%'),
  status: z.enum(['not_started', 'in_progress', 'completed', 'missed']).default('in_progress'),
  notes: z.string().max(1000).optional(),
  milestones: z.array(milestoneSchema).optional(),
});

const updateGoalSchema = createGoalSchema.partial();

const reviewSchema = z.object({
  period_type: z.enum(['weekly', 'monthly']),
  period_start: z.string().min(4),
  went_well: z.string().max(2000).default(''),
  to_improve: z.string().max(2000).default(''),
  rating: z.number().int().min(1).max(5).default(4),
});

export const goalRouter = Router();
goalRouter.use(requireAuth);
goalRouter.get('/', getGoals);
goalRouter.get('/tree', getGoalTree);
goalRouter.post('/', validateBody(createGoalSchema), createGoal);
goalRouter.put('/:id', validateBody(updateGoalSchema), updateGoal);
goalRouter.delete('/:id', deleteGoal);
goalRouter.post('/:id/milestones', validateBody(milestoneSchema), addMilestone);
goalRouter.patch('/:id/milestones/:milestoneId', toggleMilestone);
goalRouter.delete('/:id/milestones/:milestoneId', deleteMilestone);

export const reviewRouter = Router();
reviewRouter.use(requireAuth);
reviewRouter.get('/', getReviews);
reviewRouter.post('/', validateBody(reviewSchema), createReview);
