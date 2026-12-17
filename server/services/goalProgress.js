import {
  Goal,
  GoalMilestone,
  Task,
  Workout,
  WeightLog,
  User,
} from '../models/index.js';
import { calculateGoalProgress } from './calculations.js';

function toIsoDate(val) {
  if (!val) return '';
  if (typeof val === 'string') return val.slice(0, 10);
  return new Date(val).toISOString().slice(0, 10);
}

export async function syncGoalProgressForUser(userId) {
  const [goals, milestones, linkedTasks, workouts, latestWeight, user] = await Promise.all([
    Goal.find({ user_id: userId }).sort({ start_date: 1, created_at: 1 }),
    GoalMilestone.find({ user_id: userId }).sort({ order: 1, createdAt: 1 }),
    Task.find({ user_id: userId, goal_id: { $ne: null } }),
    Workout.find({ user_id: userId }),
    WeightLog.findOne({ user_id: userId }).sort({ date: -1, createdAt: -1 }),
    User.findById(userId).select('current_weight_kg'),
  ]);

  const milestonesByGoal = new Map();
  for (const m of milestones) {
    const k = m.goal_id.toString();
    if (!milestonesByGoal.has(k)) milestonesByGoal.set(k, []);
    milestonesByGoal.get(k).push(m);
  }

  const tasksByGoal = new Map();
  for (const t of linkedTasks) {
    const k = t.goal_id.toString();
    if (!tasksByGoal.has(k)) tasksByGoal.set(k, []);
    tasksByGoal.get(k).push(t);
  }

  const currentWeight = latestWeight?.weight_kg ?? user?.current_weight_kg ?? null;

  const enrichedMap = new Map();
  for (const g of goals) {
    const gid = g._id.toString();
    const gMilestones = milestonesByGoal.get(gid) || [];
    const gTasks = tasksByGoal.get(gid) || [];

    let currentVal = g.current_value;
    let startVal = g.start_value;
    let targetVal = g.target_value;
    let progressPct = 0;

    if (g.goal_type === 'milestone' && gMilestones.length > 0) {
      const doneCount = gMilestones.filter((m) => m.status === 'completed').length;
      currentVal = doneCount;
      startVal = 0;
      targetVal = gMilestones.length;
      progressPct = Number(((doneCount / gMilestones.length) * 100).toFixed(1));
    } else if (gTasks.length > 0 && (g.unit === 'tasks' || g.target_value === gTasks.length || g.unit === '%')) {
      const doneTasks = gTasks.filter((t) =>
        t.is_recurring ? (t.completed_dates || []).length > 0 : t.status === 'completed'
      ).length;
      if (g.unit === 'tasks') {
        currentVal = doneTasks;
        progressPct = calculateGoalProgress({
          startValue: startVal,
          targetValue: targetVal || gTasks.length,
          currentValue: doneTasks,
        });
      } else {
        progressPct = Number(((doneTasks / gTasks.length) * 100).toFixed(1));
        currentVal = progressPct;
      }
    } else if (g.category === 'health' && g.unit?.toLowerCase() === 'kg' && currentWeight !== null) {
      currentVal = currentWeight;
      progressPct = calculateGoalProgress({
        startValue: startVal,
        targetValue: targetVal,
        currentValue: currentVal,
      });
    } else if (g.unit?.toLowerCase() === 'workouts') {
      const startStr = toIsoDate(g.start_date);
      const endStr = toIsoDate(g.end_date);
      const count = workouts.filter((w) => w.date >= startStr && w.date <= endStr).length;
      currentVal = count;
      progressPct = calculateGoalProgress({
        startValue: startVal,
        targetValue: targetVal,
        currentValue: count,
      });
    } else {
      progressPct = calculateGoalProgress({
        startValue: startVal,
        targetValue: targetVal,
        currentValue: currentVal,
      });
    }

    let nextStatus = g.status;
    if (progressPct >= 100 && g.status !== 'completed') {
      nextStatus = 'completed';
    } else if (progressPct > 0 && progressPct < 100 && g.status === 'not_started') {
      nextStatus = 'in_progress';
    }

    if (currentVal !== g.current_value || nextStatus !== g.status) {
      g.current_value = currentVal;
      g.status = nextStatus;
      await g.save();
    }

    enrichedMap.set(gid, {
      id: gid,
      parent_goal_id: g.parent_goal_id ? g.parent_goal_id.toString() : null,
      title: g.title,
      category: g.category,
      goal_type: g.goal_type,
      horizon: g.horizon,
      start_date: toIsoDate(g.start_date),
      end_date: toIsoDate(g.end_date),
      start_value: g.start_value,
      target_value: g.target_value,
      current_value: currentVal,
      unit: g.unit,
      status: nextStatus,
      notes: g.notes,
      progress_pct: progressPct,
      milestones: gMilestones.map((m) => ({
        id: m._id.toString(),
        title: m.title,
        due_date: m.due_date ? toIsoDate(m.due_date) : null,
        status: m.status,
        order: m.order,
      })),
      linked_tasks_count: gTasks.length,
      linked_tasks_done: gTasks.filter((t) =>
        t.is_recurring ? (t.completed_dates || []).length > 0 : t.status === 'completed'
      ).length,
      children: [],
    });
  }

  // Build parent-child tree & roll up child progress if parent has children and no direct tasks/milestones
  const roots = [];
  for (const node of enrichedMap.values()) {
    if (node.parent_goal_id && enrichedMap.has(node.parent_goal_id)) {
      enrichedMap.get(node.parent_goal_id).children.push(node);
    } else {
      roots.push(node);
    }
  }

  function rollupProgress(node) {
    if (node.children.length > 0) {
      const childScores = node.children.map(rollupProgress);
      const hasDirectDriver =
        node.milestones.length > 0 ||
        node.linked_tasks_count > 0 ||
        (node.category === 'health' && node.unit?.toLowerCase() === 'kg') ||
        node.unit?.toLowerCase() === 'workouts' ||
        node.current_value !== node.start_value;

      if (!hasDirectDriver) {
        node.progress_pct = Number(
          (childScores.reduce((s, v) => s + v, 0) / childScores.length).toFixed(1)
        );
      }
    }
    return node.progress_pct;
  }

  roots.forEach(rollupProgress);

  return {
    goals: Array.from(enrichedMap.values()),
    tree: roots,
  };
}
