import { RoutineTemplate, RoutineItem, Task } from '../models/index.js';
import { getTodayDateString } from '../utils/dateUtils.js';

async function hydrateTemplates(templates, userId) {
  const templateIds = templates.map((t) => t._id);
  const items = await RoutineItem.find({
    user_id: userId,
    template_id: { $in: templateIds },
  }).sort({ order: 1, createdAt: 1 });

  const grouped = new Map();
  for (const item of items) {
    const key = item.template_id.toString();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push({
      id: item._id.toString(),
      title: item.title,
      order: item.order,
    });
  }

  return templates.map((tpl) => ({
    id: tpl._id.toString(),
    name: tpl.name,
    time_of_day: tpl.time_of_day,
    category: tpl.category,
    items: grouped.get(tpl._id.toString()) || [],
  }));
}

export async function getRoutines(req, res, next) {
  try {
    const templates = await RoutineTemplate.find({ user_id: req.user.id }).sort({ createdAt: 1 });
    const routines = await hydrateTemplates(templates, req.user.id);
    return res.json({ routines });
  } catch (err) {
    return next(err);
  }
}

export async function createRoutine(req, res, next) {
  try {
    const { name, time_of_day, category, items = [] } = req.body;
    const template = await RoutineTemplate.create({
      user_id: req.user.id,
      name,
      time_of_day,
      category,
    });

    if (items.length > 0) {
      await RoutineItem.insertMany(
        items.map((item, idx) => ({
          user_id: req.user.id,
          template_id: template._id,
          title: item.title,
          order: item.order ?? idx + 1,
        }))
      );
    }

    const [routine] = await hydrateTemplates([template], req.user.id);
    return res.status(201).json({ routine });
  } catch (err) {
    return next(err);
  }
}

export async function updateRoutine(req, res, next) {
  try {
    const { id } = req.params;
    const { name, time_of_day, category, items } = req.body;

    const template = await RoutineTemplate.findOneAndUpdate(
      { _id: id, user_id: req.user.id },
      {
        $set: {
          ...(name !== undefined ? { name } : {}),
          ...(time_of_day !== undefined ? { time_of_day } : {}),
          ...(category !== undefined ? { category } : {}),
        },
      },
      { new: true, runValidators: true }
    );

    if (!template) {
      return res.status(404).json({ error: 'Routine template not found' });
    }

    if (Array.isArray(items)) {
      await RoutineItem.deleteMany({ user_id: req.user.id, template_id: template._id });
      if (items.length > 0) {
        await RoutineItem.insertMany(
          items.map((item, idx) => ({
            user_id: req.user.id,
            template_id: template._id,
            title: item.title,
            order: item.order ?? idx + 1,
          }))
        );
      }
    }

    const [routine] = await hydrateTemplates([template], req.user.id);
    return res.json({ routine });
  } catch (err) {
    return next(err);
  }
}

export async function deleteRoutine(req, res, next) {
  try {
    const { id } = req.params;
    const template = await RoutineTemplate.findOneAndDelete({ _id: id, user_id: req.user.id });
    if (!template) {
      return res.status(404).json({ error: 'Routine template not found' });
    }
    await RoutineItem.deleteMany({ user_id: req.user.id, template_id: template._id });
    return res.json({ message: 'Routine template deleted', id });
  } catch (err) {
    return next(err);
  }
}

export async function applyRoutineToDate(req, res, next) {
  try {
    const { id } = req.params;
    const dateStr = req.body?.date || getTodayDateString(req.user.timezone);

    const template = await RoutineTemplate.findOne({ _id: id, user_id: req.user.id });
    if (!template) {
      return res.status(404).json({ error: 'Routine template not found' });
    }

    const items = await RoutineItem.find({
      user_id: req.user.id,
      template_id: template._id,
    }).sort({ order: 1 });

    const existing = await Task.find({
      user_id: req.user.id,
      routine_template_id: template._id,
      date: dateStr,
    });
    const existingTitles = new Set(existing.map((t) => t.title));

    const toCreate = items
      .filter((item) => !existingTitles.has(item.title))
      .map((item) => ({
        user_id: req.user.id,
        routine_template_id: template._id,
        title: item.title,
        category: template.category || 'health',
        priority: 'medium',
        date: dateStr,
        notes: `From routine: ${template.name}`,
      }));

    const created = toCreate.length > 0 ? await Task.insertMany(toCreate) : [];

    return res.status(201).json({
      date: dateStr,
      added_count: created.length,
      tasks: created.map((t) => ({ ...t.toObject(), id: t._id.toString() })),
    });
  } catch (err) {
    return next(err);
  }
}
