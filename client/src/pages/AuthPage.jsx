import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, CheckCircle2, Flame, Dumbbell, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Card } from '../components/UI.jsx';

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    gender: 'female',
    height_cm: 165,
    current_weight_kg: 62,
    target_weight_kg: 58,
    goal_direction: 'loss',
    activity_level: 'moderate',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await register({
          ...form,
          height_cm: Number(form.height_cm),
          current_weight_kg: Number(form.current_weight_kg),
          target_weight_kg: Number(form.target_weight_kg),
        });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FDF8F5] via-[#FCECE9] to-[#FDE4EA] dark:from-[#1A1115] dark:via-[#23151B] dark:to-[#2D1B23] flex items-center justify-center p-4 sm:p-8">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-2 items-center">
        {/* Left Hero */}
        <div className="space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-card)]/90 px-4 py-1.5 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
            <span>Baby Pink · Blush · Cream Wellness Hub</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl text-[var(--ink-primary)] leading-tight">
            One calm place for your{' '}
            <span className="text-[var(--pink-rose)] italic">daily rhythm</span> &amp; goals.
          </h1>

          <p className="text-sm sm:text-base text-[var(--ink-muted)] max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Plan your morning and night routines, check off recurring tasks, build lasting habit
            streaks, and log workouts with automatic MET calorie burn—all privately yours.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-lg mx-auto lg:mx-0">
            {[
              { icon: CheckCircle2, title: 'Routines & Recurring Tasks', desc: 'Morning/Night templates & calendars' },
              { icon: Flame, title: 'Habits & Streaks', desc: 'Daily check-ins & 12-week heatmap' },
              { icon: Dumbbell, title: 'MET Workouts & PRs', desc: 'Push/Pull/Legs splits & records' },
              { icon: ShieldCheck, title: 'Private & Isolated', desc: 'JWT auth with strict data isolation' },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="flex items-start gap-3 rounded-2xl bg-[var(--bg-card)]/80 p-3.5 border border-[var(--border-blush)]"
                >
                  <div className="rounded-xl bg-[var(--pink-wash)] p-2 text-[var(--pink-rose)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[var(--ink-primary)]">{feat.title}</p>
                    <p className="text-[11px] text-[var(--ink-muted)]">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Auth Card */}
        <Card className="p-6 sm:p-8 shadow-xl shadow-[#f4a5b8]/15">
          <div className="flex rounded-2xl bg-[var(--bg-blush)] p-1 mb-6 border border-[var(--border-blush)]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-[var(--bg-card)] text-[var(--pink-deep)] shadow-sm'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-[var(--bg-card)] text-[var(--pink-deep)] shadow-sm'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Ananya"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--pink-rose)]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--pink-rose)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--pink-rose)]"
              />
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={form.height_cm}
                    onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none focus:border-[var(--pink-rose)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
                    Current Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={300}
                    value={form.current_weight_kg}
                    onChange={(e) => setForm({ ...form, current_weight_kg: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none focus:border-[var(--pink-rose)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
                    Goal Focus
                  </label>
                  <select
                    value={form.goal_direction}
                    onChange={(e) => setForm({ ...form, goal_direction: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none focus:border-[var(--pink-rose)]"
                  >
                    <option value="loss">Fat Loss</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="gain">Muscle Gain</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
                    Activity Level
                  </label>
                  <select
                    value={form.activity_level}
                    onChange={(e) => setForm({ ...form, activity_level: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none focus:border-[var(--pink-rose)]"
                  >
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Light (1–3d)</option>
                    <option value="moderate">Moderate (3–5d)</option>
                    <option value="very_active">Very Active (6–7d)</option>
                  </select>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-[#e87a96]/25 hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
            >
              <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In to Dayly' : 'Start with Dayly'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
