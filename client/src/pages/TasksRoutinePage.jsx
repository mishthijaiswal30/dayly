import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Circle,
  List,
  Plus,
  Repeat,
  SkipForward,
  Sun,
  Moon,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { addDaysLocal, getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState } from '../components/UI.jsx';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function TasksRoutinePage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewMode, setViewMode] = useState('daily'); // daily | weekly | templates
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [newTask, setNewTask] = useState({
    title: '',
    category: 'personal',
    priority: 'medium',
    date: today,
    time: '',
    is_recurring: false,
    frequency: 'daily',
    days_of_week: [1, 3, 5],
  });

  const [newRoutine, setNewRoutine] = useState({
    name: '',
    time_of_day: 'morning',
    category: 'health',
    itemsText: '',
  });

  const weekFrom = addDaysLocal(selectedDate, -3);
  const weekTo = addDaysLocal(selectedDate, 3);

  const { data: tasksData } = useQuery({
    queryKey: ['tasks', viewMode, selectedDate, weekFrom, weekTo],
    queryFn: () =>
      viewMode === 'weekly'
        ? api.getTasks({ from: weekFrom, to: weekTo })
        : api.getTasks({ date: selectedDate }),
  });

  const { data: routinesData } = useQuery({
    queryKey: ['routines'],
    queryFn: api.getRoutines,
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['routines'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createTaskMut = useMutation({
    mutationFn: (payload) => api.createTask(payload),
    onSuccess: () => {
      setNewTask((prev) => ({ ...prev, title: '', time: '' }));
      refreshAll();
    },
  });

  const completeTaskMut = useMutation({
    mutationFn: ({ id, date, completed }) => api.completeTask(id, { date, completed }),
    onSuccess: refreshAll,
  });

  const updateTaskMut = useMutation({
    mutationFn: ({ id, payload }) => api.updateTask(id, payload),
    onSuccess: refreshAll,
  });

  const deleteTaskMut = useMutation({
    mutationFn: (id) => api.deleteTask(id),
    onSuccess: refreshAll,
  });

  const createRoutineMut = useMutation({
    mutationFn: (payload) => api.createRoutine(payload),
    onSuccess: () => {
      setNewRoutine({ name: '', time_of_day: 'morning', category: 'health', itemsText: '' });
      refreshAll();
    },
  });

  const applyRoutineMut = useMutation({
    mutationFn: (id) => api.applyRoutine(id, selectedDate),
    onSuccess: refreshAll,
  });

  const deleteRoutineMut = useMutation({
    mutationFn: (id) => api.deleteRoutine(id),
    onSuccess: refreshAll,
  });

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    createTaskMut.mutate({
      title: newTask.title.trim(),
      category: newTask.category,
      priority: newTask.priority,
      date: newTask.date || selectedDate,
      time: newTask.time,
      is_recurring: newTask.is_recurring,
      recurrence_rule: newTask.is_recurring
        ? {
            frequency: newTask.frequency,
            days_of_week: newTask.frequency === 'custom' ? newTask.days_of_week : undefined,
          }
        : undefined,
    });
  };

  const handleCreateRoutine = (e) => {
    e.preventDefault();
    if (!newRoutine.name.trim()) return;
    const items = newRoutine.itemsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title, idx) => ({ title, order: idx + 1 }));

    createRoutineMut.mutate({
      name: newRoutine.name.trim(),
      time_of_day: newRoutine.time_of_day,
      category: newRoutine.category,
      items,
    });
  };

  const toggleDayOfWeek = (dayIdx) => {
    setNewTask((prev) => {
      const exists = prev.days_of_week.includes(dayIdx);
      return {
        ...prev,
        days_of_week: exists
          ? prev.days_of_week.filter((d) => d !== dayIdx)
          : [...prev.days_of_week, dayIdx].sort(),
      };
    });
  };

  const tasks = (tasksData?.tasks || []).filter(
    (t) => categoryFilter === 'all' || t.category === categoryFilter
  );
  const routines = routinesData?.routines || [];

  const weekDates = Array.from({ length: 7 }, (_, i) => addDaysLocal(weekFrom, i));

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            Tasks &amp; Routine Templates
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Categorized tasks, recurring schedules, and reusable Morning/Night checklists.
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-[var(--bg-blush)] p-1 border border-[var(--border-blush)] self-start">
          {[
            { id: 'daily', label: 'Daily List', icon: List },
            { id: 'weekly', label: 'Weekly View', icon: Calendar },
            { id: 'templates', label: 'Routine Templates', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-[var(--bg-card)] text-[var(--pink-deep)] shadow-sm'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {viewMode !== 'templates' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Task Builder Form */}
          <Card className="p-5 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Create Task</h2>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 20 min stretch or Study React"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none focus:border-[var(--pink-rose)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Category
                  </label>
                  <select
                    value={newTask.category}
                    onChange={(e) => setNewTask({ ...newTask, category: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  >
                    <option value="health">Health</option>
                    <option value="work">Work</option>
                    <option value="study">Study</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={newTask.date}
                    onChange={(e) => setNewTask({ ...newTask, date: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Time (optional)
                  </label>
                  <input
                    type="time"
                    value={newTask.time}
                    onChange={(e) => setNewTask({ ...newTask, time: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newTask.is_recurring}
                  onChange={(e) => setNewTask({ ...newTask, is_recurring: e.target.checked })}
                  className="accent-[var(--pink-rose)] h-4 w-4 rounded"
                />
                <Repeat className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
                <span>Recurring schedule</span>
              </label>

              {newTask.is_recurring && (
                <div className="rounded-xl bg-[var(--bg-blush)]/70 p-3 space-y-2.5 border border-[var(--border-blush)]">
                  <select
                    value={newTask.frequency}
                    onChange={(e) => setNewTask({ ...newTask, frequency: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium"
                  >
                    <option value="daily">Every day</option>
                    <option value="weekly">Weekly (same weekday)</option>
                    <option value="custom">Custom weekdays</option>
                  </select>

                  {newTask.frequency === 'custom' && (
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day, idx) => {
                        const active = newTask.days_of_week.includes(idx);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDayOfWeek(idx)}
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                              active
                                ? 'bg-[var(--pink-rose)] text-white'
                                : 'bg-[var(--bg-card)] text-[var(--ink-muted)] border border-[var(--border-blush)]'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={createTaskMut.isPending}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Save Task</span>
              </button>
            </form>
          </Card>

          {/* Task List / Weekly Calendar */}
          <div className="lg:col-span-2 space-y-4">
            <Card blush className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold outline-none"
                />
                {tasksData?.summary && viewMode === 'daily' && (
                  <Badge tone="pink">
                    {tasksData.summary.completion_pct}% done ({tasksData.summary.completed}/
                    {tasksData.summary.total})
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['all', 'health', 'work', 'study', 'personal'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-[var(--pink-rose)] text-white'
                        : 'bg-[var(--bg-card)] text-[var(--ink-muted)] border border-[var(--border-blush)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </Card>

            {viewMode === 'daily' ? (
              <Card className="p-5 space-y-2.5">
                {tasks.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title={`No tasks scheduled for ${selectedDate}`}
                    description="Create a task on the left or switch to Routine Templates to apply your Morning/Night list."
                  />
                ) : (
                  tasks.map((task) => {
                    const done = task.status === 'completed';
                    const skipped = task.status === 'skipped';
                    return (
                      <div
                        key={`${task.id}-${task.instance_date || task.date}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)]/60 p-3.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            completeTaskMut.mutate({
                              id: task.id,
                              date: selectedDate,
                              completed: !done,
                            })
                          }
                          className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                          ) : (
                            <Circle className="h-5 w-5 shrink-0 text-[var(--pink-rose)]" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium truncate ${
                                done || skipped
                                  ? 'line-through text-[var(--ink-muted)]'
                                  : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                              <span className="capitalize">{task.category}</span>
                              {task.time && <span>· {task.time}</span>}
                              {task.is_recurring && (
                                <span className="inline-flex items-center gap-1 text-[var(--pink-deep)]">
                                  · <Repeat className="h-3 w-3" /> {task.recurrence_rule?.frequency}
                                </span>
                              )}
                              {skipped && <span className="text-amber-600">· Skipped</span>}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5">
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
                          {!task.is_recurring && !done && (
                            <button
                              type="button"
                              title="Reschedule to tomorrow"
                              onClick={() =>
                                updateTaskMut.mutate({
                                  id: task.id,
                                  payload: {
                                    date: addDaysLocal(selectedDate, 1),
                                    status: 'pending',
                                  },
                                })
                              }
                              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--pink-wash)] hover:text-[var(--pink-deep)] cursor-pointer"
                            >
                              <SkipForward className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete task"
                            onClick={() => deleteTaskMut.mutate(task.id)}
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {weekDates.map((d) => {
                  const dayItems = tasks.filter((t) => (t.instance_date || t.date) === d);
                  return (
                    <Card key={d} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between border-b border-[var(--border-blush)] pb-2">
                        <span className="text-xs font-bold text-[var(--ink-primary)]">
                          {d} {d === today ? '(Today)' : ''}
                        </span>
                        <Badge tone="pink">{dayItems.length}</Badge>
                      </div>
                      {dayItems.length === 0 ? (
                        <p className="text-xs text-[var(--ink-subtle)]">Clear day</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {dayItems.map((item) => (
                            <li
                              key={`${item.id}-${d}`}
                              className="flex items-center justify-between text-xs"
                            >
                              <span
                                className={
                                  item.status === 'completed'
                                    ? 'line-through text-[var(--ink-muted)]'
                                    : 'text-[var(--ink-primary)]'
                                }
                              >
                                • {item.title}
                              </span>
                              <span className="text-[10px] capitalize text-[var(--ink-subtle)]">
                                {item.category}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Routine Templates Manager */
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">New Routine Template</h2>
            <form onSubmit={handleCreateRoutine} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Template Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Sunday Reset Routine"
                  value={newRoutine.name}
                  onChange={(e) => setNewRoutine({ ...newRoutine, name: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Time of Day
                  </label>
                  <select
                    value={newRoutine.time_of_day}
                    onChange={(e) => setNewRoutine({ ...newRoutine, time_of_day: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="night">Night</option>
                    <option value="anytime">Anytime</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Category
                  </label>
                  <select
                    value={newRoutine.category}
                    onChange={(e) => setNewRoutine({ ...newRoutine, category: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  >
                    <option value="health">Health</option>
                    <option value="personal">Personal</option>
                    <option value="work">Work</option>
                    <option value="study">Study</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Checklist Items (one per line)
                </label>
                <textarea
                  rows={4}
                  placeholder={'Hydrate 500 ml\n10 min mobility\nPlan top 3 tasks'}
                  value={newRoutine.itemsText}
                  onChange={(e) => setNewRoutine({ ...newRoutine, itemsText: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save Routine Template
              </button>
            </form>
          </Card>

          <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
            {routines.map((rt) => (
              <Card key={rt.id} className="p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {rt.time_of_day === 'night' ? (
                        <Moon className="h-4 w-4 text-[var(--pink-rose)]" />
                      ) : (
                        <Sun className="h-4 w-4 text-[var(--pink-rose)]" />
                      )}
                      <h3 className="text-sm font-bold text-[var(--ink-primary)]">{rt.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRoutineMut.mutate(rt.id)}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <ol className="mt-3 space-y-1.5 text-xs text-[var(--ink-muted)] list-decimal list-inside">
                    {rt.items.map((item) => (
                      <li key={item.id}>{item.title}</li>
                    ))}
                  </ol>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    applyRoutineMut.mutate(rt.id);
                    setViewMode('daily');
                  }}
                  className="w-full rounded-xl bg-[var(--pink-wash)] px-3 py-2 text-xs font-semibold text-[var(--pink-deep)] hover:bg-[var(--pink-baby)] hover:text-white transition cursor-pointer"
                >
                  Apply to {selectedDate}
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
