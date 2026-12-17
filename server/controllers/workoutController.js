import { Exercise, Workout, WorkoutSet, WorkoutSplit, User } from '../models/index.js';
import { calculateCaloriesBurned } from '../services/calculations.js';
import { syncGoalProgressForUser } from '../services/goalProgress.js';
import { getTodayDateString } from '../utils/dateUtils.js';

const DEFAULT_MET_BY_TYPE = {
  gym: 5.5,
  running: 8.5,
  yoga: 3.0,
  walking: 4.0,
  cycling: 7.5,
  sports: 7.0,
};

const INTENSITY_MULTIPLIER = {
  low: 0.85,
  moderate: 1.0,
  high: 1.15,
};

export async function getExercises(req, res, next) {
  try {
    const { search, muscle_group, workout_type } = req.query;
    const filter = {
      $or: [{ is_custom: false, user_id: null }, { user_id: req.user.id }],
    };

    if (muscle_group && muscle_group !== 'all') {
      filter.muscle_group = muscle_group;
    }
    if (workout_type && workout_type !== 'all') {
      filter.workout_type = workout_type;
    }
    if (search && search.trim()) {
      filter.name = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const exercises = await Exercise.find(filter).sort({ is_custom: -1, name: 1 });
    return res.json({
      exercises: exercises.map((ex) => ({
        id: ex._id.toString(),
        name: ex.name,
        muscle_group: ex.muscle_group,
        workout_type: ex.workout_type,
        met_value: ex.met_value,
        is_custom: ex.is_custom,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createExercise(req, res, next) {
  try {
    const exercise = await Exercise.create({
      ...req.body,
      is_custom: true,
      user_id: req.user.id,
    });
    return res.status(201).json({
      exercise: {
        id: exercise._id.toString(),
        name: exercise.name,
        muscle_group: exercise.muscle_group,
        workout_type: exercise.workout_type,
        met_value: exercise.met_value,
        is_custom: exercise.is_custom,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function computeWorkoutCalories({ type, intensity, duration_min, sets, userId }) {
  const user = await User.findById(userId).select('current_weight_kg');
  const weightKg = Number(user?.current_weight_kg || 65);

  let met = DEFAULT_MET_BY_TYPE[type] || 5.0;
  if (Array.isArray(sets) && sets.length > 0) {
    const exerciseIds = [...new Set(sets.map((s) => s.exercise_id).filter(Boolean))];
    if (exerciseIds.length > 0) {
      const exercises = await Exercise.find({
        _id: { $in: exerciseIds },
        $or: [{ is_custom: false, user_id: null }, { user_id: userId }],
      }).select('met_value');
      if (exercises.length > 0) {
        const avgMet = exercises.reduce((sum, e) => sum + e.met_value, 0) / exercises.length;
        met = avgMet;
      }
    }
  }

  const effectiveMet = Number((met * (INTENSITY_MULTIPLIER[intensity] || 1)).toFixed(2));
  return calculateCaloriesBurned({
    met: effectiveMet,
    weightKg,
    durationMin: duration_min,
  });
}

async function hydrateWorkouts(workouts, userId) {
  const workoutIds = workouts.map((w) => w._id);
  const sets = await WorkoutSet.find({
    user_id: userId,
    workout_id: { $in: workoutIds },
  })
    .populate('exercise_id', 'name muscle_group workout_type met_value')
    .sort({ set_no: 1 });

  const setsByWorkout = new Map();
  for (const s of sets) {
    const key = s.workout_id.toString();
    if (!setsByWorkout.has(key)) setsByWorkout.set(key, []);
    setsByWorkout.get(key).push({
      id: s._id.toString(),
      exercise_id: s.exercise_id?._id?.toString() || s.exercise_id?.toString(),
      exercise_name: s.exercise_id?.name || 'Exercise',
      muscle_group: s.exercise_id?.muscle_group || 'full_body',
      met_value: s.exercise_id?.met_value || 5,
      set_no: s.set_no,
      reps: s.reps,
      weight_kg: s.weight_kg,
      distance_km: s.distance_km,
      duration_min: s.duration_min,
    });
  }

  return workouts.map((w) => ({
    id: w._id.toString(),
    date: w.date,
    title: w.title,
    type: w.type,
    duration_min: w.duration_min,
    intensity: w.intensity,
    calories_burned: w.calories_burned,
    split_id: w.split_id ? w.split_id.toString() : null,
    notes: w.notes,
    sets: setsByWorkout.get(w._id.toString()) || [],
  }));
}

export async function getWorkouts(req, res, next) {
  try {
    const { from, to, date } = req.validatedQuery;
    const filter = { user_id: req.user.id };

    if (date) {
      filter.date = date;
    } else if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }

    const workouts = await Workout.find(filter).sort({ date: -1, created_at: -1 });
    const hydrated = await hydrateWorkouts(workouts, req.user.id);

    const totalMinutes = hydrated.reduce((sum, w) => sum + (w.duration_min || 0), 0);
    const totalCalories = hydrated.reduce((sum, w) => sum + (w.calories_burned || 0), 0);

    return res.json({
      workouts: hydrated,
      summary: {
        count: hydrated.length,
        total_duration_min: totalMinutes,
        total_calories_burned: totalCalories,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createWorkout(req, res, next) {
  try {
    const {
      date,
      title,
      type,
      duration_min,
      intensity = 'moderate',
      notes = '',
      split_id = null,
      sets = [],
    } = req.body;

    const workoutDate = date || getTodayDateString(req.user.timezone);
    const caloriesBurned = await computeWorkoutCalories({
      type,
      intensity,
      duration_min,
      sets,
      userId: req.user.id,
    });

    const workout = await Workout.create({
      user_id: req.user.id,
      date: workoutDate,
      title: title || `${type.charAt(0).toUpperCase() + type.slice(1)} Session`,
      type,
      duration_min,
      intensity,
      calories_burned: caloriesBurned,
      split_id: split_id || null,
      notes,
    });

    if (sets.length > 0) {
      await WorkoutSet.insertMany(
        sets.map((s, idx) => ({
          user_id: req.user.id,
          workout_id: workout._id,
          exercise_id: s.exercise_id,
          set_no: s.set_no || idx + 1,
          reps: s.reps || 0,
          weight_kg: s.weight_kg || 0,
          distance_km: s.distance_km || 0,
          duration_min: s.duration_min || 0,
        }))
      );
    }

    await syncGoalProgressForUser(req.user.id);
    const [hydrated] = await hydrateWorkouts([workout], req.user.id);
    return res.status(201).json({ workout: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function updateWorkout(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await Workout.findOne({ _id: id, user_id: req.user.id });
    if (!existing) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    const { sets, ...rest } = req.body;
    const nextType = rest.type ?? existing.type;
    const nextIntensity = rest.intensity ?? existing.intensity;
    const nextDuration = rest.duration_min ?? existing.duration_min;

    let setsForCalc = sets;
    if (!Array.isArray(setsForCalc)) {
      const currentSets = await WorkoutSet.find({ workout_id: existing._id, user_id: req.user.id });
      setsForCalc = currentSets;
    }

    const caloriesBurned = await computeWorkoutCalories({
      type: nextType,
      intensity: nextIntensity,
      duration_min: nextDuration,
      sets: setsForCalc,
      userId: req.user.id,
    });

    Object.assign(existing, rest, { calories_burned: caloriesBurned });
    await existing.save();

    if (Array.isArray(sets)) {
      await WorkoutSet.deleteMany({ workout_id: existing._id, user_id: req.user.id });
      if (sets.length > 0) {
        await WorkoutSet.insertMany(
          sets.map((s, idx) => ({
            user_id: req.user.id,
            workout_id: existing._id,
            exercise_id: s.exercise_id,
            set_no: s.set_no || idx + 1,
            reps: s.reps || 0,
            weight_kg: s.weight_kg || 0,
            distance_km: s.distance_km || 0,
            duration_min: s.duration_min || 0,
          }))
        );
      }
    }

    const [hydrated] = await hydrateWorkouts([existing], req.user.id);
    return res.json({ workout: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function deleteWorkout(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await Workout.findOneAndDelete({ _id: id, user_id: req.user.id });
    if (!deleted) {
      return res.status(404).json({ error: 'Workout not found' });
    }
    await WorkoutSet.deleteMany({ workout_id: deleted._id, user_id: req.user.id });
    return res.json({ message: 'Workout deleted', id });
  } catch (err) {
    return next(err);
  }
}

export async function getExercisePRs(req, res, next) {
  try {
    const sets = await WorkoutSet.find({ user_id: req.user.id })
      .populate('exercise_id', 'name muscle_group workout_type met_value')
      .populate('workout_id', 'date title');

    const prMap = new Map();

    for (const s of sets) {
      if (!s.exercise_id) continue;
      const exId = s.exercise_id._id.toString();
      const workoutDate = s.workout_id?.date || '';
      const volume = Number(((s.reps || 0) * (s.weight_kg || 0)).toFixed(1));

      if (!prMap.has(exId)) {
        prMap.set(exId, {
          exercise_id: exId,
          exercise_name: s.exercise_id.name,
          muscle_group: s.exercise_id.muscle_group,
          max_weight_kg: s.weight_kg || 0,
          max_reps: s.reps || 0,
          max_volume_kg: volume,
          max_distance_km: s.distance_km || 0,
          last_logged_date: workoutDate,
          total_sets: 0,
          history: [],
        });
      }

      const record = prMap.get(exId);
      record.total_sets += 1;
      if ((s.weight_kg || 0) > record.max_weight_kg) record.max_weight_kg = s.weight_kg;
      if ((s.reps || 0) > record.max_reps) record.max_reps = s.reps;
      if (volume > record.max_volume_kg) record.max_volume_kg = volume;
      if ((s.distance_km || 0) > record.max_distance_km) record.max_distance_km = s.distance_km;
      if (workoutDate > record.last_logged_date) record.last_logged_date = workoutDate;

      record.history.push({
        date: workoutDate,
        weight_kg: s.weight_kg || 0,
        reps: s.reps || 0,
        distance_km: s.distance_km || 0,
        volume,
      });
    }

    const prs = Array.from(prMap.values()).map((r) => ({
      ...r,
      history: r.history.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10),
    }));

    return res.json({ prs });
  } catch (err) {
    return next(err);
  }
}

export async function getWorkoutSplits(req, res, next) {
  try {
    const splits = await WorkoutSplit.find({ user_id: req.user.id }).sort({ createdAt: -1 });
    return res.json({
      splits: splits.map((sp) => ({
        id: sp._id.toString(),
        name: sp.name,
        days: sp.days,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createWorkoutSplit(req, res, next) {
  try {
    const split = await WorkoutSplit.create({
      user_id: req.user.id,
      name: req.body.name,
      days: req.body.days || [],
    });
    return res.status(201).json({
      split: {
        id: split._id.toString(),
        name: split.name,
        days: split.days,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteWorkoutSplit(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await WorkoutSplit.findOneAndDelete({ _id: id, user_id: req.user.id });
    if (!deleted) {
      return res.status(404).json({ error: 'Workout split not found' });
    }
    return res.json({ message: 'Workout split deleted', id });
  } catch (err) {
    return next(err);
  }
}

export async function createPplPresetSplit(req, res, next) {
  try {
    const exercises = await Exercise.find({ is_custom: false });
    const findEx = (namePart) =>
      exercises.find((e) => e.name.toLowerCase().includes(namePart.toLowerCase()));

    const mapEx = (namePart, sets, reps) => {
      const found = findEx(namePart);
      return found
        ? {
            exercise_id: found._id,
            exercise_name: found.name,
            target_sets: sets,
            target_reps: reps,
          }
        : null;
    };

    const split = await WorkoutSplit.create({
      user_id: req.user.id,
      name: 'Push / Pull / Legs (PPL)',
      days: [
        {
          day_label: 'Push Day (Chest, Shoulders, Triceps)',
          weekday: 1,
          workout_type: 'gym',
          exercises: [
            mapEx('Bench Press', 4, 8),
            mapEx('Overhead Shoulder Press', 3, 10),
            mapEx('Incline Dumbbell Press', 3, 10),
            mapEx('Lateral Raises', 3, 15),
            mapEx('Tricep Rope Pushdown', 3, 12),
          ].filter(Boolean),
        },
        {
          day_label: 'Pull Day (Back & Biceps)',
          weekday: 3,
          workout_type: 'gym',
          exercises: [
            mapEx('Pull-Ups', 3, 8),
            mapEx('Bent-Over Row', 4, 8),
            mapEx('Lat Pulldown', 3, 12),
            mapEx('Bicep Curls', 3, 12),
          ].filter(Boolean),
        },
        {
          day_label: 'Legs & Core Day',
          weekday: 5,
          workout_type: 'gym',
          exercises: [
            mapEx('Back Squat', 4, 8),
            mapEx('Romanian Deadlift', 3, 10),
            mapEx('Walking Lunges', 3, 12),
            mapEx('Plank', 3, 1),
          ].filter(Boolean),
        },
      ],
    });

    return res.status(201).json({
      split: {
        id: split._id.toString(),
        name: split.name,
        days: split.days,
      },
    });
  } catch (err) {
    return next(err);
  }
}
