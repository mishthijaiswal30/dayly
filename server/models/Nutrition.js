import mongoose from 'mongoose';

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    serving_size: { type: Number, required: true, min: 0.1, default: 100 },
    serving_unit: { type: String, default: 'g' },
    calories: { type: Number, required: true, min: 0 },
    protein_g: { type: Number, default: 0, min: 0 },
    carbs_g: { type: Number, default: 0, min: 0 },
    fat_g: { type: Number, default: 0, min: 0 },
    fiber_g: { type: Number, default: 0, min: 0 },
    is_indian_preset: { type: Boolean, default: false },
    is_favorite: { type: Boolean, default: false },
    is_custom: { type: Boolean, default: false },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true }
);

const mealLogSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    meal_type: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner', 'snacks'],
      required: true,
    },
    food_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', default: null },
    food_name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0.1, default: 1 },
    calories: { type: Number, required: true, min: 0 },
    protein_g: { type: Number, default: 0, min: 0 },
    carbs_g: { type: Number, default: 0, min: 0 },
    fat_g: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

mealLogSchema.index({ user_id: 1, date: 1 });

const dietPlanSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    week_start: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    name: { type: String, default: 'Weekly Plan' },
  },
  { timestamps: true }
);

const dietPlanItemSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan_id: { type: mongoose.Schema.Types.ObjectId, ref: 'DietPlan', required: true, index: true },
    day: { type: Number, min: 0, max: 6, required: true },
    meal_type: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner', 'snacks'],
      required: true,
    },
    food_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
    quantity: { type: Number, default: 1, min: 0.1 },
  },
  { timestamps: true }
);

const waterLogSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    amount_ml: { type: Number, required: true, min: 1, max: 5000 },
  },
  { timestamps: true }
);

waterLogSchema.index({ user_id: 1, date: 1 });

export const Food = mongoose.model('Food', foodSchema);
export const MealLog = mongoose.model('MealLog', mealLogSchema);
export const DietPlan = mongoose.model('DietPlan', dietPlanSchema);
export const DietPlanItem = mongoose.model('DietPlanItem', dietPlanItemSchema);
export const WaterLog = mongoose.model('WaterLog', waterLogSchema);
