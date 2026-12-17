import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Circle,
  Plus,
  Sparkles,
  Flame,
  Sun,
  Moon,
  Dumbbell,
  Droplets,
  Repeat,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api.js';
import { getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState, ProgressRing } from '../components/UI.jsx';

export function TodayPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState('personal');

  const { data: tasksData } = useQuery({
    queryKey: ['tasks', today],
    queryFn: () => api.getTasks({ date: today }),
  });

  const { data: routinesData } = useQuery({
    queryKey: ['routines'],
    queryFn: api.getRoutines,
  });

  const { data: habitsData } = useQuery({
    queryKey: ['habits', today],
    queryFn: () => api.getHabits(today),
  });

  const { data: workoutsData } = useQuery({
    queryKey: ['workouts', today],
    queryFn: () => api.getWorkouts({ date: today }),
  });

  const { data: waterData } = useQuery({
    queryKey: ['water', today],
    queryFn: () => api.getWater(today),
  });

  const { data: mealSummary } = useQuery({
    queryKey: ['meals', 'summary', today],
    queryFn: () => api.getMealSummary(today),
  });

  const invalidateDay = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['habits'] });
    queryClient.invalidateQueries({ queryKey: ['water'] });
    queryClient.invalidateQueries({ queryKey: ['meals'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const addTaskMutation = useMutation({
    mutationFn: (payload) => api.createTask(payload),
    onSuccess: () => {
      setQuickTitle('');
      invalidateDay();
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: ({ id, completed }) => api.completeTask(id, { date: today, completed }),
    onSuccess: invalidateDay,
  });

  const applyRoutineMutation = useMutation({
    mutationFn: (routineId) => api.applyRoutine(routineId, today),
    onSuccess: invalidateDay,
  });

  const checkHabitMutation = useMutation({
    mutationFn: (habitId) => api.checkHabit(habitId, { date: today }),
    onSuccess: invalidateDay,
  });

  const addWaterMutation = useMutation({
    mutationFn: (amount_ml) => api.addWater({ date: today, amount_ml }),
    onSuccess: invalidateDay,
  });

  const repeatMealsMutation = useMutation({
    mutationFn: () => api.repeatYesterdayMeals({ date: today }),
    onSuccess: invalidateDay,
  });

  const tasks = tasksData?.tasks || [];
  const summary = tasksData?.summary || { total: 0, completed: 0, completion_pct: 0 };
  const habits = habitsData?.habits || [];
  const routines = routinesData?.routines || [];
  const todayWorkouts = workoutsData?.workouts || [];

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addTaskMutation.mutate({
      title: quickTitle.trim(),
      category: quickCategory,
      priority: 'medium',
      date: today,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Progress */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            Today’s Fast Log
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            One-tap check-ins for {today} — minimal taps, maximum clarity.
          </p>
        </div>
        <Card blush className="px-4 py-2.5 flex items-center gap-3 self-start">
          <ProgressRing value={summary.completion_pct} max={100} size={52} strokeWidth={6} />
          <div>
            <p className="text-xs font-bold text-[var(--ink-primary)]">
              {summary.completed} of {summary.total} tasks
            </p>
            <p className="text-[11px] text-[var(--ink-muted)]">Daily completion</p>
          </div>
        </Card>
      </div>

      {/* Fastest-Tap Quick-Log Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card blush className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Droplets className="h-5 w-5 text-[var(--pink-rose)]" />
            <div>
              <p className="text-xs font-bold text-[var(--ink-primary)]">
                {waterData?.total_ml || 0} ml water
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">Goal: 3,000 ml</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => addWaterMutation.mutate(250)}
            className="rounded-xl bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] hover:bg-[var(--pink-rose)] hover:text-white transition cursor-pointer"
          >
            +250 ml
          </button>
        </Card>

        <Card blush className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Utensils className="h-5 w-5 text-[var(--pink-rose)]" />
            <div>
              <p className="text-xs font-bold text-[var(--ink-primary)]">
                {mealSummary?.consumed?.calories || 0} kcal logged
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {mealSummary?.remaining?.calories ?? 0} remaining
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => repeatMealsMutation.mutate()}
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] hover:bg-[var(--pink-rose)] hover:text-white transition cursor-pointer"
          >
            <Repeat className="h-3 w-3" />
            <span>Repeat Yest.</span>
          </button>
        </Card>

        <Card blush className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Dumbbell className="h-5 w-5 text-[var(--pink-rose)]" />
            <div>
              <p className="text-xs font-bold text-[var(--ink-primary)]">
                {todayWorkouts.length} workout(s)
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {todayWorkouts.reduce((s, w) => s + (w.calories_burned || 0), 0)} kcal burned
              </p>
            </div>
          </div>
          <Link
            to="/workouts"
            className="rounded-xl bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] hover:bg-[var(--pink-rose)] hover:text-white transition"
          >
            + Log
          </Link>
        </Card>
      </div>

      {/* Quick-Add Bar */}
      <Card className="p-4">
        <form onSubmit={handleQuickAdd} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Quick add a task for today (e.g., 30 min brisk walk, review notes)..."
            className="flex-1 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--pink-rose)]"
          />
          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value)}
            className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2.5 text-sm outline-none focus:border-[var(--pink-rose)]"
          >
            <option value="personal">Personal</option>
            <option value="health">Health</option>
            <option value="work">Work</option>
            <option value="study">Study</option>
          </select>
          <button
            type="submit"
            disabled={addTaskMutation.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </button>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Tasks & Routines */}
        <div className="space-y-5 lg:col-span-2">
          {routines.length > 0 && (
            <Card blush className="p-4">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--pink-deep)]">
                  One-Tap Routine Templates
                </p>
                <Link to="/tasks" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
                  Manage templates
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {routines.map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => applyRoutineMutation.mutate(rt.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-blush)] hover:border-[var(--pink-rose)] hover:bg-[var(--pink-wash)] transition cursor-pointer"
                  >
                    {rt.time_of_day === 'night' ? (
                      <Moon className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
                    ) : (
                      <Sun className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
                    )}
                    <span>Load {rt.name}</span>
                    <span className="text-[10px] text-[var(--ink-muted)]">({rt.items.length})</span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Task Checklist */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">Today’s Checklist</h2>
              <Link to="/tasks" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
                Full view →
              </Link>
            </div>

            {tasks.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="A fresh start for today"
                description="Add a quick task above or load your Morning Glow / Night Wind-Down routine."
              />
            ) : (
              <div className="space-y-2">
                {tasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <button
                      key={`${task.id}-${task.instance_date || task.date}`}
                      type="button"
                      onClick={() =>
                        toggleTaskMutation.mutate({ id: task.id, completed: !done })
                      }
                      className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition cursor-pointer ${
                        done
                          ? 'bg-[var(--bg-blush)]/50 border-[var(--border-blush)] opacity-80'
                          : 'bg-[var(--bg-cream)]/60 border-[var(--border-blush)] hover:border-[var(--pink-rose)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 shrink-0 text-[var(--pink-rose)]" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                            <span className="capitalize">{task.category}</span>
                            {task.time && <span>· {task.time}</span>}
                            {task.is_recurring && <span>· Recurring</span>}
                          </div>
                        </div>
                      </div>
                      <Badge
                        tone={
                          task.priority === 'high'
                            ? 'red'
                            : task.priority === 'medium'
                            ? 'amber'
                            : 'cream'
                        }
                      >
                        {task.priority}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Habits */}
        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">Habit Check-ins</h2>
              <Link to="/habits" className="text-xs font-semibold text-[var(--pink-deep)] hover:underline">
                Heatmap →
              </Link>
            </div>
            {habits.length === 0 ? (
              <EmptyState
                icon={Flame}
                title="No habits yet"
                description="Add daily habits like drinking 3L water or sleeping by 11 PM."
                action={
                  <Link
                    to="/habits"
                    className="rounded-xl bg-[var(--pink-wash)] px-3 py-1.5 text-xs font-semibold text-[var(--pink-deep)]"
                  >
                    Create first habit
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2">
                {habits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => checkHabitMutation.mutate(h.id)}
                    className={`w-full flex items-center justify-between rounded-xl border p-3 text-left transition cursor-pointer ${
                      h.today_done
                        ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800'
                        : 'bg-[var(--bg-cream)] border-[var(--border-blush)] hover:border-[var(--pink-rose)]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[var(--ink-primary)]">{h.name}</p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {h.today_count}/{h.target_per_day} {h.unit}
                      </p>
                    </div>
                    <Badge tone={h.today_done ? 'green' : 'pink'}>
                      <Flame className="h-3 w-3" />
                      {h.current_streak}d
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
