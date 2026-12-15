import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parent_goal_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: ['health', 'career', 'study', 'finance', 'personal'],
      default: 'personal',
    },
    goal_type: { type: String, enum: ['measurable', 'milestone'], default: 'measurable' },
    horizon: {
      type: String,
      enum: ['week', 'month', '3month', '6month', 'year'],
      required: true,
    },
    start_date: { type: Date, required: true, default: Date.now },
    end_date: { type: Date, required: true },
    start_value: { type: Number, default: 0 },
    target_value: { type: Number, default: 100 },
    current_value: { type: Number, default: 0 },
    unit: { type: String, default: '%' },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed', 'missed'],
      default: 'in_progress',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

goalSchema.index({ user_id: 1, horizon: 1, status: 1 });

const goalMilestoneSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    goal_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', required: true, index: true },
    title: { type: String, required: true, trim: true },
    due_date: { type: Date, default: null },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Goal = mongoose.model('Goal', goalSchema);
export const GoalMilestone = mongoose.model('GoalMilestone', goalMilestoneSchema);
