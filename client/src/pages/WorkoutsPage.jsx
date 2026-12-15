import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Dumbbell,
  Flame,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  CalendarDays,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { getLocalDateString } from '../utils/units.js';
import { Badge, Card, EmptyState } from '../components/UI.jsx';

export function WorkoutsPage() {
  const queryClient = useQueryClient();
  const today = getLocalDateString();
  const [tab, setTab] = useState('log'); // log | splits | library | prs
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('all');

  const [workoutForm, setWorkoutForm] = useState({
    date: today,
    title: '',
    type: 'gym',
    duration_min: 45,
    intensity: 'moderate',
    notes: '',
    sets: [],
  });

  const [customEx, setCustomEx] = useState({
    name: '',
    muscle_group: 'full_body',
    workout_type: 'gym',
    met_value: 5.5,
  });

  const { data: exercisesData } = useQuery({
    queryKey: ['exercises', search, muscleFilter],
    queryFn: () => api.getExercises({ search, muscle_group: muscleFilter }),
  });

  const { data: allExercisesData } = useQuery({
    queryKey: ['exercises', 'all'],
    queryFn: () => api.getExercises({}),
  });

  const { data: workoutsData } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => api.getWorkouts({}),
  });

  const { data: prsData } = useQuery({
    queryKey: ['workouts', 'prs'],
    queryFn: api.getExercisePRs,
  });

  const { data: splitsData } = useQuery({
    queryKey: ['splits'],
    queryFn: api.getSplits,
  });

  const invalidateWorkouts = () => {
    queryClient.invalidateQueries({ queryKey: ['workouts'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createWorkoutMut = useMutation({
    mutationFn: (payload) => api.createWorkout(payload),
    onSuccess: () => {
      setWorkoutForm({
        date: today,
        title: '',
        type: 'gym',
        duration_min: 45,
        intensity: 'moderate',
        notes: '',
        sets: [],
      });
      invalidateWorkouts();
    },
  });

  const deleteWorkoutMut = useMutation({
    mutationFn: (id) => api.deleteWorkout(id),
    onSuccess: invalidateWorkouts,
  });

  const createExerciseMut = useMutation({
    mutationFn: (payload) => api.createExercise(payload),
    onSuccess: () => {
      setCustomEx({ name: '', muscle_group: 'full_body', workout_type: 'gym', met_value: 5.5 });
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
    },
  });

  const seedPplMut = useMutation({
    mutationFn: api.seedPplSplit,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['splits'] }),
  });

  const deleteSplitMut = useMutation({
    mutationFn: (id) => api.deleteSplit(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['splits'] }),
  });

  const allExercises = allExercisesData?.exercises || [];
  const filteredExercises = exercisesData?.exercises || [];
  const workouts = workoutsData?.workouts || [];
  const prs = prsData?.prs || [];
  const splits = splitsData?.splits || [];

  const addSetRow = () => {
    const defaultExId = allExercises[0]?.id || '';
    setWorkoutForm((prev) => ({
      ...prev,
      sets: [
        ...prev.sets,
        {
          exercise_id: defaultExId,
          set_no: prev.sets.length + 1,
          reps: 10,
          weight_kg: 20,
          distance_km: 0,
        },
      ],
    }));
  };

  const updateSetRow = (index, field, value) => {
    setWorkoutForm((prev) => {
      const next = [...prev.sets];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, sets: next };
    });
  };

  const removeSetRow = (index) => {
    setWorkoutForm((prev) => ({
      ...prev,
      sets: prev.sets.filter((_, idx) => idx !== index),
    }));
  };

  const loadSplitDayIntoForm = (day, splitId) => {
    const mappedSets = [];
    (day.exercises || []).forEach((ex) => {
      const count = ex.target_sets || 3;
      for (let i = 1; i <= count; i += 1) {
        if (ex.exercise_id) {
          mappedSets.push({
            exercise_id: ex.exercise_id,
            set_no: mappedSets.length + 1,
            reps: ex.target_reps || 10,
            weight_kg: ex.target_weight_kg || 20,
            distance_km: 0,
          });
        }
      }
    });

    setWorkoutForm({
      date: today,
      title: day.day_label,
      type: day.workout_type || 'gym',
      duration_min: 50,
      intensity: 'moderate',
      split_id: splitId,
      notes: 'Logged from workout split',
      sets: mappedSets,
    });
    setTab('log');
  };

  const handleLogWorkout = (e) => {
    e.preventDefault();
    createWorkoutMut.mutate({
      ...workoutForm,
      duration_min: Number(workoutForm.duration_min),
      sets: workoutForm.sets.map((s, idx) => ({
        ...s,
        set_no: idx + 1,
        reps: Number(s.reps || 0),
        weight_kg: Number(s.weight_kg || 0),
        distance_km: Number(s.distance_km || 0),
      })),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            Workouts, Splits &amp; PRs
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Log gym, running, yoga, cycling &amp; sports with automatic MET calorie burn.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-2xl bg-[var(--bg-blush)] p-1 border border-[var(--border-blush)] self-start">
          {[
            { id: 'log', label: 'Workout Log' },
            { id: 'splits', label: 'Splits (PPL)' },
            { id: 'library', label: 'Exercise Library' },
            { id: 'prs', label: 'Personal Records' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-[var(--bg-card)] text-[var(--pink-deep)] shadow-sm'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'log' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Workout Logger */}
          <Card className="p-5 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Log Workout Session</h2>
            <form onSubmit={handleLogWorkout} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={workoutForm.date}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, date: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Type
                  </label>
                  <select
                    value={workoutForm.type}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, type: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  >
                    <option value="gym">Gym</option>
                    <option value="running">Running</option>
                    <option value="yoga">Yoga</option>
                    <option value="walking">Walking</option>
                    <option value="cycling">Cycling</option>
                    <option value="sports">Sports</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                  Session Title
                </label>
                <input
                  type="text"
                  placeholder="e.g., Push Day or Evening 5K"
                  value={workoutForm.title}
                  onChange={(e) => setWorkoutForm({ ...workoutForm, title: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={workoutForm.duration_min}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, duration_min: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1">
                    Intensity
                  </label>
                  <select
                    value={workoutForm.intensity}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, intensity: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              {/* Sets */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    Exercise Sets ({workoutForm.sets.length})
                  </span>
                  <button
                    type="button"
                    onClick={addSetRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--pink-wash)] px-2.5 py-1 text-xs font-semibold text-[var(--pink-deep)] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Add Set
                  </button>
                </div>

                {workoutForm.sets.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-blush)]/50 p-2.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <select
                        value={s.exercise_id}
                        onChange={(e) => updateSetRow(idx, 'exercise_id', e.target.value)}
                        className="flex-1 rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2 py-1 text-xs"
                      >
                        {allExercises.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name} (MET {ex.met_value})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSetRow(idx)}
                        className="text-rose-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <input
                        type="number"
                        placeholder="Reps"
                        value={s.reps}
                        onChange={(e) => updateSetRow(idx, 'reps', e.target.value)}
                        className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2 py-1"
                      />
                      <input
                        type="number"
                        step="0.5"
                        placeholder="kg"
                        value={s.weight_kg}
                        onChange={(e) => updateSetRow(idx, 'weight_kg', e.target.value)}
                        className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2 py-1"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="km"
                        value={s.distance_km}
                        onChange={(e) => updateSetRow(idx, 'distance_km', e.target.value)}
                        className="rounded-lg border border-[var(--border-blush)] bg-[var(--bg-card)] px-2 py-1"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={createWorkoutMut.isPending}
                className="w-full rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer"
              >
                {createWorkoutMut.isPending ? 'Saving...' : 'Save Workout (Auto MET Burn)'}
              </button>
            </form>
          </Card>

          {/* Workout History */}
          <div className="lg:col-span-2 space-y-4">
            {workouts.length === 0 ? (
              <EmptyState
                icon={Dumbbell}
                title="No workouts logged yet"
                description="Log your first workout on the left or seed a Push/Pull/Legs split from the Splits tab."
              />
            ) : (
              workouts.map((w) => (
                <Card key={w.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[var(--ink-primary)]">{w.title}</h3>
                        <Badge tone="pink" className="capitalize">
                          {w.type}
                        </Badge>
                        <Badge tone="green">
                          <Flame className="h-3 w-3" />
                          {w.calories_burned} kcal
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {w.date} · {w.duration_min} min · {w.intensity} intensity
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteWorkoutMut.mutate(w.id)}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {w.sets?.length > 0 && (
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {w.sets.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-xl bg-[var(--bg-blush)]/60 px-3 py-2 text-xs border border-[var(--border-blush)]"
                        >
                          <span className="font-medium text-[var(--ink-primary)]">
                            #{s.set_no} {s.exercise_name}
                          </span>
                          <span className="text-[var(--ink-muted)]">
                            {s.reps > 0 ? `${s.reps} reps` : ''}
                            {s.weight_kg > 0 ? ` × ${s.weight_kg} kg` : ''}
                            {s.distance_km > 0 ? ` ${s.distance_km} km` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'splits' && (
        <div className="space-y-4">
          <Card blush className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Repeatable Weekly Splits
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Pre-load a Push / Pull / Legs split and tap any day to prefill your workout logger.
              </p>
            </div>
            <button
              type="button"
              onClick={() => seedPplMut.mutate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Add Push / Pull / Legs Preset</span>
            </button>
          </Card>

          {splits.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No workout splits yet"
              description="Click 'Add Push / Pull / Legs Preset' above to create a 3-day split in one tap."
            />
          ) : (
            splits.map((sp) => (
              <Card key={sp.id} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[var(--ink-primary)]">{sp.name}</h3>
                  <button
                    type="button"
                    onClick={() => deleteSplitMut.mutate(sp.id)}
                    className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  {sp.days.map((day, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[var(--border-blush)] bg-[var(--bg-cream)] p-4 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-[var(--pink-deep)]">{day.day_label}</p>
                        <ul className="mt-2 space-y-1 text-xs text-[var(--ink-muted)]">
                          {day.exercises.map((ex, i) => (
                            <li key={i}>
                              • {ex.exercise_name}: {ex.target_sets}×{ex.target_reps}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadSplitDayIntoForm(day, sp.id)}
                        className="w-full rounded-xl bg-[var(--pink-wash)] py-2 text-xs font-semibold text-[var(--pink-deep)] hover:bg-[var(--pink-rose)] hover:text-white transition cursor-pointer"
                      >
                        Log This Split Day →
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'library' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Add Custom Exercise</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customEx.name.trim()) return;
                createExerciseMut.mutate({
                  ...customEx,
                  met_value: Number(customEx.met_value),
                });
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder="Exercise name (e.g., Hip Thrust)"
                value={customEx.name}
                onChange={(e) => setCustomEx({ ...customEx, name: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={customEx.muscle_group}
                  onChange={(e) => setCustomEx({ ...customEx, muscle_group: e.target.value })}
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
                >
                  {['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility', 'full_body'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.1"
                  min={1}
                  max={25}
                  value={customEx.met_value}
                  onChange={(e) => setCustomEx({ ...customEx, met_value: e.target.value })}
                  placeholder="MET"
                  className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-cream)] px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save Custom Exercise
              </button>
            </form>
          </Card>

          <div className="lg:col-span-2 space-y-4">
            <Card blush className="p-3.5 flex flex-wrap gap-2.5 items-center">
              <div className="relative flex-1 min-w-48">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-subtle)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search exercises..."
                  className="w-full rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] pl-9 pr-3 py-2 text-xs outline-none"
                />
              </div>
              <select
                value={muscleFilter}
                onChange={(e) => setMuscleFilter(e.target.value)}
                className="rounded-xl border border-[var(--border-blush)] bg-[var(--bg-card)] px-3 py-2 text-xs"
              >
                <option value="all">All muscle groups</option>
                {['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility', 'full_body'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Card>

            <div className="grid gap-3 sm:grid-cols-2">
              {filteredExercises.map((ex) => (
                <Card key={ex.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[var(--ink-primary)]">{ex.name}</p>
                    <p className="text-xs capitalize text-[var(--ink-muted)]">
                      {ex.muscle_group.replace('_', ' ')} · {ex.workout_type}
                    </p>
                  </div>
                  <Badge tone={ex.is_custom ? 'pink' : 'cream'}>MET {ex.met_value}</Badge>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'prs' && (
        <div>
          {prs.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No Personal Records yet"
              description="Log gym sets with weights and reps to automatically surface your exercise PRs here."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {prs.map((pr) => (
                <Card key={pr.exercise_id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                        {pr.exercise_name}
                      </h3>
                      <p className="text-[11px] capitalize text-[var(--ink-muted)]">
                        {pr.muscle_group} · Last: {pr.last_logged_date}
                      </p>
                    </div>
                    <Trophy className="h-5 w-5 text-amber-500" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-[var(--bg-blush)] p-2">
                      <p className="text-[10px] text-[var(--ink-muted)]">Max Weight</p>
                      <p className="font-bold text-[var(--ink-primary)]">{pr.max_weight_kg} kg</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-blush)] p-2">
                      <p className="text-[10px] text-[var(--ink-muted)]">Max Reps</p>
                      <p className="font-bold text-[var(--ink-primary)]">{pr.max_reps}</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-blush)] p-2">
                      <p className="text-[10px] text-[var(--ink-muted)]">Best Set Vol</p>
                      <p className="font-bold text-[var(--ink-primary)]">{pr.max_volume_kg} kg</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
