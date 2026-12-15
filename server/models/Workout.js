import mongoose from 'mongoose';

const workoutSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    title: { type: String, trim: true, default: 'Workout Session' },
    type: {
      type: String,
      enum: ['gym', 'running', 'yoga', 'walking', 'cycling', 'sports'],
      required: true,
    },
    duration_min: { type: Number, required: true, min: 1, max: 600 },
    intensity: {
      type: String,
      enum: ['low', 'moderate', 'high'],
      default: 'moderate',
    },
    calories_burned: { type: Number, min: 0, default: 0 },
    split_id: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutSplit', default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

workoutSchema.index({ user_id: 1, date: -1 });

const workoutSetSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workout_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workout',
      required: true,
      index: true,
    },
    exercise_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      required: true,
      index: true,
    },
    set_no: { type: Number, min: 1, default: 1 },
    reps: { type: Number, min: 0, default: 0 },
    weight_kg: { type: Number, min: 0, default: 0 },
    distance_km: { type: Number, min: 0, default: 0 },
    duration_min: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

const workoutSplitSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    days: [
      {
        day_label: { type: String, required: true, trim: true },
        weekday: { type: Number, min: 0, max: 6, default: null },
        workout_type: {
          type: String,
          enum: ['gym', 'running', 'yoga', 'walking', 'cycling', 'sports'],
          default: 'gym',
        },
        exercises: [
          {
            exercise_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise' },
            exercise_name: { type: String, trim: true },
            target_sets: { type: Number, min: 1, default: 3 },
            target_reps: { type: Number, min: 1, default: 10 },
            target_weight_kg: { type: Number, min: 0, default: 0 },
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

export const Workout = mongoose.model('Workout', workoutSchema);
export const WorkoutSet = mongoose.model('WorkoutSet', workoutSetSchema);
export const WorkoutSplit = mongoose.model('WorkoutSplit', workoutSplitSchema);
