import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  CheckCircle2,
  Flame,
  Dumbbell,
  Sparkles,
  ArrowUpRight,
  Heart,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { addDaysLocal, formatWeight, getLocalDateString } from '../utils/units.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Card, ProgressRing, WellnessDisclaimer } from '../components/UI.jsx';

export function DashboardPage() {
  const { user, targets } = useAuth();
  const today = getLocalDateString();
  const weekStart = addDaysLocal(today, -6);

  const { data: dash, isLoading } = useQuery({
    queryKey: ['dashboard', today],
    queryFn: () => api.getDashboardToday(today),
  });

  const { data: weekWorkouts } = useQuery({
    queryKey: ['workouts', 'week', weekStart, today],
    queryFn: () => api.getWorkouts({ from: weekStart, to: today }),
  });

  // Build 7-day workout burn series
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = addDaysLocal(weekStart, i);
    const dayLogs = (weekWorkouts?.workouts || []).filter((w) => w.date === d);
    const kcal = dayLogs.reduce((s, w) => s + (w.calories_burned || 0), 0);
    const mins = dayLogs.reduce((s, w) => s + (w.duration_min || 0), 0);
    return {
      day: d.slice(5),
      calories: kcal,
      minutes: mins,
    };
  });

  const t = dash?.targets || targets;
  const tasksPct = dash?.tasks?.completion_pct ?? 0;
  const habitsDone = dash?.habits?.completed_today ?? 0;
  const habitsTotal = dash?.habits?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card blush className="p-6 relative overflow-hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
              <span>{today} · Daily Overview</span>
            </div>
            <h1 className="font-display mt-2.5 text-2xl sm:text-3xl text-[var(--ink-primary)]">
              Good to see you, {user?.name?.split(' ')[0] || 'friend'}
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)] max-w-xl">
              {dash?.tip || 'Every small check-in today builds momentum toward your long-term goals.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/today"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
            >
              <span>Open Today Fast-Log</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/workouts"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-card)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-blush)] hover:bg-[var(--pink-wash)] transition"
            >
              <Dumbbell className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
              <span>Log Workout</span>
            </Link>
          </div>
        </div>
      </Card>

      {/* Progress Rings Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Today’s Tasks</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              {isLoading ? '…' : `${dash?.tasks?.completed ?? 0}/${dash?.tasks?.total ?? 0}`}
            </p>
            <Badge tone={tasksPct >= 75 ? 'green' : tasksPct >= 40 ? 'amber' : 'pink'} className="mt-2">
              <CheckCircle2 className="h-3 w-3" />
              {tasksPct >= 75 ? 'On track' : 'Keep going'}
            </Badge>
          </div>
          <ProgressRing value={tasksPct} max={100} size={78} sublabel="done" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Habit Check-ins</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              {isLoading ? '…' : `${habitsDone}/${habitsTotal}`}
            </p>
            <Badge tone="pink" className="mt-2">
              <Flame className="h-3 w-3" />
              Best streak: {dash?.habits?.best_current_streak ?? 0}d
            </Badge>
          </div>
          <ProgressRing
            value={habitsDone}
            max={Math.max(1, habitsTotal)}
            size={78}
            label={`${habitsTotal ? Math.round((habitsDone / habitsTotal) * 100) : 0}%`}
            sublabel="habits"
          />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Workouts (7 days)</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              {isLoading ? '…' : `${dash?.workouts?.weekly_count ?? 0} sessions`}
            </p>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">
              Today: <strong className="text-[var(--pink-deep)]">{dash?.workouts?.today_calories_burned ?? 0} kcal</strong>
            </p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--pink-wash)] text-[var(--pink-rose)]">
            <Dumbbell className="h-7 w-7" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Daily Targets</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              {t?.calories ?? '—'} <span className="text-xs font-medium text-[var(--ink-muted)]">kcal</span>
            </p>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">
              Protein: <strong className="text-[var(--pink-deep)]">{t?.protein?.effectiveGrams ?? '—'} g</strong>
              {t?.protein?.isOverride ? ' (custom)' : ''}
            </p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--bg-blush)] text-[var(--pink-rose)]">
            <Heart className="h-7 w-7" />
          </div>
        </Card>
      </div>

      {/* Charts & Physiological Targets */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                7-Day Workout Calorie Burn (MET)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Calculated automatically from exercise METs and your body weight
              </p>
            </div>
            <Link
              to="/workouts"
              className="text-xs font-semibold text-[var(--pink-deep)] hover:underline"
            >
              View workouts →
            </Link>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-blush)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-blush)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="calories" name="Calories burned (kcal)" fill="#E87A96" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Body &amp; Energy Profile</h2>
            <Link to="/settings" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
              Edit
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[var(--bg-blush)]/70 p-3 border border-[var(--border-blush)]">
              <p className="text-[var(--ink-muted)]">BMI</p>
              <p className="mt-0.5 text-base font-bold text-[var(--ink-primary)]">{t?.bmi ?? '—'}</p>
              <p className="text-[11px] text-[var(--pink-deep)] font-medium">{t?.bmi_category}</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-blush)]/70 p-3 border border-[var(--border-blush)]">
              <p className="text-[var(--ink-muted)]">BMR / TDEE</p>
              <p className="mt-0.5 text-base font-bold text-[var(--ink-primary)]">
                {t?.bmr ?? '—'} / {t?.tdee ?? '—'}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">Mifflin-St Jeor</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-cream-soft)] p-3 border border-[var(--border-blush)]">
              <p className="text-[var(--ink-muted)]">Current Weight</p>
              <p className="mt-0.5 text-base font-bold text-[var(--ink-primary)]">
                {formatWeight(user?.current_weight_kg, user?.units?.weight)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-cream-soft)] p-3 border border-[var(--border-blush)]">
              <p className="text-[var(--ink-muted)]">Target Weight</p>
              <p className="mt-0.5 text-base font-bold text-[var(--ink-primary)]">
                {formatWeight(user?.target_weight_kg, user?.units?.weight)}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--pink-wash)]/70 p-3 text-xs border border-[var(--border-blush)]">
            <p className="font-semibold text-[var(--pink-deep)]">Suggested Macro Split</p>
            <p className="mt-1 text-[var(--ink-muted)]">
              Protein <strong>{t?.macros?.protein_g ?? 0}g</strong> · Carbs{' '}
              <strong>{t?.macros?.carbs_g ?? 0}g</strong> · Fat{' '}
              <strong>{t?.macros?.fat_g ?? 0}g</strong>
            </p>
          </div>
        </Card>
      </div>

      <WellnessDisclaimer
        safeRateWarning={t?.safe_rate_warning}
        warningMessage={t?.warning_message}
      />
    </div>
  );
}
