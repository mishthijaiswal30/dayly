import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Bell, Footprints, HeartPulse, Moon, Plus, Smile, Trash2 } from 'lucide-react';
import { api } from '../utils/api.js';
import { getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState } from '../components/UI.jsx';

export function HealthPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();

  const [form, setForm] = useState({
    date: today,
    sleep_hours: 7.5,
    sleep_quality: 4,
    mood: 4,
    energy: 4,
    steps: 6500,
    bp_systolic: '',
    bp_diastolic: '',
    blood_sugar: '',
    resting_hr: '',
  });

  const [reminderForm, setReminderForm] = useState({
    type: 'supplement',
    title: 'Vitamin D3 + Protein',
    time: '09:00',
  });

  const { data: healthData } = useQuery({
    queryKey: ['health-logs'],
    queryFn: api.getHealthLogs,
  });

  const { data: remindersData } = useQuery({
    queryKey: ['reminders'],
    queryFn: api.getReminders,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['health-logs'] });
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const saveHealthMut = useMutation({
    mutationFn: (payload) => api.upsertHealthLog(payload),
    onSuccess: refresh,
  });

  const addReminderMut = useMutation({
    mutationFn: (payload) => api.createReminder(payload),
    onSuccess: () => {
      setReminderForm((p) => ({ ...p, title: '' }));
      refresh();
    },
  });

  const toggleReminderMut = useMutation({
    mutationFn: ({ id, enabled }) => api.updateReminder(id, { enabled }),
    onSuccess: refresh,
  });

  const deleteReminderMut = useMutation({
    mutationFn: (id) => api.deleteReminder(id),
    onSuccess: refresh,
  });

  const logs = healthData?.health_logs || [];
  const chartData = [...logs].reverse().slice(-14);
  const reminders = remindersData?.reminders || [];

  const handleSaveHealth = (e) => {
    e.preventDefault();
    saveHealthMut.mutate({
      date: form.date,
      sleep_hours: form.sleep_hours !== '' ? Number(form.sleep_hours) : null,
      sleep_quality: Number(form.sleep_quality),
      mood: Number(form.mood),
      energy: Number(form.energy),
      steps: Number(form.steps || 0),
      bp_systolic: form.bp_systolic ? Number(form.bp_systolic) : null,
      bp_diastolic: form.bp_diastolic ? Number(form.bp_diastolic) : null,
      blood_sugar: form.blood_sugar ? Number(form.blood_sugar) : null,
      resting_hr: form.resting_hr ? Number(form.resting_hr) : null,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
          Health Metrics, Sleep &amp; Reminders
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Track sleep, mood &amp; energy (1–5), daily steps, optional vitals, and supplement or medication reminders.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daily Health Check-in */}
        <Card className="p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-[var(--pink-rose)]" />
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Daily Health Log</h2>
          </div>

          <form onSubmit={handleSaveHealth} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">
                  Sleep (hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={24}
                  value={form.sleep_hours}
                  onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">
                  Sleep (1–5)
                </label>
                <select
                  value={form.sleep_quality}
                  onChange={(e) => setForm({ ...form, sleep_quality: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">
                  Mood (1–5)
                </label>
                <select
                  value={form.mood}
                  onChange={(e) => setForm({ ...form, mood: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">
                  Energy (1–5)
                </label>
                <select
                  value={form.energy}
                  onChange={(e) => setForm({ ...form, energy: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--ink-muted)] mb-1">Steps</label>
              <input
                type="number"
                min={0}
                value={form.steps}
                onChange={(e) => setForm({ ...form, steps: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
              />
            </div>

            <div className="pt-1 border-t border-[var(--border-blush)]">
              <p className="font-semibold text-[var(--ink-muted)] mb-2">Optional Vitals</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="BP Systolic"
                  value={form.bp_systolic}
                  onChange={(e) => setForm({ ...form, bp_systolic: e.target.value })}
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                />
                <input
                  type="number"
                  placeholder="BP Diastolic"
                  value={form.bp_diastolic}
                  onChange={(e) => setForm({ ...form, bp_diastolic: e.target.value })}
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                />
                <input
                  type="number"
                  placeholder="Blood Sugar (mg/dL)"
                  value={form.blood_sugar}
                  onChange={(e) => setForm({ ...form, blood_sugar: e.target.value })}
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                />
                <input
                  type="number"
                  placeholder="Resting HR (bpm)"
                  value={form.resting_hr}
                  onChange={(e) => setForm({ ...form, resting_hr: e.target.value })}
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] py-2.5 font-semibold text-white cursor-pointer"
            >
              Save Daily Health Check-in
            </button>
          </form>
        </Card>

        {/* Sleep Chart + History */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Moon className="h-4 w-4 text-[var(--pink-rose)]" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">Sleep &amp; Energy Trend</h2>
            </div>
            {chartData.length === 0 ? (
              <EmptyState
                icon={Moon}
                title="No health logs yet"
                description="Log today's sleep, mood, energy, and steps on the left to visualize your trend."
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-blush)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-blush)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sleep_hours"
                      name="Sleep (hrs)"
                      stroke="#E87A96"
                      fill="#FCECE9"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Recent Check-ins</h2>
            {logs.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">No check-ins recorded yet.</p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {logs.slice(0, 6).map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl bg-[var(--bg-blush)]/60 p-3 border border-[var(--border-blush)] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-[var(--ink-primary)]">{h.date}</strong>
                      <Badge tone="pink">
                        <Footprints className="h-3 w-3" />
                        {h.steps?.toLocaleString()} steps
                      </Badge>
                    </div>
                    <p className="text-[var(--ink-muted)]">
                      Sleep: {h.sleep_hours ?? '—'}h · Mood: {h.mood ?? '—'}/5 · Energy:{' '}
                      {h.energy ?? '—'}/5
                    </p>
                    {(h.bp_systolic || h.resting_hr || h.blood_sugar) && (
                      <p className="text-[11px] text-[var(--ink-subtle)]">
                        {h.bp_systolic ? `BP ${h.bp_systolic}/${h.bp_diastolic || '—'} · ` : ''}
                        {h.resting_hr ? `HR ${h.resting_hr} bpm · ` : ''}
                        {h.blood_sugar ? `Sugar ${h.blood_sugar} mg/dL` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Supplement & Wellness Reminders */}
      <Card blush className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[var(--pink-rose)]" />
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Supplement, Medication &amp; Wellness Reminders
          </h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reminderForm.title.trim()) return;
            addReminderMut.mutate(reminderForm);
          }}
          className="grid gap-2.5 sm:grid-cols-4"
        >
          <select
            value={reminderForm.type}
            onChange={(e) => setReminderForm({ ...reminderForm, type: e.target.value })}
            className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs"
          >
            <option value="supplement">Supplement / Meds</option>
            <option value="water">Water</option>
            <option value="meal">Meal</option>
            <option value="workout">Workout</option>
            <option value="weight">Weight Log</option>
            <option value="task">Task</option>
            <option value="review">Weekly Review</option>
          </select>
          <input
            type="text"
            required
            placeholder="Reminder label (e.g., Omega-3 after lunch)"
            value={reminderForm.title}
            onChange={(e) => setReminderForm({ ...reminderForm, title: e.target.value })}
            className="sm:col-span-2 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={reminderForm.time}
              onChange={(e) => setReminderForm({ ...reminderForm, time: e.target.value })}
              className="flex-1 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </form>

        {reminders.length > 0 && (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 border border-[var(--border-blush)] text-xs"
              >
                <div>
                  <p className="font-bold text-[var(--ink-primary)]">
                    {r.title || r.type} · {r.time}
                  </p>
                  <p className="text-[11px] capitalize text-[var(--ink-muted)]">{r.type}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReminderMut.mutate({ id: r.id, enabled: !r.enabled })}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                      r.enabled
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-[var(--bg-blush)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {r.enabled ? 'On' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReminderMut.mutate(r.id)}
                    className="text-[var(--ink-subtle)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
