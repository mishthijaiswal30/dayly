import { Router } from 'express';
import { z } from 'zod';
import {
  getFoods,
  createFood,
  toggleFavoriteFood,
  getMeals,
  createMeal,
  deleteMeal,
  getMealSummary,
  repeatYesterdayMeals,
  getWater,
  addWater,
  deleteWater,
  getDietPlans,
  createOrUpdateDietPlan,
  addDietPlanItem,
  deleteDietPlanItem,
  copyDietPlan,
  markPlannedMealEaten,
  getGroceryList,
} from '../controllers/nutritionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const dateQuerySchema = z.object({ date: z.string().regex(dateRegex).optional() });

const createFoodSchema = z.object({
  name: z.string().trim().min(1).max(160),
  serving_size: z.number().min(0.1).default(100),
  serving_unit: z.string().trim().max(30).default('g'),
  calories: z.number().min(0),
  protein_g: z.number().min(0).default(0),
  carbs_g: z.number().min(0).default(0),
  fat_g: z.number().min(0).default(0),
  fiber_g: z.number().min(0).default(0),
});

const createMealSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snacks']),
  food_id: z.string().nullable().optional(),
  food_name: z.string().trim().max(160).optional(),
  quantity: z.number().min(0.1).max(50).default(1),
  calories: z.number().min(0).optional(),
  protein_g: z.number().min(0).optional(),
  carbs_g: z.number().min(0).optional(),
  fat_g: z.number().min(0).optional(),
});

const repeatYesterdaySchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snacks']).optional(),
});

const waterSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  amount_ml: z.number().min(1).max(5000),
});

const dietPlanItemSchema = z.object({
  day: z.number().int().min(0).max(6),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snacks']),
  food_id: z.string().min(1),
  quantity: z.number().min(0.1).max(20).default(1),
});

const dietPlanSchema = z.object({
  week_start: z.string().regex(dateRegex),
  name: z.string().trim().max(120).optional(),
  items: z.array(dietPlanItemSchema).optional(),
});

const copyPlanSchema = z.object({
  mode: z.enum(['day', 'week']),
  from_day: z.number().int().min(0).max(6).optional(),
  to_day: z.number().int().min(0).max(6).optional(),
  target_week_start: z.string().regex(dateRegex).optional(),
});

export const foodRouter = Router();
foodRouter.use(requireAuth);
foodRouter.get('/', getFoods);
foodRouter.post('/', validateBody(createFoodSchema), createFood);
foodRouter.patch('/:id/favorite', toggleFavoriteFood);

export const mealRouter = Router();
mealRouter.use(requireAuth);
mealRouter.get('/summary', validateQuery(dateQuerySchema), getMealSummary);
mealRouter.get('/', validateQuery(dateQuerySchema), getMeals);
mealRouter.post('/', validateBody(createMealSchema), createMeal);
mealRouter.post('/repeat-yesterday', validateBody(repeatYesterdaySchema), repeatYesterdayMeals);
mealRouter.delete('/:id', deleteMeal);

export const waterRouter = Router();
waterRouter.use(requireAuth);
waterRouter.get('/', validateQuery(dateQuerySchema), getWater);
waterRouter.post('/', validateBody(waterSchema), addWater);
waterRouter.delete('/:id', deleteWater);

export const dietPlanRouter = Router();
dietPlanRouter.use(requireAuth);
dietPlanRouter.get('/', getDietPlans);
dietPlanRouter.post('/', validateBody(dietPlanSchema), createOrUpdateDietPlan);
dietPlanRouter.post('/:id/items', validateBody(dietPlanItemSchema), addDietPlanItem);
dietPlanRouter.delete('/:id/items/:itemId', deleteDietPlanItem);
dietPlanRouter.post('/:id/copy', validateBody(copyPlanSchema), copyDietPlan);
dietPlanRouter.post('/:id/items/:itemId/eat', markPlannedMealEaten);
dietPlanRouter.get('/:id/grocery-list', getGroceryList);
