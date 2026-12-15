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
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`/api/v1${path}`, {
    ...options,
    headers,
  });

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

export const api = {
  // Phase 3: Auth & Profile
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/me'),
  updateMe: (payload) => request('/me', { method: 'PUT', body: JSON.stringify(payload) }),
  getTargets: () => request('/me/targets'),

  // Dashboard
  getDashboardToday: (date) => request(`/dashboard/today${date ? `?date=${date}` : ''}`),

  // Phase 4: Tasks, Routines & Habits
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

  // Phase 5: Exercises, Workouts & Splits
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
};
