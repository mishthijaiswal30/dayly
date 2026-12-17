import { Exercise, Food } from '../models/index.js';

export const DEFAULT_EXERCISES = [
  { name: 'Barbell Bench Press', muscle_group: 'chest', workout_type: 'gym', met_value: 6.0 },
  { name: 'Incline Dumbbell Press', muscle_group: 'chest', workout_type: 'gym', met_value: 5.5 },
  { name: 'Push-Ups', muscle_group: 'chest', workout_type: 'gym', met_value: 5.0 },
  { name: 'Pull-Ups', muscle_group: 'back', workout_type: 'gym', met_value: 6.0 },
  { name: 'Lat Pulldown', muscle_group: 'back', workout_type: 'gym', met_value: 5.0 },
  { name: 'Barbell Bent-Over Row', muscle_group: 'back', workout_type: 'gym', met_value: 6.0 },
  { name: 'Barbell Back Squat', muscle_group: 'legs', workout_type: 'gym', met_value: 6.5 },
  { name: 'Romanian Deadlift', muscle_group: 'legs', workout_type: 'gym', met_value: 6.0 },
  { name: 'Walking Lunges', muscle_group: 'legs', workout_type: 'gym', met_value: 5.5 },
  { name: 'Overhead Shoulder Press', muscle_group: 'shoulders', workout_type: 'gym', met_value: 5.5 },
  { name: 'Lateral Raises', muscle_group: 'shoulders', workout_type: 'gym', met_value: 4.5 },
  { name: 'Dumbbell Bicep Curls', muscle_group: 'arms', workout_type: 'gym', met_value: 4.0 },
  { name: 'Tricep Rope Pushdown', muscle_group: 'arms', workout_type: 'gym', met_value: 4.0 },
  { name: 'Plank & Core Circuit', muscle_group: 'core', workout_type: 'gym', met_value: 4.5 },
  { name: 'Outdoor Jogging (8 km/h)', muscle_group: 'cardio', workout_type: 'running', met_value: 8.3 },
  { name: 'Tempo Run (10 km/h)', muscle_group: 'cardio', workout_type: 'running', met_value: 9.8 },
  { name: 'Brisk Walking', muscle_group: 'cardio', workout_type: 'walking', met_value: 4.3 },
  { name: 'Vinyasa Flow Yoga', muscle_group: 'flexibility', workout_type: 'yoga', met_value: 3.3 },
  { name: 'Restorative Stretching', muscle_group: 'flexibility', workout_type: 'yoga', met_value: 2.5 },
  { name: 'Stationary / Road Cycling', muscle_group: 'cardio', workout_type: 'cycling', met_value: 7.5 },
  { name: 'Badminton / Court Sports', muscle_group: 'full_body', workout_type: 'sports', met_value: 7.0 },
];

export const DEFAULT_INDIAN_FOODS = [
  { name: 'Whole Wheat Roti (1 piece)', serving_size: 40, serving_unit: 'g', calories: 105, protein_g: 3.5, carbs_g: 21, fat_g: 1.0, fiber_g: 3.0, is_indian_preset: true },
  { name: 'Toor Dal Tadka (1 bowl)', serving_size: 200, serving_unit: 'g', calories: 180, protein_g: 9.0, carbs_g: 24, fat_g: 5.0, fiber_g: 5.5, is_indian_preset: true },
  { name: 'Steamed Basmati Rice (1 bowl)', serving_size: 180, serving_unit: 'g', calories: 230, protein_g: 4.5, carbs_g: 50, fat_g: 0.5, fiber_g: 0.8, is_indian_preset: true },
  { name: 'Paneer Bhurji (150g)', serving_size: 150, serving_unit: 'g', calories: 340, protein_g: 21, carbs_g: 6, fat_g: 26, fiber_g: 1.2, is_indian_preset: true },
  { name: 'Moong Dal Chilla (2 pcs)', serving_size: 140, serving_unit: 'g', calories: 220, protein_g: 12, carbs_g: 28, fat_g: 6, fiber_g: 4.5, is_indian_preset: true },
  { name: 'Greek Yogurt / Curd (150g)', serving_size: 150, serving_unit: 'g', calories: 100, protein_g: 10, carbs_g: 6, fat_g: 4, fiber_g: 0, is_indian_preset: true },
  { name: 'Idli with Sambar (2 pcs)', serving_size: 220, serving_unit: 'g', calories: 210, protein_g: 7, carbs_g: 40, fat_g: 2.5, fiber_g: 3.5, is_indian_preset: true },
  { name: 'Masala Oats Bowl (1 serving)', serving_size: 250, serving_unit: 'g', calories: 240, protein_g: 8.5, carbs_g: 38, fat_g: 5.5, fiber_g: 5.0, is_indian_preset: true },
  { name: 'Grilled Chicken Breast (150g)', serving_size: 150, serving_unit: 'g', calories: 248, protein_g: 46, carbs_g: 0, fat_g: 5.4, fiber_g: 0, is_indian_preset: false },
  { name: 'Boiled Eggs (2 large)', serving_size: 100, serving_unit: 'g', calories: 155, protein_g: 13, carbs_g: 1.1, fat_g: 11, fiber_g: 0, is_indian_preset: false },
  { name: 'Whey Protein Shake (1 scoop)', serving_size: 32, serving_unit: 'g', calories: 120, protein_g: 24, carbs_g: 3, fat_g: 1.5, fiber_g: 0, is_indian_preset: false },
  { name: 'Banana & Almonds Snack', serving_size: 135, serving_unit: 'g', calories: 195, protein_g: 4.5, carbs_g: 29, fat_g: 7.5, fiber_g: 4.5, is_indian_preset: false },
];

export async function seedReferenceLibraries() {
  const existingExercises = await Exercise.countDocuments({ is_custom: false });
  if (existingExercises === 0) {
    await Exercise.insertMany(DEFAULT_EXERCISES.map((ex) => ({ ...ex, is_custom: false, user_id: null })));
  }

  const existingFoods = await Food.countDocuments({ is_custom: false });
  if (existingFoods === 0) {
    await Food.insertMany(DEFAULT_INDIAN_FOODS.map((f) => ({ ...f, is_custom: false, user_id: null })));
  }
}
