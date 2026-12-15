import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Flame, Plus, Trash2, Trophy } from 'lucide-react';
import { api } from '../utils/api.js';
import { getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState } from '../components/UI.jsx';

export function HabitsPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();
  const [name, setName] = useState('');
  const [targetPerDay, setTargetPerDay] = useState(1);
  const [unit, setUnit] = useState('check-in');

  const { data } = useQuery({
    queryKey: ['habits', today],
    queryFn: () => api.getHabits(today),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['habits'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createMut = useMutation({
    mutationFn: (payload) => api.createHabit(payload),
    onSuccess: () => {
      setName('');
      setTargetPerDay(1);
      setUnit('check-in');
      refresh();
    },
  });

  const checkMut = useMutation({
    mutationFn: (id) => api.checkHabit(id, { date: today }),
    onSuccess: refresh,
  });

  const deleteMut = useMutation({
    mutationFn: (id) => api.deleteHabit(id),
    onSuccess: refresh,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMut.mutate({
      name: name.trim(),
      target_per_day: Number(targetPerDay) || 1,
      unit: unit.trim() || 'check-in',
    });
  };

  const habits = data?.habits || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
          Habits &amp; Consistency Heatmap
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Daily check-ins, automatic streak counters, and your 12-week consistency calendar.
        </p>
      </div>

      {/* Add Habit Bar */}
      <Card className="p-4">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="New habit (e.g., Drink 3L water, Sleep by 11 PM)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--pink-rose)]"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={20}
              value={targetPerDay}
              onChange={(e) => setTargetPerDay(e.target.value)}
              title="Target per day"
              className="w-20 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2.5 text-sm outline-none"
            />
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="unit"
              className="flex-1 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2.5 text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={createMut.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Habit</span>
          </button>
        </form>
      </Card>

      {habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="Start your first daily streak"
          description="Add a simple habit above—every tap lights up your baby pink consistency heatmap."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {habits.map((habit) => (
            <Card key={habit.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[var(--ink-primary)]">{habit.name}</h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Today: {habit.today_count} / {habit.target_per_day} {habit.unit}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => checkMut.mutate(habit.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      habit.today_done
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-[var(--pink-wash)] text-[var(--pink-deep)] hover:bg-[var(--pink-rose)] hover:text-white'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{habit.today_done ? 'Done' : 'Check in'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMut.mutate(habit.id)}
                    className="rounded-xl p-2 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge tone="pink">
                  <Flame className="h-3 w-3" />
                  Current streak: {habit.current_streak} days
                </Badge>
                <Badge tone="cream">
                  <Trophy className="h-3 w-3 text-amber-500" />
                  Best: {habit.best_streak} days
                </Badge>
                <Badge tone="green">Total: {habit.total_completions}</Badge>
              </div>

              {/* 12-week Consistency Heatmap */}
              <div>
                <p className="text-[11px] font-semibold text-[var(--ink-muted)] mb-2">
                  12-Week Consistency Heatmap
                </p>
                <div className="grid grid-cols-14 gap-1.5">
                  {habit.heatmap.map((cell) => (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${cell.done ? 'Completed' : `${cell.count}/${habit.target_per_day}`}`}
                      className={`h-3.5 w-full rounded-[4px] border transition ${
                        cell.done
                          ? 'bg-[#E87A96] border-[#D45B7A]'
                          : cell.count > 0
                          ? 'bg-[#F4A5B8]/60 border-[#F4A5B8]'
                          : 'bg-[var(--bg-blush)]/60 border-[var(--border-blush)]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
