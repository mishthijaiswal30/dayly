import { Task } from '../models/index.js';
import { syncGoalProgressForUser } from '../services/goalProgress.js';
import {
  enumerateDateRange,
  getTodayDateString,
  taskAppliesToDate,
} from '../utils/dateUtils.js';

function resolveTaskInstance(taskDoc, dateStr) {
  const obj = taskDoc.toObject ? taskDoc.toObject() : { ...taskDoc };
  obj.id = obj._id.toString();

  if (!obj.is_recurring) {
    return obj;
  }

  const isCompleted = (obj.completed_dates || []).includes(dateStr);
  const isSkipped = (obj.skipped_dates || []).includes(dateStr);
  let effectiveStatus = 'pending';
  if (isCompleted) effectiveStatus = 'completed';
  else if (isSkipped) effectiveStatus = 'skipped';

  return {
    ...obj,
    instance_date: dateStr,
    status: effectiveStatus,
  };
}

export async function getTasks(req, res, next) {
  try {
    const { date, from, to } = req.validatedQuery;
    const defaultDate = getTodayDateString(req.user.timezone);

    const rangeFrom = from || date || defaultDate;
    const rangeTo = to || date || defaultDate;

    const allUserTasks = await Task.find({
      user_id: req.user.id,
      $or: [
        { is_recurring: false, date: { $gte: rangeFrom, $lte: rangeTo } },
        { is_recurring: true, date: { $lte: rangeTo } },
      ],
    }).sort({ time: 1, created_at: 1 });

    const dates = enumerateDateRange(rangeFrom, rangeTo);
    const items = [];

    for (const d of dates) {
      for (const task of allUserTasks) {
        if (taskAppliesToDate(task, d)) {
          items.push(resolveTaskInstance(task, d));
        }
      }
    }

    const total = items.length;
    const completed = items.filter((t) => t.status === 'completed').length;
    const skipped = items.filter((t) => t.status === 'skipped').length;
    const pending = total - completed - skipped;
    const activeDenom = Math.max(0, total - skipped);
    const completion_pct = activeDenom === 0 ? 0 : Math.round((completed / activeDenom) * 100);

    return res.json({
      date: date || null,
      from: rangeFrom,
      to: rangeTo,
      tasks: items,
      summary: { total, completed, pending, skipped, completion_pct },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const dateStr = req.body.date || getTodayDateString(req.user.timezone);
    const task = await Task.create({
      ...req.body,
      date: dateStr,
      user_id: req.user.id,
    });
    return res.status(201).json({ task: resolveTaskInstance(task, dateStr) });
  } catch (err) {
    return next(err);
  }
}

export async function updateTask(req, res, next) {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates.user_id;

    if (updates.status === 'completed') {
      updates.completed_at = new Date();
    } else if (updates.status === 'pending' || updates.status === 'rescheduled') {
      updates.completed_at = null;
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, user_id: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.json({ task: resolveTaskInstance(task, task.date) });
  } catch (err) {
    return next(err);
  }
}

export async function completeTask(req, res, next) {
  try {
    const { id } = req.params;
    const targetDate = req.body?.date || getTodayDateString(req.user.timezone);
    const task = await Task.findOne({ _id: id, user_id: req.user.id });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    if (task.is_recurring) {
      const currentlyDone = task.completed_dates.includes(targetDate);
      const nextDone =
        typeof req.body?.completed === 'boolean' ? req.body.completed : !currentlyDone;

      if (nextDone && !currentlyDone) {
        task.completed_dates.push(targetDate);
        task.skipped_dates = task.skipped_dates.filter((d) => d !== targetDate);
      } else if (!nextDone && currentlyDone) {
        task.completed_dates = task.completed_dates.filter((d) => d !== targetDate);
      }
      task.completed_at = nextDone ? new Date() : task.completed_at;
      await task.save();
      if (task.goal_id) await syncGoalProgressForUser(req.user.id);
      return res.json({ task: resolveTaskInstance(task, targetDate) });
    }

    const nextDone =
      typeof req.body?.completed === 'boolean'
        ? req.body.completed
        : task.status !== 'completed';

    task.status = nextDone ? 'completed' : 'pending';
    task.completed_at = nextDone ? new Date() : null;
    await task.save();
    if (task.goal_id) await syncGoalProgressForUser(req.user.id);

    return res.json({ task: resolveTaskInstance(task, task.date) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await Task.findOneAndDelete({ _id: id, user_id: req.user.id });
    if (!deleted) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.json({ message: 'Task deleted', id });
  } catch (err) {
    return next(err);
  }
}
