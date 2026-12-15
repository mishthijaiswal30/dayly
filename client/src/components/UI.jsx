import { AlertTriangle, Info } from 'lucide-react';

export function Card({ children, className = '', blush = false }) {
  return (
    <div
      className={`rounded-2xl border transition-colors ${
        blush
          ? 'bg-[var(--bg-blush)] border-[var(--border-blush)]'
          : 'bg-[var(--bg-card)] border-[var(--border-blush)] shadow-sm shadow-[#f4a5b8]/10'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function ProgressRing({
  value = 0,
  max = 100,
  size = 88,
  strokeWidth = 8,
  label,
  sublabel,
  color = 'var(--pink-rose)',
}) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--pink-wash)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-bold text-[var(--ink-primary)] leading-none">
          {label ?? `${Math.round(pct)}%`}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] font-medium text-[var(--ink-muted)] leading-none">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

const BADGE_STYLES = {
  pink: 'bg-[var(--pink-wash)] text-[var(--pink-deep)] border border-[var(--border-blush)]',
  green: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  red: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  cream: 'bg-[var(--bg-cream-soft)] text-[var(--ink-muted)] border border-[var(--border-blush)]',
};

export function Badge({ children, tone = 'pink', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        BADGE_STYLES[tone] || BADGE_STYLES.pink
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function WellnessDisclaimer({ safeRateWarning = false, warningMessage = null }) {
  return (
    <div className="space-y-2.5">
      {safeRateWarning && warningMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">Safe-Rate Guardrail (&gt; 1 kg/week)</p>
            <p className="mt-0.5 leading-relaxed">{warningMessage}</p>
          </div>
        </div>
      )}
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-blush)] bg-[var(--bg-blush)]/70 p-3.5 text-xs text-[var(--ink-muted)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pink-rose)]" />
        <p className="leading-relaxed">
          <span className="font-semibold text-[var(--ink-primary)]">Wellness Guidance: </span>
          Dayly provides general wellness guidance and personal organization, not medical advice.
          Consult a doctor or registered dietitian before making major dietary or fitness changes—especially
          if you have medical conditions.
        </p>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-blush)] bg-[var(--bg-blush)]/40 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--pink-wash)] text-[var(--pink-rose)]">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[var(--ink-muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
