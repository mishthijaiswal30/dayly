import mongoose from 'mongoose';

const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    muscle_group: {
      type: String,
      enum: ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility', 'full_body'],
      default: 'full_body',
    },
    workout_type: {
      type: String,
      enum: ['gym', 'running', 'yoga', 'walking', 'cycling', 'sports'],
      default: 'gym',
    },
    met_value: { type: Number, required: true, min: 1, max: 25, default: 5.0 },
    is_custom: { type: Boolean, default: false },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true }
);

exerciseSchema.index({ name: 'text', muscle_group: 1 });

export const Exercise = mongoose.model('Exercise', exerciseSchema);
