import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Camera, Plus, Ruler, Scale, Trash2 } from 'lucide-react';
import { api, fetchProtectedImageUrl } from '../utils/api.js';
import { formatWeight, getLocalDateString } from '../utils/units.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Card, EmptyState, WellnessDisclaimer } from '../components/UI.jsx';

function PrivatePhotoCard({ photo, onDelete }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    fetchProtectedImageUrl(photo.image_url)
      .then((url) => {
        objectUrl = url;
        if (active) setSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photo.image_url]);

  return (
    <div className="rounded-2xl border border-[var(--border-blush)] bg-[var(--bg-cream)] overflow-hidden">
      <div className="aspect-square bg-[var(--bg-blush)] flex items-center justify-center">
        {src ? (
          <img src={src} alt={photo.caption || photo.date} className="h-full w-full object-cover" />
        ) : (
          <span className="text-xs text-[var(--ink-muted)]">Loading private photo...</span>
        )}
      </div>
      <div className="p-2.5 flex items-center justify-between text-xs">
        <div>
          <p className="font-semibold text-[var(--ink-primary)]">{photo.date}</p>
          {photo.caption && <p className="text-[11px] text-[var(--ink-muted)]">{photo.caption}</p>}
        </div>
        <button
          type="button"
          onClick={() => onDelete(photo.id)}
          className="rounded-lg p-1 text-[var(--ink-muted)] hover:text-rose-600 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function WeightBodyPage() {
  const queryClient = useQueryClient();
  const { user, refreshProfile } = useAuth();
  const today = getLocalDateString();

  const [weightForm, setWeightForm] = useState({
    date: today,
    weight_kg: user?.current_weight_kg || 65,
    body_fat_pct: '',
    notes: '',
  });

  const [measForm, setMeasForm] = useState({
    date: today,
    waist: '',
    chest: '',
    hips: '',
    arms: '',
    thighs: '',
  });

  const [photoCaption, setPhotoCaption] = useState('');

  const { data: weightData } = useQuery({
    queryKey: ['weight'],
    queryFn: () => api.getWeightLogs({}),
  });

  const { data: measData } = useQuery({
    queryKey: ['measurements'],
    queryFn: api.getMeasurements,
  });

  const { data: photosData } = useQuery({
    queryKey: ['progress-photos'],
    queryFn: api.getProgressPhotos,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['weight'] });
    queryClient.invalidateQueries({ queryKey: ['measurements'] });
    queryClient.invalidateQueries({ queryKey: ['progress-photos'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['goals'] });
    refreshProfile();
  };

  const logWeightMut = useMutation({
    mutationFn: (payload) => api.createWeightLog(payload),
    onSuccess: () => {
      setWeightForm((p) => ({ ...p, notes: '' }));
      refresh();
    },
  });

  const deleteWeightMut = useMutation({
    mutationFn: (id) => api.deleteWeightLog(id),
    onSuccess: refresh,
  });

  const addMeasMut = useMutation({
    mutationFn: (payload) => api.createMeasurement(payload),
    onSuccess: () => {
      setMeasForm({ date: today, waist: '', chest: '', hips: '', arms: '', thighs: '' });
      refresh();
    },
  });

  const uploadPhotoMut = useMutation({
    mutationFn: (payload) => api.uploadProgressPhoto(payload),
    onSuccess: () => {
      setPhotoCaption('');
      refresh();
    },
  });

  const deletePhotoMut = useMutation({
    mutationFn: (id) => api.deleteProgressPhoto(id),
    onSuccess: refresh,
  });

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        uploadPhotoMut.mutate({
          date: today,
          caption: photoCaption,
          data_url: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const chartSeries = weightData?.chart_series || [];
  const logs = weightData?.logs || [];
  const projection = weightData?.projection || {};
  const measurements = measData?.measurements || [];
  const photos = photosData?.photos || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
          Weight, Moving Average &amp; Body Metrics
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Smooth daily water fluctuations with a 7-day moving average, projected goal date, measurements, and private progress photos.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Latest Weight</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
            {formatWeight(weightData?.latest_weight_kg, user?.units?.weight)}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Target: {formatWeight(weightData?.target_weight_kg, user?.units?.weight)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">BMI</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
            {weightData?.bmi ?? '—'}
          </p>
          <Badge tone="pink" className="mt-1">
            {weightData?.bmi_category || '—'}
          </Badge>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Weekly Trend</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
            {projection.weekly_trend_kg ? `${projection.weekly_trend_kg} kg/wk` : '—'}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">7-day smoothed slope</p>
        </Card>
        <Card blush className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Projected Goal Date</p>
          <p className="mt-1 text-xl font-bold text-[var(--pink-deep)]">
            {projection.projected_goal_date || 'Log 2+ weeks'}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)] capitalize">
            {projection.status?.replace(/_/g, ' ') || 'Estimating'}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Log Weight Form */}
        <Card className="p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Log Weight</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              logWeightMut.mutate({
                date: weightForm.date,
                weight_kg: Number(weightForm.weight_kg),
                body_fat_pct: weightForm.body_fat_pct ? Number(weightForm.body_fat_pct) : null,
                notes: weightForm.notes,
              });
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={weightForm.date}
                onChange={(e) => setWeightForm({ ...weightForm, date: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.1"
                required
                placeholder="Weight (kg)"
                value={weightForm.weight_kg}
                onChange={(e) => setWeightForm({ ...weightForm, weight_kg: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
              />
            </div>
            <input
              type="number"
              step="0.1"
              placeholder="Body fat % (optional)"
              value={weightForm.body_fat_pct}
              onChange={(e) => setWeightForm({ ...weightForm, body_fat_pct: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Notes (optional)"
              value={weightForm.notes}
              onChange={(e) => setWeightForm({ ...weightForm, notes: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Save Weight Log</span>
            </button>
          </form>

          {logs.length > 0 && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pt-2 border-t border-[var(--border-blush)]">
              {logs.slice(0, 10).map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between text-xs py-1 text-[var(--ink-muted)]"
                >
                  <span>
                    {l.date}: <strong className="text-[var(--ink-primary)]">{l.weight_kg} kg</strong>{' '}
                    (7d avg: {l.moving_avg_7d} kg)
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteWeightMut.mutate(l.id)}
                    className="text-[var(--ink-subtle)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Weight Trend Chart */}
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-bold text-[var(--ink-primary)] mb-1">
            Weight Trend &amp; 7-Day Moving Average
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mb-4">
            Dashed line shows daily scale weight; solid rose line shows the 7-day moving average.
          </p>
          {chartSeries.length === 0 ? (
            <EmptyState
              icon={Scale}
              title="No weight entries yet"
              description="Log your first scale weight on the left to start your 7-day smoothed trend."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-blush)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-blush)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="weight_kg"
                    name="Daily Weight (kg)"
                    stroke="#F4A5B8"
                    strokeDasharray="4 4"
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="moving_avg_7d"
                    name="7-Day Moving Avg (kg)"
                    stroke="#D45B7A"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Body Measurements & Private Photos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-[var(--pink-rose)]" />
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Body Measurements (cm)</h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMeasMut.mutate({
                date: measForm.date,
                waist: measForm.waist ? Number(measForm.waist) : null,
                chest: measForm.chest ? Number(measForm.chest) : null,
                hips: measForm.hips ? Number(measForm.hips) : null,
                arms: measForm.arms ? Number(measForm.arms) : null,
                thighs: measForm.thighs ? Number(measForm.thighs) : null,
              });
            }}
            className="grid grid-cols-3 gap-2 text-xs"
          >
            <input
              type="date"
              value={measForm.date}
              onChange={(e) => setMeasForm({ ...measForm, date: e.target.value })}
              className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
            />
            {['waist', 'chest', 'hips', 'arms', 'thighs'].map((field) => (
              <input
                key={field}
                type="number"
                step="0.1"
                placeholder={`${field} (cm)`}
                value={measForm[field]}
                onChange={(e) => setMeasForm({ ...measForm, [field]: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-2"
              />
            ))}
            <button
              type="submit"
              className="col-span-3 rounded-xl bg-[var(--pink-wash)] py-2 font-semibold text-[var(--pink-deep)] hover:bg-[var(--pink-rose)] hover:text-white transition cursor-pointer"
            >
              Save Measurements
            </button>
          </form>

          {measurements.length > 0 && (
            <div className="space-y-1.5 text-xs">
              {measurements.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-[var(--bg-blush)]/50 px-3 py-2 border border-[var(--border-blush)] flex flex-wrap gap-3"
                >
                  <strong>{m.date}</strong>
                  {m.waist && <span>Waist: {m.waist}</span>}
                  {m.chest && <span>Chest: {m.chest}</span>}
                  {m.hips && <span>Hips: {m.hips}</span>}
                  {m.arms && <span>Arms: {m.arms}</span>}
                  {m.thighs && <span>Thighs: {m.thighs}</span>}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[var(--pink-rose)]" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Private Progress Photos
              </h2>
            </div>
            <Badge tone="green">Auth-protected</Badge>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            Stored privately outside public web paths—accessible only with your authenticated session.
          </p>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Optional caption..."
              value={photoCaption}
              onChange={(e) => setPhotoCaption(e.target.value)}
              className="flex-1 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
            />
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2 text-xs font-semibold text-white cursor-pointer">
              <Plus className="h-3.5 w-3.5" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </label>
          </div>

          {photos.length === 0 ? (
            <EmptyState
              icon={Camera}
              title="No private photos yet"
              description="Upload an optional progress photo—it stays completely private to your account."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((p) => (
                <PrivatePhotoCard
                  key={p.id}
                  photo={p}
                  onDelete={(id) => deletePhotoMut.mutate(id)}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <WellnessDisclaimer
        safeRateWarning={projection.safe_rate_warning}
        warningMessage={
          projection.safe_rate_warning
            ? 'Your recent weight-loss pace exceeds 1 kg/week. Consider a steadier pace and consult a doctor or dietitian.'
            : null
        }
      />
    </div>
  );
}
