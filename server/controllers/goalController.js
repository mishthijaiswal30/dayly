import { Goal, GoalMilestone, Review, Task } from '../models/index.js';
import { syncGoalProgressForUser } from '../services/goalProgress.js';

export async function getGoals(req, res, next) {
  try {
    const { goals } = await syncGoalProgressForUser(req.user.id);
    const { horizon, category } = req.query;
    let filtered = goals;
    if (horizon && horizon !== 'all') filtered = filtered.filter((g) => g.horizon === horizon);
    if (category && category !== 'all') filtered = filtered.filter((g) => g.category === category);
    return res.json({ goals: filtered });
  } catch (err) {
    return next(err);
  }
}

export async function getGoalTree(req, res, next) {
  try {
    const { tree, goals } = await syncGoalProgressForUser(req.user.id);
    return res.json({ tree, goals });
  } catch (err) {
    return next(err);
  }
}

export async function createGoal(req, res, next) {
  try {
    const { milestones = [], ...goalFields } = req.body;
    if (goalFields.parent_goal_id) {
      const parent = await Goal.findOne({ _id: goalFields.parent_goal_id, user_id: req.user.id });
      if (!parent) {
        return res.status(404).json({ error: 'Parent goal not found' });
      }
    }

    const goal = await Goal.create({
      ...goalFields,
      user_id: req.user.id,
      parent_goal_id: goalFields.parent_goal_id || null,
    });

    if (milestones.length > 0) {
      await GoalMilestone.insertMany(
        milestones.map((m, idx) => ({
          user_id: req.user.id,
          goal_id: goal._id,
          title: m.title,
          due_date: m.due_date || null,
          status: m.status || 'pending',
          order: m.order ?? idx + 1,
        }))
      );
    }

    const { goals } = await syncGoalProgressForUser(req.user.id);
    const created = goals.find((g) => g.id === goal._id.toString());
    return res.status(201).json({ goal: created });
  } catch (err) {
    return next(err);
  }
}

export async function updateGoal(req, res, next) {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates.user_id;

    if (updates.parent_goal_id === id) {
      return res.status(400).json({ error: 'Goal cannot be its own parent' });
    }
    if (updates.parent_goal_id) {
      const parent = await Goal.findOne({ _id: updates.parent_goal_id, user_id: req.user.id });
      if (!parent) return res.status(404).json({ error: 'Parent goal not found' });
    }

    const goal = await Goal.findOneAndUpdate(
      { _id: id, user_id: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const { goals } = await syncGoalProgressForUser(req.user.id);
    const updated = goals.find((g) => g.id === id);
    return res.json({ goal: updated });
  } catch (err) {
    return next(err);
  }
}

export async function deleteGoal(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await Goal.findOneAndDelete({ _id: id, user_id: req.user.id });
    if (!deleted) return res.status(404).json({ error: 'Goal not found' });

    await Promise.all([
      GoalMilestone.deleteMany({ goal_id: deleted._id, user_id: req.user.id }),
      Goal.updateMany(
        { parent_goal_id: deleted._id, user_id: req.user.id },
        { $set: { parent_goal_id: null } }
      ),
      Task.updateMany(
        { goal_id: deleted._id, user_id: req.user.id },
        { $set: { goal_id: null } }
      ),
    ]);

    return res.json({ message: 'Goal deleted', id });
  } catch (err) {
    return next(err);
  }
}

export async function addMilestone(req, res, next) {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const existingCount = await GoalMilestone.countDocuments({ goal_id: goal._id });
    const milestone = await GoalMilestone.create({
      user_id: req.user.id,
      goal_id: goal._id,
      title: req.body.title,
      due_date: req.body.due_date || null,
      order: req.body.order ?? existingCount + 1,
    });

    const { goals } = await syncGoalProgressForUser(req.user.id);
    const updatedGoal = goals.find((g) => g.id === goal._id.toString());
    return res.status(201).json({ milestone_id: milestone._id.toString(), goal: updatedGoal });
  } catch (err) {
    return next(err);
  }
}

export async function toggleMilestone(req, res, next) {
  try {
    const milestone = await GoalMilestone.findOne({
      _id: req.params.milestoneId,
      goal_id: req.params.id,
      user_id: req.user.id,
    });
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    milestone.status =
      req.body?.status || (milestone.status === 'completed' ? 'pending' : 'completed');
    await milestone.save();

    const { goals } = await syncGoalProgressForUser(req.user.id);
    const updatedGoal = goals.find((g) => g.id === req.params.id);
    return res.json({ goal: updatedGoal });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMilestone(req, res, next) {
  try {
    const deleted = await GoalMilestone.findOneAndDelete({
      _id: req.params.milestoneId,
      goal_id: req.params.id,
      user_id: req.user.id,
    });
    if (!deleted) return res.status(404).json({ error: 'Milestone not found' });

    const { goals } = await syncGoalProgressForUser(req.user.id);
    const updatedGoal = goals.find((g) => g.id === req.params.id);
    return res.json({ goal: updatedGoal });
  } catch (err) {
    return next(err);
  }
}

export async function getReviews(req, res, next) {
  try {
    const reviews = await Review.find({ user_id: req.user.id }).sort({
      period_start: -1,
      createdAt: -1,
    });
    return res.json({
      reviews: reviews.map((r) => ({
        id: r._id.toString(),
        period_type: r.period_type,
        period_start: r.period_start,
        went_well: r.went_well,
        to_improve: r.to_improve,
        rating: r.rating,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createReview(req, res, next) {
  try {
    const review = await Review.create({
      ...req.body,
      user_id: req.user.id,
    });
    return res.status(201).json({
      review: {
        id: review._id.toString(),
        period_type: review.period_type,
        period_start: review.period_start,
        went_well: review.went_well,
        to_improve: review.to_improve,
        rating: review.rating,
      },
    });
  } catch (err) {
    return next(err);
  }
}
