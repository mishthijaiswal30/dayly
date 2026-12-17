export const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
};

export const WELLNESS_DISCLAIMER =
  'Dayly provides general wellness guidance and personal organization, not medical advice. Consult a qualified physician or registered dietitian before making major dietary or exercise changes—especially if you have any medical condition.';

export function kgToLb(kg) {
  if (!Number.isFinite(kg)) return 0;
  return Number((kg * 2.20462262).toFixed(1));
}

export function lbToKg(lb) {
  if (!Number.isFinite(lb)) return 0;
  return Number((lb / 2.20462262).toFixed(2));
}

export function cmToFtIn(cm) {
  if (!Number.isFinite(cm) || cm <= 0) return { feet: 0, inches: 0 };
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  if (inches === 12) {
    return { feet: feet + 1, inches: 0 };
  }
  return { feet, inches };
}

export function ftInToCm(feet, inches = 0) {
  const totalInches = Number(feet || 0) * 12 + Number(inches || 0);
  if (!Number.isFinite(totalInches) || totalInches <= 0) return 0;
  return Number((totalInches * 2.54).toFixed(1));
}

export function calculateAgeFromDob(dob, referenceDate = new Date()) {
  if (!dob) return 26;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 26;
  let age = referenceDate.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = referenceDate.getUTCMonth() - birth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return Math.max(13, Math.min(110, age));
}

export function calculateBMI(weightKg, heightCm) {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    return { bmi: 0, category: 'Unknown' };
  }
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  let category = 'Normal';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obesity';
  return { bmi, category };
}

export function calculateBMR({ weightKg, heightCm, ageYears = 26, gender = 'female' }) {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(ageYears) ||
    weightKg <= 0 ||
    heightCm <= 0 ||
    ageYears <= 0
  ) {
    return 0;
  }
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  let offset = -161;
  if (gender === 'male') offset = 5;
  else if (gender === 'other') offset = -78;
  return Math.round(base + offset);
}

export function calculateTDEE(bmr, activityLevel = 'moderate') {
  if (!Number.isFinite(bmr) || bmr <= 0) return 0;
  const factor = ACTIVITY_FACTORS[activityLevel] || ACTIVITY_FACTORS.moderate;
  return Math.round(bmr * factor);
}

export function calculateCalorieTarget({ tdee, goalDirection = 'maintenance', weeklyRateKg = 0.4 }) {
  if (!Number.isFinite(tdee) || tdee <= 0) {
    return {
      targetCalories: 0,
      dailyAdjustment: 0,
      safeRateWarning: false,
      warningMessage: null,
    };
  }

  const rate = Math.max(0, Number(weeklyRateKg || 0));
  // 1 kg of body mass ~ 7700 kcal => daily kcal delta = (rate * 7700) / 7 = rate * 1100
  const computedDelta = rate > 0 ? Math.round(rate * 1100) : 0;

  if (goalDirection === 'loss') {
    const deficit = computedDelta > 0 ? computedDelta : 400;
    const safeRateWarning = rate > 1 || deficit > 1100;
    const rawTarget = tdee - deficit;
    const targetCalories = Math.max(1200, Math.round(rawTarget));
    return {
      targetCalories,
      dailyAdjustment: -deficit,
      safeRateWarning,
      warningMessage: safeRateWarning
        ? 'Target weight-loss rate exceeds 1 kg/week. Rapid deficits can cause fatigue or muscle loss; consider a gentler 0.25–0.5 kg/week pace and consult a doctor or dietitian.'
        : null,
    };
  }

  if (goalDirection === 'gain') {
    const surplus = computedDelta > 0 ? Math.min(computedDelta, 600) : 300;
    return {
      targetCalories: Math.round(tdee + surplus),
      dailyAdjustment: surplus,
      safeRateWarning: false,
      warningMessage: null,
    };
  }

  return {
    targetCalories: Math.round(tdee),
    dailyAdjustment: 0,
    safeRateWarning: false,
    warningMessage: null,
  };
}

export function calculateProteinTarget({
  weightKg,
  goalDirection = 'maintenance',
  activityLevel = 'moderate',
  overrideGrams = null,
}) {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    return {
      minGrams: 0,
      maxGrams: 0,
      suggestedGrams: 0,
      effectiveGrams: 0,
      isOverride: false,
    };
  }

  const intensive =
    goalDirection === 'gain' ||
    (goalDirection === 'loss' && activityLevel !== 'sedentary') ||
    activityLevel === 'very_active';

  const minFactor = intensive ? 1.6 : 1.2;
  const maxFactor = intensive ? 2.2 : 1.6;
  const midFactor = (minFactor + maxFactor) / 2;

  const minGrams = Math.round(weightKg * minFactor);
  const maxGrams = Math.round(weightKg * maxFactor);
  const suggestedGrams = Math.round(weightKg * midFactor);

  const hasOverride = Number.isFinite(overrideGrams) && overrideGrams > 0;
  return {
    minGrams,
    maxGrams,
    suggestedGrams,
    effectiveGrams: hasOverride ? Math.round(overrideGrams) : suggestedGrams,
    isOverride: hasOverride,
  };
}

export function calculateMacroTargets({ calorieTarget, proteinGrams }) {
  if (!Number.isFinite(calorieTarget) || calorieTarget <= 0) {
    return { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  }
  const protein = Math.max(0, Math.round(proteinGrams || 0));
  const proteinCalories = protein * 4;
  // ~28% of calories from healthy fats
  const fatCalories = Math.round(calorieTarget * 0.28);
  const fat = Math.max(20, Math.round(fatCalories / 9));
  const remainingCalories = Math.max(0, calorieTarget - proteinCalories - fat * 9);
  const carbs = Math.round(remainingCalories / 4);

  return {
    calories: Math.round(calorieTarget),
    protein_g: protein,
    carbs_g: carbs,
    fat_g: fat,
  };
}

export function calculateCaloriesBurned({ met, weightKg, durationMin }) {
  if (
    !Number.isFinite(met) ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(durationMin) ||
    met <= 0 ||
    weightKg <= 0 ||
    durationMin <= 0
  ) {
    return 0;
  }
  const durationHours = durationMin / 60;
  return Math.round(met * weightKg * durationHours);
}

export function calculateGoalProgress({ startValue, targetValue, currentValue }) {
  const start = Number(startValue);
  const target = Number(targetValue);
  const current = Number(currentValue);

  if (!Number.isFinite(start) || !Number.isFinite(target) || !Number.isFinite(current)) {
    return 0;
  }
  const span = target - start;
  if (span === 0) {
    return current === target ? 100 : 0;
  }
  const rawPct = ((current - start) / span) * 100;
  return Number(Math.max(0, Math.min(100, rawPct)).toFixed(1));
}

export function computeUserTargets(user) {
  const weightKg = Number(user?.current_weight_kg || 65);
  const heightCm = Number(user?.height_cm || 165);
  const ageYears = calculateAgeFromDob(user?.dob);
  const gender = user?.gender || 'female';
  const activityLevel = user?.activity_level || 'moderate';
  const goalDirection =
    user?.goal_direction ||
    (user?.target_weight_kg && user?.current_weight_kg
      ? user.target_weight_kg < user.current_weight_kg - 0.5
        ? 'loss'
        : user.target_weight_kg > user.current_weight_kg + 0.5
        ? 'gain'
        : 'maintenance'
      : 'maintenance');

  const { bmi, category: bmiCategory } = calculateBMI(weightKg, heightCm);
  const bmr = calculateBMR({ weightKg, heightCm, ageYears, gender });
  const tdee = calculateTDEE(bmr, activityLevel);
  const calorieInfo = calculateCalorieTarget({
    tdee,
    goalDirection,
    weeklyRateKg: user?.weekly_rate_kg ?? 0.4,
  });
  const proteinInfo = calculateProteinTarget({
    weightKg,
    goalDirection,
    activityLevel,
    overrideGrams: user?.protein_target_override,
  });
  const macros = calculateMacroTargets({
    calorieTarget: calorieInfo.targetCalories,
    proteinGrams: proteinInfo.effectiveGrams,
  });

  return {
    bmi,
    bmi_category: bmiCategory,
    bmr,
    tdee,
    goal_direction: goalDirection,
    calories: macros.calories,
    daily_adjustment: calorieInfo.dailyAdjustment,
    safe_rate_warning: calorieInfo.safeRateWarning,
    warning_message: calorieInfo.warningMessage,
    protein: proteinInfo,
    macros,
    disclaimer: WELLNESS_DISCLAIMER,
  };
}

function parseIsoDayMs(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function computeWeightMovingAverage(logs = []) {
  const sorted = [...logs]
    .filter((l) => l && l.date && Number.isFinite(Number(l.weight_kg)))
    .sort((a, b) => a.date.localeCompare(b.date));

  const DAY_MS = 86400000;
  return sorted.map((entry, idx) => {
    const entryMs = parseIsoDayMs(entry.date);
    const windowLogs = sorted.filter((other, j) => {
      if (j > idx) return false;
      const diffDays = (entryMs - parseIsoDayMs(other.date)) / DAY_MS;
      return diffDays >= 0 && diffDays <= 6;
    });
    const avg =
      windowLogs.reduce((sum, item) => sum + Number(item.weight_kg), 0) /
      Math.max(1, windowLogs.length);
    return {
      ...entry,
      weight_kg: Number(Number(entry.weight_kg).toFixed(2)),
      moving_avg_7d: Number(avg.toFixed(2)),
    };
  });
}

export function projectWeightGoalDate(logsWithAvg = [], targetWeightKg) {
  if (!Array.isArray(logsWithAvg) || logsWithAvg.length < 2 || !Number.isFinite(Number(targetWeightKg))) {
    return {
      projected_goal_date: null,
      weekly_trend_kg: 0,
      safe_rate_warning: false,
      status: 'insufficient_data',
    };
  }

  const latest = logsWithAvg[logsWithAvg.length - 1];
  const latestMs = parseIsoDayMs(latest.date);
  const target = Number(targetWeightKg);

  // Use baseline point at least 3 days ago (up to 28 days) or earliest log
  const baseline =
    logsWithAvg.find((l) => {
      const diff = (latestMs - parseIsoDayMs(l.date)) / 86400000;
      return diff >= 7 && diff <= 28;
    }) || logsWithAvg[0];

  const daysSpan = Math.max(1, (latestMs - parseIsoDayMs(baseline.date)) / 86400000);
  const deltaKg = latest.moving_avg_7d - baseline.moving_avg_7d;
  const dailyRate = deltaKg / daysSpan;
  const weeklyTrendKg = Number((dailyRate * 7).toFixed(2));
  const remainingKg = target - latest.moving_avg_7d;

  if (Math.abs(remainingKg) < 0.2) {
    return {
      projected_goal_date: latest.date,
      weekly_trend_kg: weeklyTrendKg,
      safe_rate_warning: false,
      status: 'goal_reached',
    };
  }

  // Moving in opposite direction or flat
  if (Math.abs(dailyRate) < 0.005 || Math.sign(remainingKg) !== Math.sign(dailyRate)) {
    return {
      projected_goal_date: null,
      weekly_trend_kg: weeklyTrendKg,
      safe_rate_warning: weeklyTrendKg < -1,
      status: 'trend_not_converging',
    };
  }

  const daysNeeded = Math.min(730, Math.ceil(Math.abs(remainingKg / dailyRate)));
  const projectedDate = new Date(latestMs + daysNeeded * 86400000).toISOString().slice(0, 10);

  return {
    projected_goal_date: projectedDate,
    weekly_trend_kg: weeklyTrendKg,
    safe_rate_warning: weeklyTrendKg < -1,
    status: 'projected',
  };
}
