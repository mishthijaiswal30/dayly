import { Habit, HabitLog } from '../models/index.js';
import { addDays, calculateStreaks, enumerateDateRange, getTodayDateString } from '../utils/dateUtils.js';

async function buildHabitSummaries(habits, userId, referenceDate) {
  const habitIds = habits.map((h) => h._id);
  const startHeatmap = addDays(referenceDate, -83); // 12 weeks (84 days)

  const logs = await HabitLog.find({
    user_id: userId,
    habit_id: { $in: habitIds },
  });

  const logsByHabit = new Map();
  for (const log of logs) {
    const key = log.habit_id.toString();
    if (!logsByHabit.has(key)) logsByHabit.set(key, []);
    logsByHabit.get(key).push(log);
  }

  const heatmapDates = enumerateDateRange(startHeatmap, referenceDate);

  return habits.map((habit) => {
    const hLogs = logsByHabit.get(habit._id.toString()) || [];
    const byDate = new Map(hLogs.map((l) => [l.date, l]));
    const doneDates = hLogs.filter((l) => l.done).map((l) => l.date);
    const { currentStreak, bestStreak } = calculateStreaks(doneDates, referenceDate);
    const todayLog = byDate.get(referenceDate);

    const heatmap = heatmapDates.map((d) => {
      const entry = byDate.get(d);
      return {
        date: d,
        count: entry ? entry.count : 0,
        done: entry ? entry.done : false,
      };
    });

    return {
      id: habit._id.toString(),
      name: habit.name,
      target_per_day: habit.target_per_day,
      unit: habit.unit,
      color: habit.color,
      today_count: todayLog ? todayLog.count : 0,
      today_done: todayLog ? todayLog.done : false,
      current_streak: currentStreak,
      best_streak: bestStreak,
      total_completions: doneDates.length,
      heatmap,
    };
  });
}

export async function getHabits(req, res, next) {
  try {
    const referenceDate = req.query.date || getTodayDateString(req.user.timezone);
    const habits = await Habit.find({ user_id: req.user.id }).sort({ created_at: 1 });
    const enriched = await buildHabitSummaries(habits, req.user.id, referenceDate);
    return res.json({ date: referenceDate, habits: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function createHabit(req, res, next) {
  try {
    const habit = await Habit.create({
      ...req.body,
      user_id: req.user.id,
    });
    const referenceDate = getTodayDateString(req.user.timezone);
    const [enriched] = await buildHabitSummaries([habit], req.user.id, referenceDate);
    return res.status(201).json({ habit: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function updateHabit(req, res, next) {
  try {
    const { id } = req.params;
    const habit = await Habit.findOneAndUpdate(
      { _id: id, user_id: req.user.id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }
    const referenceDate = getTodayDateString(req.user.timezone);
    const [enriched] = await buildHabitSummaries([habit], req.user.id, referenceDate);
    return res.json({ habit: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function deleteHabit(req, res, next) {
  try {
    const { id } = req.params;
    const habit = await Habit.findOneAndDelete({ _id: id, user_id: req.user.id });
    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }
    await HabitLog.deleteMany({ user_id: req.user.id, habit_id: habit._id });
    return res.json({ message: 'Habit deleted', id });
  } catch (err) {
    return next(err);
  }
}

export async function checkHabit(req, res, next) {
  try {
    const { id } = req.params;
    const referenceDate = req.body?.date || getTodayDateString(req.user.timezone);
    const habit = await Habit.findOne({ _id: id, user_id: req.user.id });
    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    let log = await HabitLog.findOne({
      user_id: req.user.id,
      habit_id: habit._id,
      date: referenceDate,
    });

    if (!log) {
      const initialCount = req.body?.count ?? 1;
      log = await HabitLog.create({
        user_id: req.user.id,
        habit_id: habit._id,
        date: referenceDate,
        count: initialCount,
        done: initialCount >= habit.target_per_day,
      });
    } else if (typeof req.body?.count === 'number') {
      log.count = Math.max(0, req.body.count);
      log.done = log.count >= habit.target_per_day;
      await log.save();
    } else if (habit.target_per_day === 1) {
      log.done = !log.done;
      log.count = log.done ? 1 : 0;
      await log.save();
    } else {
      const nextCount = log.count + (req.body?.increment ?? 1);
      log.count = nextCount > habit.target_per_day ? 0 : nextCount;
      log.done = log.count >= habit.target_per_day;
      await log.save();
    }

    const [enriched] = await buildHabitSummaries([habit], req.user.id, referenceDate);
    return res.json({ habit: enriched });
  } catch (err) {
    return next(err);
  }
}
