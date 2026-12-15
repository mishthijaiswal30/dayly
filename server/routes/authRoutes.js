import { Router } from 'express';
import { z } from 'zod';
import {
  register,
  login,
  logout,
  getMe,
  updateMe,
  getMyTargets,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const profileFieldsSchema = {
  name: z.string().trim().min(1).max(100).optional(),
  dob: z.string().nullable().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  height_cm: z.number().min(50).max(300).optional(),
  current_weight_kg: z.number().min(20).max(400).optional(),
  target_weight_kg: z.number().min(20).max(400).optional(),
  goal_direction: z.enum(['loss', 'maintenance', 'gain']).optional(),
  weekly_rate_kg: z.number().min(0).max(3).optional(),
  activity_level: z.enum(['sedentary', 'light', 'moderate', 'very_active']).optional(),
  diet_type: z
    .enum(['omnivore', 'vegetarian', 'non_vegetarian', 'vegan', 'eggetarian', 'other'])
    .optional(),
  allergies: z.array(z.string().trim().max(60)).optional(),
  protein_target_override: z.number().min(20).max(400).nullable().optional(),
  units: z
    .object({
      weight: z.enum(['kg', 'lb']).optional(),
      height: z.enum(['cm', 'ft']).optional(),
    })
    .optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  reminder_times: z
    .object({
      morning: z.string().optional(),
      water: z.string().optional(),
      workout: z.string().optional(),
      night: z.string().optional(),
    })
    .optional(),
};

const registerSchema = z.object({
  ...profileFieldsSchema,
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const updateMeSchema = z.object(profileFieldsSchema);

export const authRouter = Router();
authRouter.post('/register', validateBody(registerSchema), register);
authRouter.post('/login', validateBody(loginSchema), login);
authRouter.post('/logout', requireAuth, logout);

export const meRouter = Router();
meRouter.use(requireAuth);
meRouter.get('/', getMe);
meRouter.put('/', validateBody(updateMeSchema), updateMe);
meRouter.get('/targets', getMyTargets);
