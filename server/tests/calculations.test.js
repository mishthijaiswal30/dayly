import { describe, expect, it } from 'vitest';
import {
  calculateBMI,
  calculateBMR,
  calculateTDEE,
  calculateCalorieTarget,
  calculateProteinTarget,
  calculateCaloriesBurned,
  calculateGoalProgress,
  kgToLb,
  lbToKg,
  cmToFtIn,
  ftInToCm,
  computeWeightMovingAverage,
  projectWeightGoalDate,
} from '../services/calculations.js';

describe('calculations service (Phase 2)', () => {
  it('computes BMI and handles zero/invalid inputs safely', () => {
    expect(calculateBMI(70, 175)).toEqual({ bmi: 22.9, category: 'Normal' });
    expect(calculateBMI(50, 175)).toEqual({ bmi: 16.3, category: 'Underweight' });
    expect(calculateBMI(0, 175)).toEqual({ bmi: 0, category: 'Unknown' });
    expect(calculateBMI(70, 0)).toEqual({ bmi: 0, category: 'Unknown' });
  });

  it('computes Mifflin-St Jeor BMR for male and female', () => {
    // Men: 10*75 + 6.25*180 - 5*25 + 5 = 750 + 1125 - 125 + 5 = 1755
    expect(calculateBMR({ weightKg: 75, heightCm: 180, ageYears: 25, gender: 'male' })).toBe(1755);
    // Women: 10*60 + 6.25*165 - 5*25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25 -> 1345
    expect(calculateBMR({ weightKg: 60, heightCm: 165, ageYears: 25, gender: 'female' })).toBe(1345);
    expect(calculateBMR({ weightKg: 0, heightCm: 165, ageYears: 25, gender: 'female' })).toBe(0);
  });

  it('computes TDEE using activity multipliers', () => {
    expect(calculateTDEE(1500, 'sedentary')).toBe(1800);
    expect(calculateTDEE(1500, 'light')).toBe(2063);
    expect(calculateTDEE(1500, 'moderate')).toBe(2325);
    expect(calculateTDEE(1500, 'very_active')).toBe(2588);
  });

  it('triggers safe-rate warning when weight-loss target exceeds 1 kg/week', () => {
    const gentle = calculateCalorieTarget({ tdee: 2200, goalDirection: 'loss', weeklyRateKg: 0.5 });
    expect(gentle.safeRateWarning).toBe(false);
    expect(gentle.targetCalories).toBe(1650);

    const aggressive = calculateCalorieTarget({
      tdee: 2400,
      goalDirection: 'loss',
      weeklyRateKg: 1.5,
    });
    expect(aggressive.safeRateWarning).toBe(true);
    expect(aggressive.warningMessage).toContain('1 kg/week');
  });

  it('computes protein bounds and respects manual override', () => {
    const suggested = calculateProteinTarget({
      weightKg: 70,
      goalDirection: 'gain',
      activityLevel: 'moderate',
      overrideGrams: null,
    });
    expect(suggested.minGrams).toBe(112); // 1.6 * 70
    expect(suggested.maxGrams).toBe(154); // 2.2 * 70
    expect(suggested.isOverride).toBe(false);

    const overridden = calculateProteinTarget({
      weightKg: 70,
      goalDirection: 'gain',
      activityLevel: 'moderate',
      overrideGrams: 165,
    });
    expect(overridden.effectiveGrams).toBe(165);
    expect(overridden.isOverride).toBe(true);
  });

  it('computes MET calories burned accurately', () => {
    // 6.0 MET * 70 kg * 0.5 hr = 210 kcal
    expect(calculateCaloriesBurned({ met: 6.0, weightKg: 70, durationMin: 30 })).toBe(210);
    expect(calculateCaloriesBurned({ met: 0, weightKg: 70, durationMin: 30 })).toBe(0);
  });

  it('handles Goal Progress % including reversed weight-loss targets and zero division', () => {
    expect(calculateGoalProgress({ startValue: 0, targetValue: 100, currentValue: 40 })).toBe(40);
    // Weight loss: 80 kg -> 70 kg, currently 75 kg = 50%
    expect(calculateGoalProgress({ startValue: 80, targetValue: 70, currentValue: 75 })).toBe(50);
    // Zero division guard
    expect(calculateGoalProgress({ startValue: 70, targetValue: 70, currentValue: 70 })).toBe(100);
    expect(calculateGoalProgress({ startValue: 70, targetValue: 70, currentValue: 68 })).toBe(0);
  });

  it('converts between kg/lb and cm/ft-in cleanly', () => {
    expect(kgToLb(60)).toBe(132.3);
    expect(Math.round(lbToKg(132.3))).toBe(60);
    expect(cmToFtIn(170)).toEqual({ feet: 5, inches: 7 });
    expect(Math.round(ftInToCm(5, 7))).toBe(170);
  });

  it('computes 7-day weight moving average and projects goal date', () => {
    const series = computeWeightMovingAverage([
      { date: '2026-12-01', weight_kg: 70.0 },
      { date: '2026-12-04', weight_kg: 69.6 },
      { date: '2026-12-08', weight_kg: 69.0 },
      { date: '2026-12-12', weight_kg: 68.4 },
    ]);
    expect(series).toHaveLength(4);
    // 2026-12-08 window includes Dec 4 (69.6) and Dec 8 (69.0) => avg 69.3
    expect(series[2].moving_avg_7d).toBe(69.3);

    const proj = projectWeightGoalDate(series, 65);
    expect(proj.status).toBe('projected');
    expect(proj.projected_goal_date).toBeTruthy();
    expect(proj.weekly_trend_kg).toBeLessThan(0);
  });
});
