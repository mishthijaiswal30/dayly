import { enqueueOfflineAction } from './offlineQueue.js';

const TOKEN_KEY = 'dayly_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  if (!navigator.onLine && method !== 'GET' && options.queueOffline !== false) {
    enqueueOfflineAction({
      path,
      method,
      body: options.body ? JSON.parse(options.body) : null,
    });
    return { queued_offline: true };
  }

  let res;
  try {
    res = await fetch(`/api/v1${path}`, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    if (method !== 'GET' && options.queueOffline !== false) {
      enqueueOfflineAction({
        path,
        method,
        body: options.body ? JSON.parse(options.body) : null,
      });
      return { queued_offline: true };
    }
    throw networkErr;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data?.details?.[0]?.message || data?.error || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.details = data?.details;
    throw error;
  }
  return data;
}

export async function downloadProtectedFile(path, filename) {
  const token = getStoredToken();
  const res = await fetch(`/api/v1${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchProtectedImageUrl(path) {
  const token = getStoredToken();
  const res = await fetch(`/api/v1${path.replace(/^\/api\/v1/, '')}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Failed to load private image');
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export const api = {
  // Auth & Profile
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload), queueOffline: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload), queueOffline: false }),
  logout: () => request('/auth/logout', { method: 'POST', queueOffline: false }),
  getMe: () => request('/me'),
  updateMe: (payload) => request('/me', { method: 'PUT', body: JSON.stringify(payload) }),
  getTargets: () => request('/me/targets'),

  // Dashboard
  getDashboardToday: (date) => request(`/dashboard/today${date ? `?date=${date}` : ''}`),

  // Tasks, Routines & Habits
  getTasks: ({ date, from, to } = {}) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString();
    return request(`/tasks${qs ? `?${qs}` : ''}`);
  },
  createTask: (payload) => request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, payload) => request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  completeTask: (id, payload) =>
    request(`/tasks/${id}/complete`, { method: 'PATCH', body: JSON.stringify(payload || {}) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),

  getRoutines: () => request('/routines'),
  createRoutine: (payload) => request('/routines', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoutine: (id, payload) =>
    request(`/routines/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRoutine: (id) => request(`/routines/${id}`, { method: 'DELETE' }),
  applyRoutine: (id, date) =>
    request(`/routines/${id}/apply`, { method: 'POST', body: JSON.stringify({ date }) }),

  getHabits: (date) => request(`/habits${date ? `?date=${date}` : ''}`),
  createHabit: (payload) => request('/habits', { method: 'POST', body: JSON.stringify(payload) }),
  updateHabit: (id, payload) =>
    request(`/habits/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteHabit: (id) => request(`/habits/${id}`, { method: 'DELETE' }),
  checkHabit: (id, payload) =>
    request(`/habits/${id}/check`, { method: 'POST', body: JSON.stringify(payload || {}) }),

  // Exercises, Workouts & Splits
  getExercises: ({ search, muscle_group, workout_type } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (muscle_group && muscle_group !== 'all') params.set('muscle_group', muscle_group);
    if (workout_type && workout_type !== 'all') params.set('workout_type', workout_type);
    const qs = params.toString();
    return request(`/exercises${qs ? `?${qs}` : ''}`);
  },
  createExercise: (payload) =>
    request('/exercises', { method: 'POST', body: JSON.stringify(payload) }),

  getWorkouts: ({ date, from, to } = {}) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString();
    return request(`/workouts${qs ? `?${qs}` : ''}`);
  },
  createWorkout: (payload) =>
    request('/workouts', { method: 'POST', body: JSON.stringify(payload) }),
  deleteWorkout: (id) => request(`/workouts/${id}`, { method: 'DELETE' }),
  getExercisePRs: () => request('/workouts/prs'),

  getSplits: () => request('/workout-splits'),
  createSplit: (payload) =>
    request('/workout-splits', { method: 'POST', body: JSON.stringify(payload) }),
  seedPplSplit: () => request('/workout-splits/seed-ppl', { method: 'POST' }),
  deleteSplit: (id) => request(`/workout-splits/${id}`, { method: 'DELETE' }),

  // Nutrition, Water & Weekly Diet Plans
  getFoods: ({ search, indian_only, favorites_only } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (indian_only) params.set('indian_only', 'true');
    if (favorites_only) params.set('favorites_only', 'true');
    const qs = params.toString();
    return request(`/foods${qs ? `?${qs}` : ''}`);
  },
  createFood: (payload) => request('/foods', { method: 'POST', body: JSON.stringify(payload) }),
  toggleFavoriteFood: (id) => request(`/foods/${id}/favorite`, { method: 'PATCH' }),

  getMeals: (date) => request(`/meals${date ? `?date=${date}` : ''}`),
  getMealSummary: (date) => request(`/meals/summary${date ? `?date=${date}` : ''}`),
  createMeal: (payload) => request('/meals', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMeal: (id) => request(`/meals/${id}`, { method: 'DELETE' }),
  repeatYesterdayMeals: (payload) =>
    request('/meals/repeat-yesterday', { method: 'POST', body: JSON.stringify(payload || {}) }),

  getWater: (date) => request(`/water${date ? `?date=${date}` : ''}`),
  addWater: (payload) => request('/water', { method: 'POST', body: JSON.stringify(payload) }),
  deleteWater: (id) => request(`/water/${id}`, { method: 'DELETE' }),

  getDietPlans: (weekStart) =>
    request(`/diet-plans${weekStart ? `?week_start=${weekStart}` : ''}`),
  saveDietPlan: (payload) =>
    request('/diet-plans', { method: 'POST', body: JSON.stringify(payload) }),
  addDietPlanItem: (planId, payload) =>
    request(`/diet-plans/${planId}/items`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteDietPlanItem: (planId, itemId) =>
    request(`/diet-plans/${planId}/items/${itemId}`, { method: 'DELETE' }),
  copyDietPlan: (planId, payload) =>
    request(`/diet-plans/${planId}/copy`, { method: 'POST', body: JSON.stringify(payload) }),
  eatPlannedMeal: (planId, itemId, date) =>
    request(`/diet-plans/${planId}/items/${itemId}/eat`, {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),
  getGroceryList: (planId) => request(`/diet-plans/${planId}/grocery-list`),

  // Weight, Measurements, Progress Photos, Health & Reminders
  getWeightLogs: ({ from, to } = {}) => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString();
    return request(`/weight${qs ? `?${qs}` : ''}`);
  },
  createWeightLog: (payload) => request('/weight', { method: 'POST', body: JSON.stringify(payload) }),
  deleteWeightLog: (id) => request(`/weight/${id}`, { method: 'DELETE' }),

  getMeasurements: () => request('/measurements'),
  createMeasurement: (payload) =>
    request('/measurements', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMeasurement: (id) => request(`/measurements/${id}`, { method: 'DELETE' }),

  getProgressPhotos: () => request('/progress-photos'),
  uploadProgressPhoto: (payload) =>
    request('/progress-photos', { method: 'POST', body: JSON.stringify(payload), queueOffline: false }),
  deleteProgressPhoto: (id) => request(`/progress-photos/${id}`, { method: 'DELETE' }),

  getHealthLogs: () => request('/health-logs'),
  upsertHealthLog: (payload) =>
    request('/health-logs', { method: 'POST', body: JSON.stringify(payload) }),

  getReminders: () => request('/reminders'),
  createReminder: (payload) =>
    request('/reminders', { method: 'POST', body: JSON.stringify(payload) }),
  updateReminder: (id, payload) =>
    request(`/reminders/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteReminder: (id) => request(`/reminders/${id}`, { method: 'DELETE' }),

  // Goals, Milestones & Reviews
  getGoals: (paramsObj = {}) => {
    const params = new URLSearchParams();
    if (paramsObj.horizon) params.set('horizon', paramsObj.horizon);
    if (paramsObj.category) params.set('category', paramsObj.category);
    const qs = params.toString();
    return request(`/goals${qs ? `?${qs}` : ''}`);
  },
  getGoalTree: () => request('/goals/tree'),
  createGoal: (payload) => request('/goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateGoal: (id, payload) =>
    request(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGoal: (id) => request(`/goals/${id}`, { method: 'DELETE' }),
  addMilestone: (goalId, payload) =>
    request(`/goals/${goalId}/milestones`, { method: 'POST', body: JSON.stringify(payload) }),
  toggleMilestone: (goalId, milestoneId, status) =>
    request(`/goals/${goalId}/milestones/${milestoneId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteMilestone: (goalId, milestoneId) =>
    request(`/goals/${goalId}/milestones/${milestoneId}`, { method: 'DELETE' }),

  getReviews: () => request('/reviews'),
  createReview: (payload) => request('/reviews', { method: 'POST', body: JSON.stringify(payload) }),

  // Reports
  getWeeklyReport: (date) => request(`/reports/weekly${date ? `?date=${date}` : ''}`),
  getMonthlyReport: (date) => request(`/reports/monthly${date ? `?date=${date}` : ''}`),
};
