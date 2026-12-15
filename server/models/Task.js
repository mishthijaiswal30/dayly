import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    goal_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', default: null },
    routine_template_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoutineTemplate',
      default: null,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: ['health', 'work', 'study', 'personal'],
      default: 'personal',
    },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, default: '' },
    is_recurring: { type: Boolean, default: false },
    recurrence_rule: {
      frequency: { type: String, enum: ['daily', 'weekly', 'custom'], default: 'daily' },
      days_of_week: [{ type: Number, min: 0, max: 6 }],
      end_date: { type: String, default: null },
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'skipped', 'rescheduled'],
      default: 'pending',
    },
    completed_dates: [{ type: String }],
    skipped_dates: [{ type: String }],
    completed_at: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

taskSchema.index({ user_id: 1, date: 1 });
taskSchema.index({ user_id: 1, is_recurring: 1 });

export const Task = mongoose.model('Task', taskSchema);
