import PDFDocument from 'pdfkit';
import {
  User,
  Task,
  MealLog,
  WaterLog,
  Workout,
  WeightLog,
  HealthLog,
  Habit,
  HabitLog,
  RoutineTemplate,
  BodyMeasurement,
  Review,
} from '../models/index.js';
import { computeWeightMovingAverage, WELLNESS_DISCLAIMER } from '../services/calculations.js';
import { syncGoalProgressForUser } from '../services/goalProgress.js';
import {
  addDays,
  enumerateDateRange,
  getTodayDateString,
  taskAppliesToDate,
} from '../utils/dateUtils.js';

async function buildPeriodReport(userId, timezone, endDate, daysCount) {
  const startDate = addDays(endDate, -(daysCount - 1));
  const dates = enumerateDateRange(startDate, endDate);

  const [meals, water, workouts, weights, healthLogs, tasks, goalData] = await Promise.all([
    MealLog.find({ user_id: userId, date: { $gte: startDate, $lte: endDate } }),
    WaterLog.find({ user_id: userId, date: { $gte: startDate, $lte: endDate } }),
    Workout.find({ user_id: userId, date: { $gte: startDate, $lte: endDate } }),
    WeightLog.find({ user_id: userId }).sort({ date: 1, createdAt: 1 }),
    HealthLog.find({ user_id: userId, date: { $gte: startDate, $lte: endDate } }),
    Task.find({
      user_id: userId,
      $or: [
        { is_recurring: false, date: { $gte: startDate, $lte: endDate } },
        { is_recurring: true, date: { $lte: endDate } },
      ],
    }),
    syncGoalProgressForUser(userId),
  ]);

  const weightWithAvg = computeWeightMovingAverage(
    weights.map((w) => ({ date: w.date, weight_kg: w.weight_kg }))
  );
  const weightByDate = new Map(weightWithAvg.map((w) => [w.date, w]));

  const dailySeries = dates.map((d) => {
    const dayMeals = meals.filter((m) => m.date === d);
    const dayWater = water.filter((w) => w.date === d);
    const dayWorkouts = workouts.filter((w) => w.date === d);
    const dayHealth = healthLogs.find((h) => h.date === d);

    const dayTasks = tasks.filter((t) => taskAppliesToDate(t, d));
    const tasksCompleted = dayTasks.filter((t) =>
      t.is_recurring ? (t.completed_dates || []).includes(d) : t.status === 'completed'
    ).length;

    const wEntry = weightByDate.get(d);

    return {
      date: d,
      calories_in: dayMeals.reduce((s, m) => s + (m.calories || 0), 0),
      protein_g: Number(dayMeals.reduce((s, m) => s + (m.protein_g || 0), 0).toFixed(1)),
      water_ml: dayWater.reduce((s, w) => s + (w.amount_ml || 0), 0),
      calories_out: dayWorkouts.reduce((s, w) => s + (w.calories_burned || 0), 0),
      workouts_count: dayWorkouts.length,
      sleep_hours: dayHealth?.sleep_hours ?? null,
      steps: dayHealth?.steps || 0,
      tasks_completed: tasksCompleted,
      tasks_total: dayTasks.length,
      weight_kg: wEntry ? wEntry.weight_kg : null,
      moving_avg_7d: wEntry ? wEntry.moving_avg_7d : null,
    };
  });

  const loggedMealDays = dailySeries.filter((d) => d.calories_in > 0);
  const loggedSleepDays = dailySeries.filter((d) => d.sleep_hours !== null);
  const totalTasks = dailySeries.reduce((s, d) => s + d.tasks_total, 0);
  const totalTasksDone = dailySeries.reduce((s, d) => s + d.tasks_completed, 0);

  const periodWeights = weightWithAvg.filter((w) => w.date >= startDate && w.date <= endDate);
  const weightChangeKg =
    periodWeights.length >= 2
      ? Number((periodWeights[periodWeights.length - 1].weight_kg - periodWeights[0].weight_kg).toFixed(2))
      : 0;

  const goals = goalData.goals || [];

  return {
    period_start: startDate,
    period_end: endDate,
    days_count: daysCount,
    summary: {
      avg_calories_in: loggedMealDays.length
        ? Math.round(
            loggedMealDays.reduce((s, d) => s + d.calories_in, 0) / loggedMealDays.length
          )
        : 0,
      avg_protein_g: loggedMealDays.length
        ? Number(
            (
              loggedMealDays.reduce((s, d) => s + d.protein_g, 0) / loggedMealDays.length
            ).toFixed(1)
          )
        : 0,
      total_calories_out: dailySeries.reduce((s, d) => s + d.calories_out, 0),
      workout_count: workouts.length,
      avg_sleep_hours: loggedSleepDays.length
        ? Number(
            (
              loggedSleepDays.reduce((s, d) => s + d.sleep_hours, 0) / loggedSleepDays.length
            ).toFixed(1)
          )
        : 0,
      task_completion_rate: totalTasks > 0 ? Math.round((totalTasksDone / totalTasks) * 100) : 0,
      avg_steps: Math.round(dailySeries.reduce((s, d) => s + d.steps, 0) / daysCount),
      weight_change_kg: weightChangeKg,
    },
    goals_summary: {
      total: goals.length,
      completed: goals.filter((g) => g.status === 'completed').length,
      in_progress: goals.filter((g) => g.status === 'in_progress').length,
      goals: goals.map((g) => ({
        id: g.id,
        title: g.title,
        horizon: g.horizon,
        status: g.status,
        progress_pct: g.progress_pct,
      })),
    },
    daily_series: dailySeries,
  };
}

export async function getWeeklyReport(req, res, next) {
  try {
    const endDate = req.query.date || getTodayDateString(req.user.timezone);
    const report = await buildPeriodReport(req.user.id, req.user.timezone, endDate, 7);
    return res.json({ report });
  } catch (err) {
    return next(err);
  }
}

export async function getMonthlyReport(req, res, next) {
  try {
    const endDate = req.query.date || getTodayDateString(req.user.timezone);
    const report = await buildPeriodReport(req.user.id, req.user.timezone, endDate, 30);
    return res.json({ report });
  } catch (err) {
    return next(err);
  }
}

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportReport(req, res, next) {
  try {
    const format = (req.query.format || 'csv').toLowerCase();
    const period = (req.query.period || 'weekly').toLowerCase();
    const daysCount = period === 'monthly' ? 30 : 7;
    const endDate = req.query.date || getTodayDateString(req.user.timezone);

    if (format === 'json') {
      const [
        user,
        goals,
        tasks,
        routines,
        habits,
        habitLogs,
        workouts,
        meals,
        water,
        weights,
        measurements,
        healthLogs,
        reviews,
      ] = await Promise.all([
        User.findById(req.user.id).select('-password_hash'),
        syncGoalProgressForUser(req.user.id),
        Task.find({ user_id: req.user.id }),
        RoutineTemplate.find({ user_id: req.user.id }),
        Habit.find({ user_id: req.user.id }),
        HabitLog.find({ user_id: req.user.id }),
        Workout.find({ user_id: req.user.id }),
        MealLog.find({ user_id: req.user.id }),
        WaterLog.find({ user_id: req.user.id }),
        WeightLog.find({ user_id: req.user.id }),
        BodyMeasurement.find({ user_id: req.user.id }),
        HealthLog.find({ user_id: req.user.id }),
        Review.find({ user_id: req.user.id }),
      ]);

      res.setHeader('Content-Type', 'application/json');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="dayly-export-${endDate}.json"`
      );
      return res.json({
        exported_at: new Date().toISOString(),
        user,
        goals: goals.goals,
        tasks,
        routines,
        habits,
        habit_logs: habitLogs,
        workouts,
        meals,
        water,
        weight_logs: weights,
        body_measurements: measurements,
        health_logs: healthLogs,
        reviews,
      });
    }

    const report = await buildPeriodReport(req.user.id, req.user.timezone, endDate, daysCount);

    if (format === 'csv') {
      const headers = [
        'date',
        'calories_in',
        'calories_out',
        'protein_g',
        'water_ml',
        'workouts_count',
        'sleep_hours',
        'steps',
        'tasks_completed',
        'tasks_total',
        'weight_kg',
        'moving_avg_7d',
      ];
      const rows = report.daily_series.map((row) =>
        headers.map((h) => escapeCsvCell(row[h])).join(',')
      );
      const csv = [headers.join(','), ...rows].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="dayly-${period}-report-${endDate}.csv"`
      );
      return res.send(csv);
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 44, size: 'A4' });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="dayly-${period}-report-${endDate}.pdf"`
        );
        res.send(pdfBuffer);
      });

      doc.fontSize(20).fillColor('#3B242B').text(`Dayly ${period.toUpperCase()} Wellness Report`);
      doc
        .fontSize(10)
        .fillColor('#7A5B64')
        .text(`${report.period_start} to ${report.period_end} · Prepared for ${req.user.name}`);
      doc.moveDown();

      doc.fontSize(13).fillColor('#D45B7A').text('Period Summary');
      doc.fontSize(10).fillColor('#3B242B');
      doc.text(`• Average Calories In: ${report.summary.avg_calories_in} kcal/day`);
      doc.text(`• Total Calories Burned: ${report.summary.total_calories_out} kcal (${report.summary.workout_count} workouts)`);
      doc.text(`• Average Protein: ${report.summary.avg_protein_g} g/day`);
      doc.text(`• Average Sleep: ${report.summary.avg_sleep_hours} hrs/night`);
      doc.text(`• Task Completion Rate: ${report.summary.task_completion_rate}%`);
      doc.text(`• Weight Change: ${report.summary.weight_change_kg} kg`);
      doc.text(
        `• Goals: ${report.goals_summary.completed}/${report.goals_summary.total} completed`
      );
      doc.moveDown();

      doc.fontSize(13).fillColor('#D45B7A').text('Daily Log Breakdown');
      doc.fontSize(9).fillColor('#3B242B');
      for (const row of report.daily_series) {
        doc.text(
          `${row.date} | In: ${row.calories_in} kcal | Out: ${row.calories_out} kcal | Protein: ${row.protein_g}g | Water: ${row.water_ml}ml | Tasks: ${row.tasks_completed}/${row.tasks_total} | Weight: ${row.weight_kg ?? '-'} kg`
        );
      }

      doc.moveDown();
      doc.fontSize(8).fillColor('#7A5B64').text(WELLNESS_DISCLAIMER);
      doc.end();
      return undefined;
    }

    return res.status(400).json({ error: 'Unsupported export format. Use csv, pdf, or json.' });
  } catch (err) {
    return next(err);
  }
}
