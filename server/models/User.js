import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password_hash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    dob: { type: Date, default: null },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      default: 'female',
    },
    height_cm: { type: Number, min: 50, max: 300, default: 165 },
    current_weight_kg: { type: Number, min: 20, max: 400, default: 65 },
    target_weight_kg: { type: Number, min: 20, max: 400, default: 60 },
    goal_direction: {
      type: String,
      enum: ['loss', 'maintenance', 'gain'],
      default: 'maintenance',
    },
    weekly_rate_kg: { type: Number, min: 0, max: 3, default: 0.4 },
    activity_level: {
      type: String,
      enum: ['sedentary', 'light', 'moderate', 'very_active'],
      default: 'moderate',
    },
    diet_type: {
      type: String,
      enum: ['omnivore', 'vegetarian', 'non_vegetarian', 'vegan', 'eggetarian', 'other'],
      default: 'omnivore',
    },
    allergies: [{ type: String, trim: true }],
    favorite_food_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Food' }],
    protein_target_override: { type: Number, min: 20, max: 400, default: null },
    units: {
      weight: { type: String, enum: ['kg', 'lb'], default: 'kg' },
      height: { type: String, enum: ['cm', 'ft'], default: 'cm' },
    },
    timezone: { type: String, default: 'UTC' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    reminder_times: {
      morning: { type: String, default: '08:00' },
      water: { type: String, default: '11:00' },
      workout: { type: String, default: '18:00' },
      night: { type: String, default: '21:30' },
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

export const User = mongoose.model('User', userSchema);
