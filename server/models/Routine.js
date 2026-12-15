import mongoose from 'mongoose';

const routineTemplateSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    time_of_day: {
      type: String,
      enum: ['morning', 'afternoon', 'night', 'anytime'],
      default: 'morning',
    },
    category: {
      type: String,
      enum: ['health', 'work', 'study', 'personal'],
      default: 'health',
    },
  },
  { timestamps: true }
);

const routineItemSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    template_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoutineTemplate',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const RoutineTemplate = mongoose.model('RoutineTemplate', routineTemplateSchema);
export const RoutineItem = mongoose.model('RoutineItem', routineItemSchema);
