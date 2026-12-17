import { useState } from 'react';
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
  Legend,
} from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { api, downloadProtectedFile } from '../utils/api.js';
import { getLocalDateString } from '../utils/units.js';
import { Badge, Card, WellnessDisclaimer } from '../components/UI.jsx';

export function ReportsPage() {
  const today = getLocalDateString();
  const [period, setPeriod] = useState('weekly'); // weekly | monthly

  const { data } = useQuery({
    queryKey: ['reports', period, today],
    queryFn: () =>
      period === 'monthly' ? api.getMonthlyReport(today) : api.getWeeklyReport(today),
  });

  const report = data?.report;
  const summary = report?.summary || {};
  const series = report?.daily_series || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            Analytics &amp; Export Reports
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Review calories in vs. out, weight trend, sleep, task rate, and download PDF, CSV, or full JSON exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-2xl bg-[var(--bg-blush)] p-1 border border-[var(--border-blush)]">
            {['weekly', 'monthly'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  period === p
                    ? 'bg-[var(--bg-card)] text-[var(--pink-deep)] shadow-sm'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              downloadProtectedFile(
                `/reports/export?format=pdf&period=${period}&date=${today}`,
                `dayly-${period}-report-${today}.pdf`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadProtectedFile(
                `/reports/export?format=csv&period=${period}&date=${today}`,
                `dayly-${period}-report-${today}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-blush)] cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadProtectedFile(
                `/reports/export?format=json&date=${today}`,
                `dayly-full-export-${today}.json`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-blush)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[var(--pink-rose)]" />
            <span>Full JSON</span>
          </button>
        </div>
      </div>

      {/* Period KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Avg Calories In</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
            {summary.avg_calories_in ?? 0} kcal
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Avg protein: {summary.avg_protein_g ?? 0} g/day
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Workouts &amp; Burn</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
            {summary.total_calories_out ?? 0} kcal
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {summary.workout_count ?? 0} workouts logged
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Task Completion</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
            {summary.task_completion_rate ?? 0}%
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Avg sleep: {summary.avg_sleep_hours ?? 0} hrs/night
          </p>
        </Card>
        <Card blush className="p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Weight Delta</p>
          <p className="mt-1 text-2xl font-bold text-[var(--pink-deep)]">
            {summary.weight_change_kg > 0 ? `+${summary.weight_change_kg}` : summary.weight_change_kg ?? 0} kg
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Goals done: {report?.goals_summary?.completed ?? 0}/{report?.goals_summary?.total ?? 0}
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)] mb-4">
            Calories In vs. Calories Burned
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-blush)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-blush)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                <Bar dataKey="calories_in" name="Calories In" fill="#F4A5B8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="calories_out" name="Burned" fill="#D45B7A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)] mb-4">
            Protein &amp; Sleep Consistency
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-blush)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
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
                  dataKey="protein_g"
                  name="Protein (g)"
                  stroke="#E87A96"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="sleep_hours"
                  name="Sleep (hrs)"
                  stroke="#2F9E66"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Goal Achievement Summary */}
      {report?.goals_summary?.goals?.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Goal Achievement Summary</h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {report.goals_summary.goals.map((g) => (
              <div
                key={g.id}
                className="rounded-xl bg-[var(--bg-blush)]/60 p-3 border border-[var(--border-blush)] text-xs flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-[var(--ink-primary)]">{g.title}</p>
                  <p className="text-[11px] capitalize text-[var(--ink-muted)]">
                    {g.horizon} · {g.status.replace('_', ' ')}
                  </p>
                </div>
                <Badge tone={g.progress_pct >= 100 ? 'green' : 'pink'}>{g.progress_pct}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <WellnessDisclaimer />
    </div>
  );
}
