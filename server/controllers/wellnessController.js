import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  WeightLog,
  BodyMeasurement,
  HealthLog,
  Reminder,
  ProgressPhoto,
  User,
} from '../models/index.js';
import {
  calculateBMI,
  computeWeightMovingAverage,
  projectWeightGoalDate,
  WELLNESS_DISCLAIMER,
} from '../services/calculations.js';
import { syncGoalProgressForUser } from '../services/goalProgress.js';
import { getTodayDateString } from '../utils/dateUtils.js';

const PRIVATE_UPLOAD_ROOT = path.resolve(process.cwd(), 'private_uploads');

export async function getWeightLogs(req, res, next) {
  try {
    const { from, to } = req.validatedQuery;
    const filter = { user_id: req.user.id };
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }

    const [user, rawLogs] = await Promise.all([
      User.findById(req.user.id).select('height_cm current_weight_kg target_weight_kg'),
      WeightLog.find(filter).sort({ date: 1, createdAt: 1 }),
    ]);

    const plainLogs = rawLogs.map((l) => ({
      id: l._id.toString(),
      date: l.date,
      weight_kg: l.weight_kg,
      body_fat_pct: l.body_fat_pct,
      notes: l.notes,
    }));

    const series = computeWeightMovingAverage(plainLogs);
    const latestWeight =
      series.length > 0 ? series[series.length - 1].weight_kg : user?.current_weight_kg || 65;
    const bmiInfo = calculateBMI(latestWeight, user?.height_cm || 165);
    const projection = projectWeightGoalDate(series, user?.target_weight_kg);

    return res.json({
      logs: [...series].reverse(),
      chart_series: series,
      latest_weight_kg: latestWeight,
      target_weight_kg: user?.target_weight_kg || null,
      bmi: bmiInfo.bmi,
      bmi_category: bmiInfo.category,
      projection,
      disclaimer: WELLNESS_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createWeightLog(req, res, next) {
  try {
    const dateStr = req.body.date || getTodayDateString(req.user.timezone);
    const log = await WeightLog.create({
      user_id: req.user.id,
      date: dateStr,
      weight_kg: req.body.weight_kg,
      body_fat_pct: req.body.body_fat_pct ?? null,
      notes: req.body.notes || '',
    });

    // Keep user.current_weight_kg synced if this is the latest log
    const latest = await WeightLog.findOne({ user_id: req.user.id }).sort({ date: -1, createdAt: -1 });
    if (latest && latest._id.toString() === log._id.toString()) {
      await User.findByIdAndUpdate(req.user.id, { $set: { current_weight_kg: log.weight_kg } });
    }
    await syncGoalProgressForUser(req.user.id);

    return res.status(201).json({
      log: {
        id: log._id.toString(),
        date: log.date,
        weight_kg: log.weight_kg,
        body_fat_pct: log.body_fat_pct,
        notes: log.notes,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteWeightLog(req, res, next) {
  try {
    const deleted = await WeightLog.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!deleted) return res.status(404).json({ error: 'Weight log not found' });
    return res.json({ message: 'Weight log deleted', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

export async function getMeasurements(req, res, next) {
  try {
    const list = await BodyMeasurement.find({ user_id: req.user.id }).sort({ date: -1, createdAt: -1 });
    return res.json({
      measurements: list.map((m) => ({
        id: m._id.toString(),
        date: m.date,
        waist: m.waist,
        chest: m.chest,
        hips: m.hips,
        arms: m.arms,
        thighs: m.thighs,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createMeasurement(req, res, next) {
  try {
    const dateStr = req.body.date || getTodayDateString(req.user.timezone);
    const entry = await BodyMeasurement.create({
      user_id: req.user.id,
      date: dateStr,
      waist: req.body.waist ?? null,
      chest: req.body.chest ?? null,
      hips: req.body.hips ?? null,
      arms: req.body.arms ?? null,
      thighs: req.body.thighs ?? null,
    });
    return res.status(201).json({
      measurement: {
        id: entry._id.toString(),
        date: entry.date,
        waist: entry.waist,
        chest: entry.chest,
        hips: entry.hips,
        arms: entry.arms,
        thighs: entry.thighs,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMeasurement(req, res, next) {
  try {
    const deleted = await BodyMeasurement.findOneAndDelete({
      _id: req.params.id,
      user_id: req.user.id,
    });
    if (!deleted) return res.status(404).json({ error: 'Measurement not found' });
    return res.json({ message: 'Measurement deleted', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

export async function getProgressPhotos(req, res, next) {
  try {
    const photos = await ProgressPhoto.find({ user_id: req.user.id }).sort({ date: -1, createdAt: -1 });
    return res.json({
      photos: photos.map((p) => ({
        id: p._id.toString(),
        date: p.date,
        caption: p.caption,
        mime_type: p.mime_type,
        image_url: `/api/v1/progress-photos/${p._id.toString()}/image`,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function uploadProgressPhoto(req, res, next) {
  try {
    const { data_url, date, caption = '' } = req.body;
    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(data_url);
    if (!match) {
      return res.status(400).json({ error: 'Invalid image format. Use PNG, JPEG, or WebP.' });
    }

    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be 3 MB or smaller' });
    }

    const ext = mimeType.split('/')[1];
    const filename = `${crypto.randomUUID()}.${ext}`;
    const userDir = path.join(PRIVATE_UPLOAD_ROOT, req.user.id);
    await fs.mkdir(userDir, { recursive: true });
    await fs.writeFile(path.join(userDir, filename), buffer);

    const dateStr = date || getTodayDateString(req.user.timezone);
    const photo = await ProgressPhoto.create({
      user_id: req.user.id,
      date: dateStr,
      caption,
      mime_type: mimeType,
      filename,
    });

    return res.status(201).json({
      photo: {
        id: photo._id.toString(),
        date: photo.date,
        caption: photo.caption,
        mime_type: photo.mime_type,
        image_url: `/api/v1/progress-photos/${photo._id.toString()}/image`,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getProgressPhotoImage(req, res, next) {
  try {
    const photo = await ProgressPhoto.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!photo) {
      return res.status(404).json({ error: 'Progress photo not found' });
    }
    const safeFile = path.basename(photo.filename);
    const filePath = path.join(PRIVATE_UPLOAD_ROOT, req.user.id, safeFile);
    const data = await fs.readFile(filePath).catch(() => null);
    if (!data) {
      return res.status(404).json({ error: 'Photo file missing' });
    }
    res.setHeader('Content-Type', photo.mime_type);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.send(data);
  } catch (err) {
    return next(err);
  }
}

export async function deleteProgressPhoto(req, res, next) {
  try {
    const photo = await ProgressPhoto.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!photo) return res.status(404).json({ error: 'Progress photo not found' });
    const safeFile = path.basename(photo.filename);
    await fs.unlink(path.join(PRIVATE_UPLOAD_ROOT, req.user.id, safeFile)).catch(() => {});
    return res.json({ message: 'Photo deleted', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

export async function getHealthLogs(req, res, next) {
  try {
    const { from, to } = req.validatedQuery;
    const filter = { user_id: req.user.id };
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }

    const logs = await HealthLog.find(filter).sort({ date: -1, createdAt: -1 });
    return res.json({
      health_logs: logs.map((h) => ({
        id: h._id.toString(),
        date: h.date,
        sleep_hours: h.sleep_hours,
        sleep_quality: h.sleep_quality,
        mood: h.mood,
        energy: h.energy,
        steps: h.steps,
        bp_systolic: h.bp_systolic,
        bp_diastolic: h.bp_diastolic,
        blood_sugar: h.blood_sugar,
        resting_hr: h.resting_hr,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function upsertHealthLog(req, res, next) {
  try {
    const dateStr = req.body.date || getTodayDateString(req.user.timezone);
    const { date: _ignored, ...fields } = req.body;

    const log = await HealthLog.findOneAndUpdate(
      { user_id: req.user.id, date: dateStr },
      { $set: { ...fields, date: dateStr, user_id: req.user.id } },
      { upsert: true, new: true, runValidators: true }
    );

    return res.status(201).json({
      health_log: {
        id: log._id.toString(),
        date: log.date,
        sleep_hours: log.sleep_hours,
        sleep_quality: log.sleep_quality,
        mood: log.mood,
        energy: log.energy,
        steps: log.steps,
        bp_systolic: log.bp_systolic,
        bp_diastolic: log.bp_diastolic,
        blood_sugar: log.blood_sugar,
        resting_hr: log.resting_hr,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReminders(req, res, next) {
  try {
    const reminders = await Reminder.find({ user_id: req.user.id }).sort({ time: 1 });
    return res.json({
      reminders: reminders.map((r) => ({
        id: r._id.toString(),
        type: r.type,
        title: r.title,
        time: r.time,
        days_of_week: r.days_of_week,
        enabled: r.enabled,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createReminder(req, res, next) {
  try {
    const reminder = await Reminder.create({
      ...req.body,
      user_id: req.user.id,
    });
    return res.status(201).json({
      reminder: {
        id: reminder._id.toString(),
        type: reminder.type,
        title: reminder.title,
        time: reminder.time,
        days_of_week: reminder.days_of_week,
        enabled: reminder.enabled,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateReminder(req, res, next) {
  try {
    const reminder = await Reminder.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user.id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!reminder) return res.status(404).json({ error: 'Reminder not found' });
    return res.json({
      reminder: {
        id: reminder._id.toString(),
        type: reminder.type,
        title: reminder.title,
        time: reminder.time,
        days_of_week: reminder.days_of_week,
        enabled: reminder.enabled,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReminder(req, res, next) {
  try {
    const deleted = await Reminder.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!deleted) return res.status(404).json({ error: 'Reminder not found' });
    return res.json({ message: 'Reminder deleted', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}
