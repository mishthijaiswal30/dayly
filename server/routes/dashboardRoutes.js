import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { User, Task, Habit, HabitLog, Workout, RoutineTemplate } from '../models/index.js';
import { computeUserTargets } from '../services/calculations.js';
import {
  addDays,
  calculateStreaks,
  getTodayDateString,
  taskAppliesToDate,
} from '../utils/dateUtils.js';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

const WELLNESS_TIPS = [
  'Small consistent habits beat intense sporadic bursts—every logged check-in counts.',
  'Pair a morning glass of water with sunlight to set your daily rhythm.',
  'Aim for steady protein at each meal to support recovery and satiety.',
  'A 10-minute walk after meals boosts energy and daily movement gently.',
];

dashboardRouter.get('/today', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const today = req.query.date || getTodayDateString(user.timezone);
    const targets = computeUserTargets(user);

    const [allTasks, habits, todayHabitLogs, allDoneLogs, todayWorkouts, weekWorkouts, routineCount] =
      await Promise.all([
        Task.find({
          user_id: req.user.id,
          $or: [
            { is_recurring: false, date: today },
            { is_recurring: true, date: { $lte: today } },
          ],
        }),
        Habit.find({ user_id: req.user.id }),
        HabitLog.find({ user_id: req.user.id, date: today }),
        HabitLog.find({ user_id: req.user.id, done: true }),
        Workout.find({ user_id: req.user.id, date: today }),
        Workout.find({
          user_id: req.user.id,
          date: { $gte: addDays(today, -6), $lte: today },
        }),
        RoutineTemplate.countDocuments({ user_id: req.user.id }),
      ]);

    const todayTasks = allTasks.filter((t) => taskAppliesToDate(t, today));
    const tasksCompleted = todayTasks.filter((t) =>
      t.is_recurring ? t.completed_dates.includes(today) : t.status === 'completed'
    ).length;
    const tasksTotal = todayTasks.length;

    const doneByHabit = new Map();
    for (const l of allDoneLogs) {
      const k = l.habit_id.toString();
      if (!doneByHabit.has(k)) doneByHabit.set(k, []);
      doneByHabit.get(k).push(l.date);
    }

    const todayHabitsDone = todayHabitLogs.filter((l) => l.done).length;
    const bestActiveStreak = habits.reduce((max, h) => {
      const { currentStreak } = calculateStreaks(doneByHabit.get(h._id.toString()) || [], today);
      return Math.max(max, currentStreak);
    }, 0);

    const caloriesBurnedToday = todayWorkouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
    const workoutMinutesToday = todayWorkouts.reduce((sum, w) => sum + (w.duration_min || 0), 0);

    const tipIndex = today.split('-').reduce((acc, part) => acc + Number(part), 0) % WELLNESS_TIPS.length;

    return res.json({
      date: today,
      user: {
        id: user._id.toString(),
        name: user.name,
        current_weight_kg: user.current_weight_kg,
        target_weight_kg: user.target_weight_kg,
        units: user.units,
      },
      targets,
      tasks: {
        total: tasksTotal,
        completed: tasksCompleted,
        completion_pct: tasksTotal === 0 ? 0 : Math.round((tasksCompleted / tasksTotal) * 100),
      },
      habits: {
        total: habits.length,
        completed_today: todayHabitsDone,
        best_current_streak: bestActiveStreak,
      },
      workouts: {
        today_count: todayWorkouts.length,
        today_duration_min: workoutMinutesToday,
        today_calories_burned: caloriesBurnedToday,
        weekly_count: weekWorkouts.length,
        weekly_calories_burned: weekWorkouts.reduce((s, w) => s + (w.calories_burned || 0), 0),
      },
      routines_count: routineCount,
      tip: WELLNESS_TIPS[tipIndex],
    });
  } catch (err) {
    return next(err);
  }
});
