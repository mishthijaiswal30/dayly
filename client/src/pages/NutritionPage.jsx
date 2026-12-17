import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Droplets,
  Heart,
  Plus,
  Repeat,
  Search,
  Trash2,
  Utensils,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState, ProgressRing, WellnessDisclaimer } from '../components/UI.jsx';

const MEAL_TYPES = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

export function NutritionPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [mealType, setMealType] = useState('breakfast');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // all | indian | favorites
  const [quantity, setQuantity] = useState(1);

  const [customFood, setCustomFood] = useState({
    name: '',
    serving_size: 100,
    serving_unit: 'g',
    calories: '',
    protein_g: '',
    carbs_g: '',
    fat_g: '',
  });
  const [showCustomForm, setShowCustomForm] = useState(false);

  const { data: summaryData } = useQuery({
    queryKey: ['meals', 'summary', selectedDate],
    queryFn: () => api.getMealSummary(selectedDate),
  });

  const { data: mealsData } = useQuery({
    queryKey: ['meals', selectedDate],
    queryFn: () => api.getMeals(selectedDate),
  });

  const { data: waterData } = useQuery({
    queryKey: ['water', selectedDate],
    queryFn: () => api.getWater(selectedDate),
  });

  const { data: foodsData } = useQuery({
    queryKey: ['foods', search, filterMode],
    queryFn: () =>
      api.getFoods({
        search,
        indian_only: filterMode === 'indian',
        favorites_only: filterMode === 'favorites',
      }),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['meals'] });
    queryClient.invalidateQueries({ queryKey: ['water'] });
    queryClient.invalidateQueries({ queryKey: ['foods'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const logMealMut = useMutation({
    mutationFn: (payload) => api.createMeal(payload),
    onSuccess: refresh,
  });

  const deleteMealMut = useMutation({
    mutationFn: (id) => api.deleteMeal(id),
    onSuccess: refresh,
  });

  const repeatMut = useMutation({
    mutationFn: () => api.repeatYesterdayMeals({ date: selectedDate }),
    onSuccess: refresh,
  });

  const addWaterMut = useMutation({
    mutationFn: (amount_ml) => api.addWater({ date: selectedDate, amount_ml }),
    onSuccess: refresh,
  });

  const favMut = useMutation({
    mutationFn: (id) => api.toggleFavoriteFood(id),
    onSuccess: refresh,
  });

  const createFoodMut = useMutation({
    mutationFn: (payload) => api.createFood(payload),
    onSuccess: () => {
      setCustomFood({
        name: '',
        serving_size: 100,
        serving_unit: 'g',
        calories: '',
        protein_g: '',
        carbs_g: '',
        fat_g: '',
      });
      setShowCustomForm(false);
      refresh();
    },
  });

  const summary = summaryData || {
    consumed: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
    targets: { calories: 2000, protein_g: 120, carbs_g: 220, fat_g: 60 },
    remaining: { calories: 2000, protein_g: 120, carbs_g: 220, fat_g: 60 },
    percentages: { calories: 0, protein: 0 },
  };

  const grouped = mealsData?.grouped || { breakfast: [], lunch: [], dinner: [], snacks: [] };
  const foods = foodsData?.foods || [];
  const waterMl = waterData?.total_ml || 0;
  const waterTarget = waterData?.target_ml || 3000;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            Nutrition &amp; Hydration
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Log breakfast, lunch, dinner &amp; snacks with Indian presets, favorites, and quick water tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold outline-none"
          />
          <button
            type="button"
            onClick={() => repeatMut.mutate()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pink-wash)] px-3.5 py-2 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] hover:bg-[var(--pink-rose)] hover:text-white transition cursor-pointer"
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Repeat Yesterday’s Meals</span>
          </button>
        </div>
      </div>

      {/* Macro Rings + Water Quick Add */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Calories</p>
            <p className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
              {summary.consumed.calories}{' '}
              <span className="text-xs font-normal text-[var(--ink-muted)]">
                / {summary.targets.calories}
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--pink-deep)] font-semibold">
              {summary.remaining.calories} kcal remaining
            </p>
          </div>
          <ProgressRing
            value={summary.consumed.calories}
            max={Math.max(1, summary.targets.calories)}
            size={76}
            sublabel="kcal"
          />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Protein</p>
            <p className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
              {summary.consumed.protein_g}g{' '}
              <span className="text-xs font-normal text-[var(--ink-muted)]">
                / {summary.targets.protein_g}g
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {summary.remaining.protein_g}g left
            </p>
          </div>
          <ProgressRing
            value={summary.consumed.protein_g}
            max={Math.max(1, summary.targets.protein_g)}
            size={76}
            sublabel="protein"
          />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Carbs &amp; Fat</p>
            <p className="mt-1 text-sm font-bold text-[var(--ink-primary)]">
              Carbs: {summary.consumed.carbs_g}g / {summary.targets.carbs_g}g
            </p>
            <p className="mt-1 text-sm font-bold text-[var(--ink-primary)]">
              Fat: {summary.consumed.fat_g}g / {summary.targets.fat_g}g
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-blush)] text-[var(--pink-rose)]">
            <Utensils className="h-6 w-6" />
          </div>
        </Card>

        <Card blush className="p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Water Intake</p>
              <p className="text-lg font-bold text-[var(--ink-primary)]">
                {waterMl} <span className="text-xs font-normal">/ {waterTarget} ml</span>
              </p>
            </div>
            <Droplets className="h-6 w-6 text-[var(--pink-rose)]" />
          </div>
          <div className="flex gap-2">
            {[250, 500].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => addWaterMut.mutate(amt)}
                className="flex-1 rounded-xl bg-[var(--bg-card)] py-1.5 text-xs font-semibold text-[var(--pink-deep)] border border-[var(--border-blush)] hover:bg-[var(--pink-rose)] hover:text-white transition cursor-pointer"
              >
                +{amt} ml
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Food Search & Quick Add */}
        <Card className="p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Quick Add Food</h2>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="text-xs font-semibold text-[var(--pink-deep)] hover:underline cursor-pointer"
            >
              {showCustomForm ? 'Close custom' : '+ Custom food'}
            </button>
          </div>

          {showCustomForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createFoodMut.mutate({
                  ...customFood,
                  serving_size: Number(customFood.serving_size) || 100,
                  calories: Number(customFood.calories) || 0,
                  protein_g: Number(customFood.protein_g) || 0,
                  carbs_g: Number(customFood.carbs_g) || 0,
                  fat_g: Number(customFood.fat_g) || 0,
                });
              }}
              className="rounded-xl bg-[var(--bg-blush)]/60 p-3 space-y-2 border border-[var(--border-blush)]"
            >
              <input
                type="text"
                required
                placeholder="Food name (e.g., Homemade Poha)"
                value={customFood.name}
                onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="Calories (kcal)"
                  value={customFood.calories}
                  onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                  className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  placeholder="Protein (g)"
                  value={customFood.protein_g}
                  onChange={(e) => setCustomFood({ ...customFood, protein_g: e.target.value })}
                  className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  placeholder="Carbs (g)"
                  value={customFood.carbs_g}
                  onChange={(e) => setCustomFood({ ...customFood, carbs_g: e.target.value })}
                  className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  placeholder="Fat (g)"
                  value={customFood.fat_g}
                  onChange={(e) => setCustomFood({ ...customFood, fat_g: e.target.value })}
                  className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save Food
              </button>
            </form>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs font-semibold"
            >
              {MEAL_TYPES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              title="Servings"
              placeholder="Qty"
              className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs font-semibold"
            />
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--ink-subtle)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roti, dal, paneer, oats..."
              className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] pl-8 pr-3 py-2 text-xs outline-none"
            />
          </div>

          <div className="flex gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'indian', label: 'Indian Presets' },
              { id: 'favorites', label: 'Favorites' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                  filterMode === f.id
                    ? 'bg-[var(--pink-rose)] text-white'
                    : 'bg-[var(--bg-blush)] text-[var(--ink-muted)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {foods.map((food) => (
              <div
                key={food.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)]/60 p-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--ink-primary)] truncate">{food.name}</p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {food.calories} kcal · {food.protein_g}g P · {food.serving_size}
                    {food.serving_unit}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => favMut.mutate(food.id)}
                    title="Favorite"
                    className={`rounded-lg p-1.5 cursor-pointer ${
                      food.is_favorite ? 'text-rose-500' : 'text-[var(--ink-subtle)]'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" fill={food.is_favorite ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      logMealMut.mutate({
                        date: selectedDate,
                        meal_type: mealType,
                        food_id: food.id,
                        quantity: Number(quantity) || 1,
                      })
                    }
                    className="rounded-lg bg-[var(--pink-wash)] p-1.5 text-[var(--pink-deep)] hover:bg-[var(--pink-rose)] hover:text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[var(--ink-subtle)]">
            Note: Packed and home-cooked nutrition values are estimates.
          </p>
        </Card>

        {/* Meals by Slot */}
        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
          {MEAL_TYPES.map((slot) => {
            const list = grouped[slot.id] || [];
            const slotCalories = list.reduce((s, m) => s + (m.calories || 0), 0);
            return (
              <Card key={slot.id} className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-blush)] pb-2">
                  <h3 className="text-sm font-bold text-[var(--ink-primary)]">{slot.label}</h3>
                  <Badge tone="pink">{slotCalories} kcal</Badge>
                </div>

                {list.length === 0 ? (
                  <EmptyState
                    icon={Utensils}
                    title={`No ${slot.label.toLowerCase()} logged`}
                    description="Pick a food item on the left to log in one tap."
                  />
                ) : (
                  <div className="space-y-2">
                    {list.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-blush)]/50 px-3 py-2 border border-[var(--border-blush)]"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                            {m.food_name} ({m.quantity}×)
                          </p>
                          <p className="text-[11px] text-[var(--ink-muted)]">
                            {m.calories} kcal · P {m.protein_g}g · C {m.carbs_g}g · F {m.fat_g}g
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteMealMut.mutate(m.id)}
                          className="rounded-lg p-1 text-[var(--ink-muted)] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      <WellnessDisclaimer />
    </div>
  );
}
