import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Circle,
  GitBranch,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { addDaysLocal, getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState } from '../components/UI.jsx';

const HORIZON_LABELS = {
  year: '1 Year',
  '6month': '6 Months',
  '3month': '3 Months',
  month: '1 Month',
  week: 'Weekly',
};

function GoalNode({ node, depth = 0, onToggleMilestone, onAddMilestone, onDeleteGoal }) {
  const [newMilestone, setNewMilestone] = useState('');

  return (
    <div className={depth > 0 ? 'ml-5 border-l-2 border-[var(--border-blush)] pl-4 mt-3' : ''}>
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="pink">{HORIZON_LABELS[node.horizon] || node.horizon}</Badge>
              <Badge tone="cream" className="capitalize">
                {node.category}
              </Badge>
              <Badge
                tone={
                  node.status === 'completed'
                    ? 'green'
                    : node.progress_pct >= 50
                    ? 'pink'
                    : 'amber'
                }
              >
                {node.progress_pct}%
              </Badge>
            </div>
            <h3 className="mt-1.5 text-sm font-bold text-[var(--ink-primary)]">{node.title}</h3>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {node.start_date} → {node.end_date} · {node.current_value} / {node.target_value}{' '}
              {node.unit}
              {node.linked_tasks_count > 0 &&
                ` · Linked tasks: ${node.linked_tasks_done}/${node.linked_tasks_count}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDeleteGoal(node.id)}
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-[var(--pink-wash)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] transition-all duration-500"
            style={{ width: `${Math.min(100, node.progress_pct)}%` }}
          />
        </div>

        {/* Milestones */}
        {node.milestones?.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {node.milestones.map((m) => {
              const done = m.status === 'completed';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onToggleMilestone(node.id, m.id, done ? 'pending' : 'completed')
                  }
                  className="w-full flex items-center gap-2 rounded-lg bg-[var(--bg-cream)] px-2.5 py-1.5 text-xs text-left hover:bg-[var(--bg-blush)] cursor-pointer"
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-[var(--pink-rose)] shrink-0" />
                  )}
                  <span className={done ? 'line-through text-[var(--ink-muted)]' : ''}>
                    {m.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Add Milestone */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newMilestone.trim()) return;
            onAddMilestone(node.id, newMilestone.trim());
            setNewMilestone('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            placeholder="Add milestone..."
            value={newMilestone}
            onChange={(e) => setNewMilestone(e.target.value)}
            className="flex-1 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-1.5 text-xs outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[var(--pink-wash)] px-3 py-1.5 text-xs font-semibold text-[var(--pink-deep)] cursor-pointer"
          >
            + Milestone
          </button>
        </form>
      </Card>

      {node.children?.map((child) => (
        <GoalNode
          key={child.id}
          node={child}
          depth={depth + 1}
          onToggleMilestone={onToggleMilestone}
          onAddMilestone={onAddMilestone}
          onDeleteGoal={onDeleteGoal}
        />
      ))}
    </div>
  );
}

export function GoalsPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();

  const [goalForm, setGoalForm] = useState({
    title: '',
    category: 'health',
    goal_type: 'measurable',
    horizon: 'month',
    parent_goal_id: '',
    start_date: today,
    end_date: addDaysLocal(today, 30),
    start_value: 0,
    target_value: 100,
    current_value: 0,
    unit: '%',
  });

  const [reviewForm, setReviewForm] = useState({
    period_type: 'weekly',
    period_start: today,
    went_well: '',
    to_improve: '',
    rating: 4,
  });

  const { data: treeData } = useQuery({
    queryKey: ['goals', 'tree'],
    queryFn: api.getGoalTree,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews'],
    queryFn: api.getReviews,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['goals'] });
    queryClient.invalidateQueries({ queryKey: ['reviews'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createGoalMut = useMutation({
    mutationFn: (payload) => api.createGoal(payload),
    onSuccess: () => {
      setGoalForm((p) => ({ ...p, title: '' }));
      refresh();
    },
  });

  const deleteGoalMut = useMutation({
    mutationFn: (id) => api.deleteGoal(id),
    onSuccess: refresh,
  });

  const addMilestoneMut = useMutation({
    mutationFn: ({ goalId, title }) => api.addMilestone(goalId, { title }),
    onSuccess: refresh,
  });

  const toggleMilestoneMut = useMutation({
    mutationFn: ({ goalId, milestoneId, status }) =>
      api.toggleMilestone(goalId, milestoneId, status),
    onSuccess: refresh,
  });

  const createReviewMut = useMutation({
    mutationFn: (payload) => api.createReview(payload),
    onSuccess: () => {
      setReviewForm((p) => ({ ...p, went_well: '', to_improve: '' }));
      refresh();
    },
  });

  const tree = treeData?.tree || [];
  const allGoals = treeData?.goals || [];
  const reviews = reviewsData?.reviews || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
          Hierarchical Goal Tree &amp; Reviews
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Connect 1-year, 6-month, 3-month, monthly, and weekly goals directly to milestones, tasks, workouts, and weight logs.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Create Goal */}
        <Card className="p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[var(--pink-rose)]" />
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Create Goal</h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!goalForm.title.trim()) return;
              createGoalMut.mutate({
                ...goalForm,
                parent_goal_id: goalForm.parent_goal_id || null,
                start_value: Number(goalForm.start_value),
                target_value: Number(goalForm.target_value),
                current_value: Number(goalForm.current_value),
              });
            }}
            className="space-y-3 text-xs"
          >
            <input
              type="text"
              required
              placeholder="Goal title (e.g., Reach 60 kg or Land internship)"
              value={goalForm.title}
              onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={goalForm.horizon}
                onChange={(e) => setGoalForm({ ...goalForm, horizon: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
              >
                <option value="week">Weekly</option>
                <option value="month">1 Month</option>
                <option value="3month">3 Months</option>
                <option value="6month">6 Months</option>
                <option value="year">1 Year</option>
              </select>
              <select
                value={goalForm.category}
                onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
              >
                <option value="health">Health</option>
                <option value="career">Career</option>
                <option value="study">Study</option>
                <option value="finance">Finance</option>
                <option value="personal">Personal</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={goalForm.goal_type}
                onChange={(e) => setGoalForm({ ...goalForm, goal_type: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
              >
                <option value="measurable">Measurable Target</option>
                <option value="milestone">Milestone Checklist</option>
              </select>
              <select
                value={goalForm.parent_goal_id}
                onChange={(e) => setGoalForm({ ...goalForm, parent_goal_id: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2"
              >
                <option value="">No parent goal (root)</option>
                {allGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    Parent: {g.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">Start</label>
                <input
                  type="date"
                  value={goalForm.start_date}
                  onChange={(e) => setGoalForm({ ...goalForm, start_date: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--ink-muted)] mb-1">Target Date</label>
                <input
                  type="date"
                  value={goalForm.end_date}
                  onChange={(e) => setGoalForm({ ...goalForm, end_date: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.1"
                placeholder="Start"
                value={goalForm.start_value}
                onChange={(e) => setGoalForm({ ...goalForm, start_value: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-1.5"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Target"
                value={goalForm.target_value}
                onChange={(e) => setGoalForm({ ...goalForm, target_value: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-1.5"
              />
              <input
                type="text"
                placeholder="Unit (kg, tasks, workouts)"
                value={goalForm.unit}
                onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-2.5 py-1.5"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] py-2.5 font-semibold text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Save Goal</span>
            </button>
          </form>
        </Card>

        {/* Multi-Horizon Tree */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[var(--pink-rose)]" />
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Your Goal Tree</h2>
          </div>

          {tree.length === 0 ? (
            <EmptyState
              icon={Target}
              title="Add your first goal"
              description="Start with a 1-year or 3-month goal, then nest monthly and weekly goals beneath it."
            />
          ) : (
            <div className="space-y-4">
              {tree.map((node) => (
                <GoalNode
                  key={node.id}
                  node={node}
                  onToggleMilestone={(goalId, milestoneId, status) =>
                    toggleMilestoneMut.mutate({ goalId, milestoneId, status })
                  }
                  onAddMilestone={(goalId, title) =>
                    addMilestoneMut.mutate({ goalId, title })
                  }
                  onDeleteGoal={(id) => deleteGoalMut.mutate(id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weekly / Monthly Reflection Prompts */}
      <Card blush className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--pink-rose)]" />
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Weekly &amp; Monthly Review Prompts
          </h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createReviewMut.mutate({
              ...reviewForm,
              rating: Number(reviewForm.rating),
            });
          }}
          className="grid gap-3 sm:grid-cols-2 text-xs"
        >
          <div className="flex gap-2 sm:col-span-2">
            <select
              value={reviewForm.period_type}
              onChange={(e) => setReviewForm({ ...reviewForm, period_type: e.target.value })}
              className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2"
            >
              <option value="weekly">Weekly Review</option>
              <option value="monthly">Monthly Review</option>
            </select>
            <input
              type="date"
              value={reviewForm.period_start}
              onChange={(e) => setReviewForm({ ...reviewForm, period_start: e.target.value })}
              className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2"
            />
            <select
              value={reviewForm.rating}
              onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
              className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  Rating: {n}/5
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="What went well?"
            value={reviewForm.went_well}
            onChange={(e) => setReviewForm({ ...reviewForm, went_well: e.target.value })}
            className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] p-3"
          />
          <textarea
            rows={2}
            placeholder="What to improve next period?"
            value={reviewForm.to_improve}
            onChange={(e) => setReviewForm({ ...reviewForm, to_improve: e.target.value })}
            className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] p-3"
          />
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] py-2 font-semibold text-white cursor-pointer"
          >
            Save Reflection
          </button>
        </form>

        {reviews.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {reviews.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="rounded-xl bg-[var(--bg-card)] p-3.5 border border-[var(--border-blush)] text-xs space-y-1"
              >
                <div className="flex justify-between">
                  <strong className="capitalize">
                    {r.period_type} · {r.period_start}
                  </strong>
                  <Badge tone="pink">{r.rating}/5</Badge>
                </div>
                {r.went_well && (
                  <p className="text-[var(--ink-muted)]">
                    <strong>Went well:</strong> {r.went_well}
                  </p>
                )}
                {r.to_improve && (
                  <p className="text-[var(--ink-muted)]">
                    <strong>To improve:</strong> {r.to_improve}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
