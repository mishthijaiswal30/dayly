import { useEffect, useState } from 'react';
import { Check, Save, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatHeight, formatWeight } from '../utils/units.js';
import { Badge, Card, WellnessDisclaimer } from '../components/UI.jsx';

export function SettingsPage() {
  const { user, targets, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: '',
    dob: '',
    gender: 'female',
    height_cm: 165,
    current_weight_kg: 65,
    target_weight_kg: 60,
    goal_direction: 'maintenance',
    weekly_rate_kg: 0.4,
    activity_level: 'moderate',
    diet_type: 'omnivore',
    allergiesText: '',
    protein_target_override: '',
    weight_unit: 'kg',
    height_unit: 'cm',
    timezone: 'UTC',
    theme: 'light',
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      dob: user.dob ? String(user.dob).slice(0, 10) : '',
      gender: user.gender || 'female',
      height_cm: user.height_cm ?? 165,
      current_weight_kg: user.current_weight_kg ?? 65,
      target_weight_kg: user.target_weight_kg ?? 60,
      goal_direction: user.goal_direction || 'maintenance',
      weekly_rate_kg: user.weekly_rate_kg ?? 0.4,
      activity_level: user.activity_level || 'moderate',
      diet_type: user.diet_type || 'omnivore',
      allergiesText: Array.isArray(user.allergies) ? user.allergies.join(', ') : '',
      protein_target_override:
        user.protein_target_override !== null && user.protein_target_override !== undefined
          ? String(user.protein_target_override)
          : '',
      weight_unit: user.units?.weight || 'kg',
      height_unit: user.units?.height || 'cm',
      timezone: user.timezone || 'UTC',
      theme: user.theme || 'light',
    });
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      await updateProfile({
        name: form.name.trim(),
        dob: form.dob ? form.dob : null,
        gender: form.gender,
        height_cm: Number(form.height_cm),
        current_weight_kg: Number(form.current_weight_kg),
        target_weight_kg: Number(form.target_weight_kg),
        goal_direction: form.goal_direction,
        weekly_rate_kg: Number(form.weekly_rate_kg),
        activity_level: form.activity_level,
        diet_type: form.diet_type,
        allergies: form.allergiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        protein_target_override: form.protein_target_override
          ? Number(form.protein_target_override)
          : null,
        units: {
          weight: form.weight_unit,
          height: form.height_unit,
        },
        timezone: form.timezone,
        theme: form.theme,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
          Profile, Targets &amp; Preferences
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Body metrics, dietary preferences, unit display, and personalized daily targets.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Gender (for Mifflin-St Jeor BMR)
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Height (cm) — Display: {formatHeight(form.height_cm, form.height_unit)}
                </label>
                <input
                  type="number"
                  min={50}
                  max={300}
                  value={form.height_cm}
                  onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Current Weight (kg) — Display:{' '}
                  {formatWeight(form.current_weight_kg, form.weight_unit)}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={20}
                  max={400}
                  value={form.current_weight_kg}
                  onChange={(e) => setForm({ ...form, current_weight_kg: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Target Weight (kg) — Display:{' '}
                  {formatWeight(form.target_weight_kg, form.weight_unit)}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={20}
                  max={400}
                  value={form.target_weight_kg}
                  onChange={(e) => setForm({ ...form, target_weight_kg: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Goal Direction
                </label>
                <select
                  value={form.goal_direction}
                  onChange={(e) => setForm({ ...form, goal_direction: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                >
                  <option value="loss">Weight Loss</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="gain">Muscle Gain</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Weekly Rate (kg/week)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={3}
                  value={form.weekly_rate_kg}
                  onChange={(e) => setForm({ ...form, weekly_rate_kg: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Activity Level
                </label>
                <select
                  value={form.activity_level}
                  onChange={(e) => setForm({ ...form, activity_level: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                >
                  <option value="sedentary">Sedentary (1.2×)</option>
                  <option value="light">Light 1–3 days/wk (1.375×)</option>
                  <option value="moderate">Moderate 3–5 days/wk (1.55×)</option>
                  <option value="very_active">Very Active 6–7 days/wk (1.725×)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Manual Protein Target Override (g/day, optional)
                </label>
                <input
                  type="number"
                  min={20}
                  max={400}
                  placeholder={`Suggested: ${targets?.protein?.suggestedGrams ?? '—'} g`}
                  value={form.protein_target_override}
                  onChange={(e) => setForm({ ...form, protein_target_override: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Diet Type
                </label>
                <select
                  value={form.diet_type}
                  onChange={(e) => setForm({ ...form, diet_type: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                >
                  <option value="omnivore">Omnivore</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                  <option value="vegan">Vegan</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Allergies (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g., peanuts, lactose"
                  value={form.allergiesText}
                  onChange={(e) => setForm({ ...form, allergiesText: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Units
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={form.weight_unit}
                    onChange={(e) => setForm({ ...form, weight_unit: e.target.value })}
                    className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm"
                  >
                    <option value="kg">kg</option>
                    <option value="lb">lb</option>
                  </select>
                  <select
                    value={form.height_unit}
                    onChange={(e) => setForm({ ...form, height_unit: e.target.value })}
                    className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm"
                  >
                    <option value="cm">cm</option>
                    <option value="ft">ft/in</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Timezone &amp; Theme
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm"
                  />
                  <select
                    value={form.theme}
                    onChange={(e) => setForm({ ...form, theme: e.target.value })}
                    className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm"
                  >
                    <option value="light">Blush Cream</option>
                    <option value="dark">Velvet Dark</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs text-rose-700 border border-rose-200">
                {error}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-5 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Profile & Recalculate'}</span>
              </button>
              {saved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <Check className="h-4 w-4" />
                  Saved &amp; targets updated!
                </span>
              )}
            </div>
          </form>
        </Card>

        {/* Live Calculated Targets */}
        <Card blush className="p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--pink-rose)]" />
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              Derived Daily Targets (`/me/targets`)
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between rounded-xl bg-[var(--bg-card)] p-3 border border-[var(--border-blush)]">
              <span className="text-[var(--ink-muted)]">BMI ({targets?.bmi_category})</span>
              <strong className="text-[var(--ink-primary)]">{targets?.bmi ?? '—'}</strong>
            </div>
            <div className="flex justify-between rounded-xl bg-[var(--bg-card)] p-3 border border-[var(--border-blush)]">
              <span className="text-[var(--ink-muted)]">BMR (Mifflin-St Jeor)</span>
              <strong className="text-[var(--ink-primary)]">{targets?.bmr ?? '—'} kcal</strong>
            </div>
            <div className="flex justify-between rounded-xl bg-[var(--bg-card)] p-3 border border-[var(--border-blush)]">
              <span className="text-[var(--ink-muted)]">TDEE</span>
              <strong className="text-[var(--ink-primary)]">{targets?.tdee ?? '—'} kcal</strong>
            </div>
            <div className="flex justify-between rounded-xl bg-[var(--bg-card)] p-3 border border-[var(--border-blush)]">
              <span className="text-[var(--ink-muted)]">Daily Calorie Target</span>
              <strong className="text-[var(--pink-deep)]">{targets?.calories ?? '—'} kcal</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-card)] p-3 border border-[var(--border-blush)] space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Protein Target</span>
                <strong className="text-[var(--pink-deep)]">
                  {targets?.protein?.effectiveGrams ?? '—'} g/day
                </strong>
              </div>
              <p className="text-[11px] text-[var(--ink-subtle)]">
                Suggested range: {targets?.protein?.minGrams ?? 0}–{targets?.protein?.maxGrams ?? 0} g
                {targets?.protein?.isOverride && (
                  <Badge tone="pink" className="ml-1.5">
                    Custom override
                  </Badge>
                )}
              </p>
            </div>
            <div className="flex justify-between rounded-xl bg-[var(--bg-card)] p-3 border border-[var(--border-blush)]">
              <span className="text-[var(--ink-muted)]">Carbs / Fat</span>
              <strong className="text-[var(--ink-primary)]">
                {targets?.macros?.carbs_g ?? 0}g / {targets?.macros?.fat_g ?? 0}g
              </strong>
            </div>
          </div>
        </Card>
      </div>

      <WellnessDisclaimer
        safeRateWarning={targets?.safe_rate_warning}
        warningMessage={targets?.warning_message}
      />
    </div>
  );
}
