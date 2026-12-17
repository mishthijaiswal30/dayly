import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarRange, Check, Copy, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { api } from '../utils/api.js';
import { addDaysLocal, getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState } from '../components/UI.jsx';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];

function getMondayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = dt.getDay(); // 0=Sun..6=Sat
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDaysLocal(dateStr, diff);
}

export function DietPlanPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(today));
  const [selectedDay, setSelectedDay] = useState(0);
  const [mealType, setMealType] = useState('breakfast');
  const [foodId, setFoodId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [copyToDay, setCopyToDay] = useState(1);
  const [showGrocery, setShowGrocery] = useState(false);

  const { data: plansData } = useQuery({
    queryKey: ['diet-plans', weekStart],
    queryFn: () => api.getDietPlans(weekStart),
  });

  const { data: foodsData } = useQuery({
    queryKey: ['foods', 'all'],
    queryFn: () => api.getFoods({}),
  });

  const plan = plansData?.diet_plans?.[0] || null;
  const foods = foodsData?.foods || [];
  const effectiveFoodId = foodId || foods[0]?.id || '';

  const { data: groceryData } = useQuery({
    queryKey: ['diet-plans', 'grocery', plan?.id],
    queryFn: () => api.getGroceryList(plan.id),
    enabled: Boolean(plan?.id && showGrocery),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['diet-plans'] });
    queryClient.invalidateQueries({ queryKey: ['meals'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const addItemMut = useMutation({
    mutationFn: async () => {
      let currentPlan = plan;
      if (!currentPlan) {
        const res = await api.saveDietPlan({ week_start: weekStart, name: `Week of ${weekStart}` });
        currentPlan = res.diet_plan;
      }
      return api.addDietPlanItem(currentPlan.id, {
        day: Number(selectedDay),
        meal_type: mealType,
        food_id: effectiveFoodId,
        quantity: Number(quantity) || 1,
      });
    },
    onSuccess: refresh,
  });

  const removeItemMut = useMutation({
    mutationFn: ({ planId, itemId }) => api.deleteDietPlanItem(planId, itemId),
    onSuccess: refresh,
  });

  const copyDayMut = useMutation({
    mutationFn: () =>
      api.copyDietPlan(plan.id, {
        mode: 'day',
        from_day: Number(selectedDay),
        to_day: Number(copyToDay),
      }),
    onSuccess: refresh,
  });

  const copyNextWeekMut = useMutation({
    mutationFn: () =>
      api.copyDietPlan(plan.id, {
        mode: 'week',
        target_week_start: addDaysLocal(weekStart, 7),
      }),
    onSuccess: () => {
      setWeekStart(addDaysLocal(weekStart, 7));
      refresh();
    },
  });

  const eatMut = useMutation({
    mutationFn: ({ planId, itemId, date }) => api.eatPlannedMeal(planId, itemId, date),
    onSuccess: refresh,
  });

  const items = plan?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            Weekly Diet Planner &amp; Grocery List
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Plan 7 days of meals, copy days or weeks, auto-generate grocery lists, and mark meals as eaten.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={weekStart}
            onChange={(e) => setWeekStart(e.target.value)}
            className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold"
          />
          {plan && (
            <>
              <button
                type="button"
                onClick={() => setShowGrocery((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pink-wash)] px-3.5 py-2 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] cursor-pointer"
              >
                <ShoppingBasket className="h-3.5 w-3.5" />
                <span>{showGrocery ? 'Hide Grocery List' : 'Grocery List'}</span>
              </button>
              <button
                type="button"
                onClick={() => copyNextWeekMut.mutate()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-blush)] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy to Next Week</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Add Planned Meal Bar */}
      <Card blush className="p-4">
        <div className="grid gap-3 sm:grid-cols-6 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
              Day
            </label>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold"
            >
              {DAYS.map((d, idx) => (
                <option key={d} value={idx}>
                  {d} ({addDaysLocal(weekStart, idx).slice(5)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
              Meal Slot
            </label>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold capitalize"
            >
              {MEALS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
              Food Item
            </label>
            <select
              value={effectiveFoodId}
              onChange={(e) => setFoodId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold"
            >
              {foods.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.calories} kcal)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
              Servings
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold"
            />
          </div>

          <button
            type="button"
            disabled={!effectiveFoodId || addItemMut.isPending}
            onClick={() => addItemMut.mutate()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add to Plan</span>
          </button>
        </div>

        {plan && (
          <div className="mt-3 pt-3 border-t border-[var(--border-blush)] flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[var(--ink-muted)]">
              Copy {DAYS[selectedDay]}’s meals to:
            </span>
            <select
              value={copyToDay}
              onChange={(e) => setCopyToDay(Number(e.target.value))}
              className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2.5 py-1 text-xs"
            >
              {DAYS.map((d, idx) => (
                <option key={d} value={idx}>
                  {d}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => copyDayMut.mutate()}
              className="rounded-lg bg-[var(--bg-card)] px-3 py-1 font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] cursor-pointer"
            >
              Copy Day
            </button>
          </div>
        )}
      </Card>

      {/* Auto-generated Grocery List */}
      {showGrocery && plan && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              Aggregated Grocery List (Week of {weekStart})
            </h2>
            <Badge tone="pink">{groceryData?.grocery_list?.length || 0} items</Badge>
          </div>
          {!groceryData?.grocery_list?.length ? (
            <p className="text-xs text-[var(--ink-muted)]">
              Add planned meals below to auto-generate your aggregated grocery quantities.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {groceryData.grocery_list.map((g) => (
                <div
                  key={g.food_id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-blush)]/60 px-3.5 py-2.5 text-xs border border-[var(--border-blush)]"
                >
                  <span className="font-semibold text-[var(--ink-primary)]">{g.name}</span>
                  <Badge tone="cream">
                    {g.total_servings}× ({g.total_amount} {g.serving_unit})
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 7-Day Grid */}
      {items.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title={`No meals planned for week starting ${weekStart}`}
          description="Select a day, meal slot, and food above to build your 7-day meal plan."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((dayName, idx) => {
            const dayDate = addDaysLocal(weekStart, idx);
            const dayItems = items.filter((it) => it.day === idx);
            const dayCals = dayItems.reduce((s, it) => s + (it.calories || 0), 0);

            return (
              <Card key={dayName} className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-blush)] pb-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink-primary)]">{dayName}</h3>
                    <p className="text-[11px] text-[var(--ink-muted)]">{dayDate}</p>
                  </div>
                  <Badge tone="pink">{dayCals} kcal</Badge>
                </div>

                {dayItems.length === 0 ? (
                  <p className="text-xs text-[var(--ink-subtle)]">No meals planned</p>
                ) : (
                  <div className="space-y-2">
                    {dayItems.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-cream)] p-2.5 text-xs border border-[var(--border-blush)]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--ink-primary)] truncate">
                            {it.food_name} ({it.quantity}×)
                          </p>
                          <p className="text-[11px] capitalize text-[var(--ink-muted)]">
                            {it.meal_type} · {it.calories} kcal
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Mark as eaten (auto-log nutrition)"
                            onClick={() =>
                              eatMut.mutate({ planId: plan.id, itemId: it.id, date: dayDate })
                            }
                            className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-500 hover:text-white cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              removeItemMut.mutate({ planId: plan.id, itemId: it.id })
                            }
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
