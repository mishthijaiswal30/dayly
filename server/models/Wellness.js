import mongoose from 'mongoose';

const weightLogSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    weight_kg: { type: Number, required: true, min: 20, max: 400 },
    body_fat_pct: { type: Number, min: 2, max: 70, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

weightLogSchema.index({ user_id: 1, date: -1 });

const bodyMeasurementSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    waist: { type: Number, min: 0, default: null },
    chest: { type: Number, min: 0, default: null },
    hips: { type: Number, min: 0, default: null },
    arms: { type: Number, min: 0, default: null },
    thighs: { type: Number, min: 0, default: null },
  },
  { timestamps: true }
);

const healthLogSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    sleep_hours: { type: Number, min: 0, max: 24, default: null },
    sleep_quality: { type: Number, min: 1, max: 5, default: null },
    mood: { type: Number, min: 1, max: 5, default: null },
    energy: { type: Number, min: 1, max: 5, default: null },
    steps: { type: Number, min: 0, default: 0 },
    bp_systolic: { type: Number, min: 50, max: 260, default: null },
    bp_diastolic: { type: Number, min: 30, max: 180, default: null },
    blood_sugar: { type: Number, min: 20, max: 600, default: null },
    resting_hr: { type: Number, min: 25, max: 220, default: null },
  },
  { timestamps: true }
);

healthLogSchema.index({ user_id: 1, date: -1 });

const reviewSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    period_type: { type: String, enum: ['weekly', 'monthly'], required: true },
    period_start: { type: String, required: true },
    went_well: { type: String, default: '' },
    to_improve: { type: String, default: '' },
    rating: { type: Number, min: 1, max: 5, default: 4 },
  },
  { timestamps: true }
);

const reminderSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['task', 'meal', 'workout', 'water', 'weight', 'supplement', 'review'],
      required: true,
    },
    title: { type: String, default: '' },
    time: { type: String, required: true },
    days_of_week: [{ type: Number, min: 0, max: 6 }],
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const progressPhotoSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    caption: { type: String, default: '', maxlength: 200 },
    mime_type: { type: String, required: true },
    filename: { type: String, required: true },
  },
  { timestamps: true }
);

const pushSubscriptionSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    endpoint: { type: String, required: true },
    keys: {
      p256dh: { type: String, default: '' },
      auth: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export const WeightLog = mongoose.model('WeightLog', weightLogSchema);
export const BodyMeasurement = mongoose.model('BodyMeasurement', bodyMeasurementSchema);
export const HealthLog = mongoose.model('HealthLog', healthLogSchema);
export const Review = mongoose.model('Review', reviewSchema);
export const Reminder = mongoose.model('Reminder', reminderSchema);
export const ProgressPhoto = mongoose.model('ProgressPhoto', progressPhotoSchema);
export const PushSubscription = mongoose.model('PushSubscription', pushSubscriptionSchema);
