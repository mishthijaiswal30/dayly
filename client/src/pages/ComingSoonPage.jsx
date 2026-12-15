import { Link } from 'react-router-dom';
import { Sparkles, ArrowLeft } from 'lucide-react';
import { Badge, Card } from '../components/UI.jsx';

export function ComingSoonPage({ title, phase, description }) {
  return (
    <Card blush className="p-8 text-center max-w-xl mx-auto mt-8 space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-card)] text-[var(--pink-rose)] border border-[var(--border-blush)]">
        <Sparkles className="h-6 w-6" />
      </div>
      <Badge tone="pink">Scheduled for {phase}</Badge>
      <h1 className="font-display text-2xl text-[var(--ink-primary)]">{title}</h1>
      <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{description}</p>
      <p className="text-xs text-[var(--ink-subtle)]">
        All Mongoose schemas and backend models for this module are already provisioned from Phase 2.
      </p>
      <div className="pt-2">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    </Card>
  );
}
