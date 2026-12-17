import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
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
  Utensils,
  Droplets,
  Target,
  Footprints,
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

  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = addDaysLocal(weekStart, i);
    const dayLogs = (weekWorkouts?.workouts || []).filter((w) => w.date === d);
    const kcal = dayLogs.reduce((s, w) => s + (w.calories_burned || 0), 0);
    return {
      day: d.slice(5),
      calories: kcal,
    };
  });

  const t = dash?.targets || targets;
  const tasksPct = dash?.tasks?.completion_pct ?? 0;
  const habitsDone = dash?.habits?.completed_today ?? 0;
  const habitsTotal = dash?.habits?.total ?? 0;
  const nut = dash?.nutrition || {
    calories_consumed: 0,
    calories_target: t?.calories || 2000,
    calories_remaining: t?.calories || 2000,
    calories_pct: 0,
    protein_consumed: 0,
    protein_target: t?.protein?.effectiveGrams || 120,
  };
  const water = dash?.water || { total_ml: 0, target_ml: 3000 };
  const weightTrend = dash?.weight_trend || [];
  const activeGoals = dash?.active_goals || [];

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
              to="/nutrition"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-card)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-blush)] hover:bg-[var(--pink-wash)] transition"
            >
              <Utensils className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
              <span>Log Meal</span>
            </Link>
          </div>
        </div>
      </Card>

      {/* Progress Rings Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Calories Today</p>
            <p className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
              {isLoading ? '…' : `${nut.calories_consumed} / ${nut.calories_target}`}
            </p>
            <p className="mt-1 text-xs text-[var(--pink-deep)] font-semibold">
              {nut.calories_remaining} kcal left · P {nut.protein_consumed}/{nut.protein_target}g
            </p>
          </div>
          <ProgressRing value={nut.calories_pct} max={100} size={76} sublabel="kcal" />
        </Card>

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
          <ProgressRing value={tasksPct} max={100} size={76} sublabel="done" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Hydration &amp; Steps</p>
            <p className="mt-1 text-lg font-bold text-[var(--ink-primary)]">
              {water.total_ml} <span className="text-xs font-normal">/ {water.target_ml} ml</span>
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)] flex items-center gap-1">
              <Footprints className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
              {(dash?.health?.steps ?? 0).toLocaleString()} steps
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--pink-wash)] text-[var(--pink-rose)]">
            <Droplets className="h-7 w-7" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Habits &amp; Workouts</p>
            <p className="mt-1 text-lg font-bold text-[var(--ink-primary)]">
              {habitsDone}/{habitsTotal} habits
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge tone="pink">
                <Flame className="h-3 w-3" />
                {dash?.habits?.best_current_streak ?? 0}d streak
              </Badge>
              <Badge tone="cream">
                <Dumbbell className="h-3 w-3" />
                {dash?.workouts?.today_calories_burned ?? 0} kcal
              </Badge>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts: Weight Mini-Chart + 7-Day Workout Burn */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Weight Trend (7-Day Moving Avg)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Current: {formatWeight(user?.current_weight_kg, user?.units?.weight)} · Target:{' '}
                {formatWeight(user?.target_weight_kg, user?.units?.weight)}
              </p>
            </div>
            <Link to="/weight" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
              Weight &amp; Body →
            </Link>
          </div>

          {weightTrend.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-center rounded-xl bg-[var(--bg-blush)]/40 border border-dashed border-[var(--border-blush)] p-4">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">No weight logs yet</p>
              <Link
                to="/weight"
                className="mt-2 rounded-xl bg-[var(--pink-wash)] px-3 py-1.5 text-xs font-semibold text-[var(--pink-deep)]"
              >
                Log your first weight
              </Link>
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-blush)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-blush)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight_kg"
                    name="Weight"
                    stroke="#F4A5B8"
                    strokeDasharray="4 4"
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="moving_avg_7d"
                    name="7d Avg"
                    stroke="#D45B7A"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                7-Day Workout Calorie Burn (MET)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Weekly total: {dash?.workouts?.weekly_calories_burned ?? 0} kcal burned
              </p>
            </div>
            <Link to="/workouts" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
              Workouts →
            </Link>
          </div>
          <div className="h-52 w-full">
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
      </div>

      {/* Active Goals + Energy Profile */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--pink-rose)]" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">Active Goal Progress</h2>
            </div>
            <Link to="/goals" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
              Goal Tree →
            </Link>
          </div>
          {activeGoals.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              No active goals yet. Create your first weekly, monthly, or yearly goal on the{' '}
              <Link to="/goals" className="text-[var(--pink-deep)] font-semibold">
                Goals Tree
              </Link>{' '}
              screen.
            </p>
          ) : (
            <div className="space-y-3">
              {activeGoals.map((g) => (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {g.title}{' '}
                      <span className="text-[11px] font-normal text-[var(--ink-muted)]">
                        ({g.horizon})
                      </span>
                    </span>
                    <span className="font-bold text-[var(--pink-deep)]">{g.progress_pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--pink-wash)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F4A5B8] to-[#E87A96]"
                      style={{ width: `${Math.min(100, g.progress_pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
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
          </div>
          <div className="rounded-xl bg-[var(--pink-wash)]/70 p-3 text-xs border border-[var(--border-blush)]">
            <p className="font-semibold text-[var(--pink-deep)]">Daily Macro Target</p>
            <p className="mt-1 text-[var(--ink-muted)]">
              {t?.calories ?? 0} kcal · P <strong>{t?.macros?.protein_g ?? 0}g</strong> · C{' '}
              <strong>{t?.macros?.carbs_g ?? 0}g</strong> · F <strong>{t?.macros?.fat_g ?? 0}g</strong>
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
