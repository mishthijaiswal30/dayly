import { Food, MealLog, DietPlan, DietPlanItem, WaterLog, User } from '../models/index.js';
import { computeUserTargets } from '../services/calculations.js';
import { addDays, getTodayDateString } from '../utils/dateUtils.js';

export async function getFoods(req, res, next) {
  try {
    const { search, indian_only, favorites_only } = req.query;
    const user = await User.findById(req.user.id).select('favorite_food_ids');
    const favSet = new Set((user?.favorite_food_ids || []).map((id) => id.toString()));

    const filter = {
      $or: [{ is_custom: false, user_id: null }, { user_id: req.user.id }],
    };

    if (indian_only === 'true') {
      filter.is_indian_preset = true;
    }
    if (search && search.trim()) {
      filter.name = {
        $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i',
      };
    }

    let foods = await Food.find(filter).sort({ is_custom: -1, is_indian_preset: -1, name: 1 });
    let mapped = foods.map((f) => ({
      id: f._id.toString(),
      name: f.name,
      serving_size: f.serving_size,
      serving_unit: f.serving_unit,
      calories: f.calories,
      protein_g: f.protein_g,
      carbs_g: f.carbs_g,
      fat_g: f.fat_g,
      fiber_g: f.fiber_g,
      is_indian_preset: f.is_indian_preset,
      is_custom: f.is_custom,
      is_favorite: favSet.has(f._id.toString()),
    }));

    if (favorites_only === 'true') {
      mapped = mapped.filter((f) => f.is_favorite);
    }

    return res.json({
      foods: mapped,
      note: 'Nutrition values are estimates; packed and home-cooked foods may vary.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function createFood(req, res, next) {
  try {
    const food = await Food.create({
      ...req.body,
      is_custom: true,
      user_id: req.user.id,
    });
    return res.status(201).json({
      food: {
        id: food._id.toString(),
        name: food.name,
        serving_size: food.serving_size,
        serving_unit: food.serving_unit,
        calories: food.calories,
        protein_g: food.protein_g,
        carbs_g: food.carbs_g,
        fat_g: food.fat_g,
        fiber_g: food.fiber_g,
        is_indian_preset: food.is_indian_preset,
        is_custom: food.is_custom,
        is_favorite: false,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleFavoriteFood(req, res, next) {
  try {
    const { id } = req.params;
    const food = await Food.findOne({
      _id: id,
      $or: [{ is_custom: false, user_id: null }, { user_id: req.user.id }],
    });
    if (!food) {
      return res.status(404).json({ error: 'Food item not found' });
    }

    const user = await User.findById(req.user.id);
    const exists = user.favorite_food_ids.some((fid) => fid.toString() === id);
    if (exists) {
      user.favorite_food_ids = user.favorite_food_ids.filter((fid) => fid.toString() !== id);
    } else {
      user.favorite_food_ids.push(food._id);
    }
    await user.save();

    return res.json({ food_id: id, is_favorite: !exists });
  } catch (err) {
    return next(err);
  }
}

export async function getMeals(req, res, next) {
  try {
    const dateStr = req.validatedQuery.date || getTodayDateString(req.user.timezone);
    const logs = await MealLog.find({ user_id: req.user.id, date: dateStr }).sort({ createdAt: 1 });

    const meals = logs.map((m) => ({
      id: m._id.toString(),
      date: m.date,
      meal_type: m.meal_type,
      food_id: m.food_id ? m.food_id.toString() : null,
      food_name: m.food_name,
      quantity: m.quantity,
      calories: m.calories,
      protein_g: m.protein_g,
      carbs_g: m.carbs_g,
      fat_g: m.fat_g,
    }));

    const grouped = {
      breakfast: meals.filter((m) => m.meal_type === 'breakfast'),
      lunch: meals.filter((m) => m.meal_type === 'lunch'),
      dinner: meals.filter((m) => m.meal_type === 'dinner'),
      snacks: meals.filter((m) => m.meal_type === 'snacks'),
    };

    return res.json({ date: dateStr, meals, grouped });
  } catch (err) {
    return next(err);
  }
}

export async function createMeal(req, res, next) {
  try {
    const dateStr = req.body.date || getTodayDateString(req.user.timezone);
    const { meal_type, food_id, quantity = 1 } = req.body;

    let snapshot = {
      food_name: req.body.food_name,
      calories: req.body.calories,
      protein_g: req.body.protein_g || 0,
      carbs_g: req.body.carbs_g || 0,
      fat_g: req.body.fat_g || 0,
    };

    if (food_id) {
      const food = await Food.findOne({
        _id: food_id,
        $or: [{ is_custom: false, user_id: null }, { user_id: req.user.id }],
      });
      if (!food) {
        return res.status(404).json({ error: 'Food item not found' });
      }
      snapshot = {
        food_name: food.name,
        calories: Math.round(food.calories * quantity),
        protein_g: Number((food.protein_g * quantity).toFixed(1)),
        carbs_g: Number((food.carbs_g * quantity).toFixed(1)),
        fat_g: Number((food.fat_g * quantity).toFixed(1)),
      };
    } else if (!snapshot.food_name || typeof snapshot.calories !== 'number') {
      return res.status(400).json({ error: 'Provide either food_id or food_name and calories' });
    }

    const meal = await MealLog.create({
      user_id: req.user.id,
      date: dateStr,
      meal_type,
      food_id: food_id || null,
      quantity,
      ...snapshot,
    });

    return res.status(201).json({
      meal: {
        id: meal._id.toString(),
        date: meal.date,
        meal_type: meal.meal_type,
        food_id: meal.food_id ? meal.food_id.toString() : null,
        food_name: meal.food_name,
        quantity: meal.quantity,
        calories: meal.calories,
        protein_g: meal.protein_g,
        carbs_g: meal.carbs_g,
        fat_g: meal.fat_g,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMeal(req, res, next) {
  try {
    const deleted = await MealLog.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!deleted) {
      return res.status(404).json({ error: 'Meal log not found' });
    }
    return res.json({ message: 'Meal deleted', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

export async function getMealSummary(req, res, next) {
  try {
    const dateStr = req.validatedQuery.date || getTodayDateString(req.user.timezone);
    const [user, logs] = await Promise.all([
      User.findById(req.user.id),
      MealLog.find({ user_id: req.user.id, date: dateStr }),
    ]);

    const targets = computeUserTargets(user);
    const consumed = logs.reduce(
      (acc, m) => ({
        calories: acc.calories + (m.calories || 0),
        protein_g: Number((acc.protein_g + (m.protein_g || 0)).toFixed(1)),
        carbs_g: Number((acc.carbs_g + (m.carbs_g || 0)).toFixed(1)),
        fat_g: Number((acc.fat_g + (m.fat_g || 0)).toFixed(1)),
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    );

    const calTarget = targets.macros.calories || 2000;
    const calPct = calTarget > 0 ? Math.min(100, Math.round((consumed.calories / calTarget) * 100)) : 0;

    return res.json({
      date: dateStr,
      consumed,
      targets: targets.macros,
      remaining: {
        calories: Math.max(0, calTarget - consumed.calories),
        protein_g: Math.max(0, Number((targets.macros.protein_g - consumed.protein_g).toFixed(1))),
        carbs_g: Math.max(0, Number((targets.macros.carbs_g - consumed.carbs_g).toFixed(1))),
        fat_g: Math.max(0, Number((targets.macros.fat_g - consumed.fat_g).toFixed(1))),
      },
      percentages: {
        calories: calPct,
        protein:
          targets.macros.protein_g > 0
            ? Math.min(100, Math.round((consumed.protein_g / targets.macros.protein_g) * 100))
            : 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function repeatYesterdayMeals(req, res, next) {
  try {
    const targetDate = req.body?.date || getTodayDateString(req.user.timezone);
    const yesterday = addDays(targetDate, -1);
    const filter = { user_id: req.user.id, date: yesterday };
    if (req.body?.meal_type) {
      filter.meal_type = req.body.meal_type;
    }

    const yesterdayLogs = await MealLog.find(filter);
    if (yesterdayLogs.length === 0) {
      return res.status(200).json({ added_count: 0, meals: [], message: 'No meals logged yesterday' });
    }

    const created = await MealLog.insertMany(
      yesterdayLogs.map((m) => ({
        user_id: req.user.id,
        date: targetDate,
        meal_type: m.meal_type,
        food_id: m.food_id,
        food_name: m.food_name,
        quantity: m.quantity,
        calories: m.calories,
        protein_g: m.protein_g,
        carbs_g: m.carbs_g,
        fat_g: m.fat_g,
      }))
    );

    return res.status(201).json({
      added_count: created.length,
      meals: created.map((m) => ({ ...m.toObject(), id: m._id.toString() })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getWater(req, res, next) {
  try {
    const dateStr = req.validatedQuery.date || getTodayDateString(req.user.timezone);
    const logs = await WaterLog.find({ user_id: req.user.id, date: dateStr }).sort({ createdAt: 1 });
    const total_ml = logs.reduce((sum, w) => sum + (w.amount_ml || 0), 0);

    return res.json({
      date: dateStr,
      total_ml,
      target_ml: 3000,
      entries: logs.map((w) => ({
        id: w._id.toString(),
        date: w.date,
        amount_ml: w.amount_ml,
        createdAt: w.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function addWater(req, res, next) {
  try {
    const dateStr = req.body.date || getTodayDateString(req.user.timezone);
    const log = await WaterLog.create({
      user_id: req.user.id,
      date: dateStr,
      amount_ml: req.body.amount_ml,
    });
    const allToday = await WaterLog.find({ user_id: req.user.id, date: dateStr });
    const total_ml = allToday.reduce((sum, w) => sum + (w.amount_ml || 0), 0);

    return res.status(201).json({
      entry: { id: log._id.toString(), date: log.date, amount_ml: log.amount_ml },
      total_ml,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteWater(req, res, next) {
  try {
    const deleted = await WaterLog.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!deleted) return res.status(404).json({ error: 'Water log not found' });
    return res.json({ message: 'Water log deleted', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

async function hydrateDietPlan(plan, userId) {
  const items = await DietPlanItem.find({ user_id: userId, plan_id: plan._id })
    .populate('food_id', 'name serving_size serving_unit calories protein_g carbs_g fat_g')
    .sort({ day: 1, createdAt: 1 });

  return {
    id: plan._id.toString(),
    week_start: plan.week_start,
    name: plan.name,
    items: items
      .filter((it) => it.food_id)
      .map((it) => ({
        id: it._id.toString(),
        day: it.day,
        meal_type: it.meal_type,
        food_id: it.food_id._id.toString(),
        food_name: it.food_id.name,
        serving_size: it.food_id.serving_size,
        serving_unit: it.food_id.serving_unit,
        quantity: it.quantity,
        calories: Math.round(it.food_id.calories * it.quantity),
        protein_g: Number((it.food_id.protein_g * it.quantity).toFixed(1)),
      })),
  };
}

export async function getDietPlans(req, res, next) {
  try {
    const filter = { user_id: req.user.id };
    if (req.query.week_start) filter.week_start = req.query.week_start;
    const plans = await DietPlan.find(filter).sort({ week_start: -1 });
    const hydrated = await Promise.all(plans.map((p) => hydrateDietPlan(p, req.user.id)));
    return res.json({ diet_plans: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function createOrUpdateDietPlan(req, res, next) {
  try {
    const { week_start, name = 'Weekly Diet Plan', items } = req.body;
    let plan = await DietPlan.findOne({ user_id: req.user.id, week_start });
    if (!plan) {
      plan = await DietPlan.create({ user_id: req.user.id, week_start, name });
    } else if (name) {
      plan.name = name;
      await plan.save();
    }

    if (Array.isArray(items)) {
      await DietPlanItem.deleteMany({ user_id: req.user.id, plan_id: plan._id });
      if (items.length > 0) {
        await DietPlanItem.insertMany(
          items.map((it) => ({
            user_id: req.user.id,
            plan_id: plan._id,
            day: it.day,
            meal_type: it.meal_type,
            food_id: it.food_id,
            quantity: it.quantity || 1,
          }))
        );
      }
    }

    const hydrated = await hydrateDietPlan(plan, req.user.id);
    return res.status(201).json({ diet_plan: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function addDietPlanItem(req, res, next) {
  try {
    const plan = await DietPlan.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!plan) return res.status(404).json({ error: 'Diet plan not found' });

    const food = await Food.findOne({
      _id: req.body.food_id,
      $or: [{ is_custom: false, user_id: null }, { user_id: req.user.id }],
    });
    if (!food) return res.status(404).json({ error: 'Food item not found' });

    await DietPlanItem.create({
      user_id: req.user.id,
      plan_id: plan._id,
      day: req.body.day,
      meal_type: req.body.meal_type,
      food_id: food._id,
      quantity: req.body.quantity || 1,
    });

    const hydrated = await hydrateDietPlan(plan, req.user.id);
    return res.status(201).json({ diet_plan: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDietPlanItem(req, res, next) {
  try {
    const deleted = await DietPlanItem.findOneAndDelete({
      _id: req.params.itemId,
      plan_id: req.params.id,
      user_id: req.user.id,
    });
    if (!deleted) return res.status(404).json({ error: 'Diet plan item not found' });
    return res.json({ message: 'Item removed', id: req.params.itemId });
  } catch (err) {
    return next(err);
  }
}

export async function copyDietPlan(req, res, next) {
  try {
    const plan = await DietPlan.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!plan) return res.status(404).json({ error: 'Diet plan not found' });

    const { mode, from_day, to_day, target_week_start } = req.body;

    if (mode === 'day') {
      const sourceItems = await DietPlanItem.find({
        user_id: req.user.id,
        plan_id: plan._id,
        day: from_day,
      });
      await DietPlanItem.deleteMany({
        user_id: req.user.id,
        plan_id: plan._id,
        day: to_day,
      });
      if (sourceItems.length > 0) {
        await DietPlanItem.insertMany(
          sourceItems.map((it) => ({
            user_id: req.user.id,
            plan_id: plan._id,
            day: to_day,
            meal_type: it.meal_type,
            food_id: it.food_id,
            quantity: it.quantity,
          }))
        );
      }
      const hydrated = await hydrateDietPlan(plan, req.user.id);
      return res.json({ diet_plan: hydrated });
    }

    // Copy entire week to target_week_start
    const sourceItems = await DietPlanItem.find({ user_id: req.user.id, plan_id: plan._id });
    let targetPlan = await DietPlan.findOne({ user_id: req.user.id, week_start: target_week_start });
    if (!targetPlan) {
      targetPlan = await DietPlan.create({
        user_id: req.user.id,
        week_start: target_week_start,
        name: plan.name,
      });
    } else {
      await DietPlanItem.deleteMany({ user_id: req.user.id, plan_id: targetPlan._id });
    }

    if (sourceItems.length > 0) {
      await DietPlanItem.insertMany(
        sourceItems.map((it) => ({
          user_id: req.user.id,
          plan_id: targetPlan._id,
          day: it.day,
          meal_type: it.meal_type,
          food_id: it.food_id,
          quantity: it.quantity,
        }))
      );
    }

    const hydrated = await hydrateDietPlan(targetPlan, req.user.id);
    return res.status(201).json({ diet_plan: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function markPlannedMealEaten(req, res, next) {
  try {
    const item = await DietPlanItem.findOne({
      _id: req.params.itemId,
      plan_id: req.params.id,
      user_id: req.user.id,
    }).populate('food_id');

    if (!item || !item.food_id) {
      return res.status(404).json({ error: 'Planned meal item not found' });
    }

    const dateStr = req.body?.date || getTodayDateString(req.user.timezone);
    const food = item.food_id;
    const meal = await MealLog.create({
      user_id: req.user.id,
      date: dateStr,
      meal_type: item.meal_type,
      food_id: food._id,
      food_name: food.name,
      quantity: item.quantity,
      calories: Math.round(food.calories * item.quantity),
      protein_g: Number((food.protein_g * item.quantity).toFixed(1)),
      carbs_g: Number((food.carbs_g * item.quantity).toFixed(1)),
      fat_g: Number((food.fat_g * item.quantity).toFixed(1)),
    });

    return res.status(201).json({
      meal: { ...meal.toObject(), id: meal._id.toString() },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getGroceryList(req, res, next) {
  try {
    const plan = await DietPlan.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!plan) return res.status(404).json({ error: 'Diet plan not found' });

    const items = await DietPlanItem.find({ user_id: req.user.id, plan_id: plan._id }).populate(
      'food_id',
      'name serving_size serving_unit'
    );

    const grouped = new Map();
    for (const it of items) {
      if (!it.food_id) continue;
      const fid = it.food_id._id.toString();
      if (!grouped.has(fid)) {
        grouped.set(fid, {
          food_id: fid,
          name: it.food_id.name,
          serving_size: it.food_id.serving_size,
          serving_unit: it.food_id.serving_unit,
          total_servings: 0,
          total_amount: 0,
        });
      }
      const entry = grouped.get(fid);
      entry.total_servings = Number((entry.total_servings + it.quantity).toFixed(2));
      entry.total_amount = Number(
        (entry.total_servings * it.food_id.serving_size).toFixed(1)
      );
    }

    return res.json({
      plan_id: plan._id.toString(),
      week_start: plan.week_start,
      grocery_list: Array.from(grouped.values()).sort((a, b) => a.name.localeCompare(b.name)),
    });
  } catch (err) {
    return next(err);
  }
}
