import { Router } from 'express';
import { z } from 'zod';
import {
  getExercises,
  createExercise,
  getWorkouts,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  getExercisePRs,
  getWorkoutSplits,
  createWorkoutSplit,
  deleteWorkoutSplit,
  createPplPresetSplit,
} from '../controllers/workoutController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createExerciseSchema = z.object({
  name: z.string().trim().min(1).max(140),
  muscle_group: z
    .enum(['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility', 'full_body'])
    .default('full_body'),
  workout_type: z
    .enum(['gym', 'running', 'yoga', 'walking', 'cycling', 'sports'])
    .default('gym'),
  met_value: z.number().min(1).max(25).default(5.0),
});

const workoutSetSchema = z.object({
  exercise_id: z.string().min(1),
  set_no: z.number().int().min(1).optional(),
  reps: z.number().min(0).optional(),
  weight_kg: z.number().min(0).optional(),
  distance_km: z.number().min(0).optional(),
  duration_min: z.number().min(0).optional(),
});

const createWorkoutSchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  title: z.string().trim().max(160).optional(),
  type: z.enum(['gym', 'running', 'yoga', 'walking', 'cycling', 'sports']),
  duration_min: z.number().min(1).max(600),
  intensity: z.enum(['low', 'moderate', 'high']).default('moderate'),
  split_id: z.string().nullable().optional(),
  notes: z.string().max(1000).optional(),
  sets: z.array(workoutSetSchema).default([]),
});

const updateWorkoutSchema = createWorkoutSchema.partial();

const workoutQuerySchema = z.object({
  date: z.string().regex(dateRegex).optional(),
  from: z.string().regex(dateRegex).optional(),
  to: z.string().regex(dateRegex).optional(),
});

const splitSchema = z.object({
  name: z.string().trim().min(1).max(120),
  days: z
    .array(
      z.object({
        day_label: z.string().trim().min(1),
        weekday: z.number().int().min(0).max(6).nullable().optional(),
        workout_type: z
          .enum(['gym', 'running', 'yoga', 'walking', 'cycling', 'sports'])
          .default('gym'),
        exercises: z
          .array(
            z.object({
              exercise_id: z.string().optional(),
              exercise_name: z.string().optional(),
              target_sets: z.number().int().min(1).default(3),
              target_reps: z.number().int().min(1).default(10),
              target_weight_kg: z.number().min(0).default(0),
            })
          )
          .default([]),
      })
    )
    .default([]),
});

export const exerciseRouter = Router();
exerciseRouter.use(requireAuth);
exerciseRouter.get('/', getExercises);
exerciseRouter.post('/', validateBody(createExerciseSchema), createExercise);

export const workoutRouter = Router();
workoutRouter.use(requireAuth);
workoutRouter.get('/prs', getExercisePRs);
workoutRouter.get('/', validateQuery(workoutQuerySchema), getWorkouts);
workoutRouter.post('/', validateBody(createWorkoutSchema), createWorkout);
workoutRouter.put('/:id', validateBody(updateWorkoutSchema), updateWorkout);
workoutRouter.delete('/:id', deleteWorkout);

export const splitRouter = Router();
splitRouter.use(requireAuth);
splitRouter.get('/', getWorkoutSplits);
splitRouter.post('/', validateBody(splitSchema), createWorkoutSplit);
splitRouter.post('/seed-ppl', createPplPresetSplit);
splitRouter.delete('/:id', deleteWorkoutSplit);
