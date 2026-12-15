import mongoose from 'mongoose';

const habitSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    target_per_day: { type: Number, min: 1, max: 50, default: 1 },
    unit: { type: String, default: 'check-in' },
    color: { type: String, default: '#E87A96' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const habitLogSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    habit_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    count: { type: Number, min: 0, default: 1 },
    done: { type: Boolean, default: false },
  },
  { timestamps: true }
);

habitLogSchema.index({ user_id: 1, habit_id: 1, date: 1 }, { unique: true });

export const Habit = mongoose.model('Habit', habitSchema);
export const HabitLog = mongoose.model('HabitLog', habitLogSchema);
