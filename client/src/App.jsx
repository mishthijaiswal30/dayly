import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { Layout } from './components/Layout.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { TodayPage } from './pages/TodayPage.jsx';
import { TasksRoutinePage } from './pages/TasksRoutinePage.jsx';
import { HabitsPage } from './pages/HabitsPage.jsx';
import { WorkoutsPage } from './pages/WorkoutsPage.jsx';
import { NutritionPage } from './pages/NutritionPage.jsx';
import { DietPlanPage } from './pages/DietPlanPage.jsx';
import { WeightBodyPage } from './pages/WeightBodyPage.jsx';
import { HealthPage } from './pages/HealthPage.jsx';
import { GoalsPage } from './pages/GoalsPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-cream)] text-sm font-semibold text-[var(--pink-deep)]">
        Loading your Dayly space...
      </div>
    );
  }
  if (!token) return <Navigate to="/auth" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) return null;
  if (token) return <Navigate to="/dashboard" replace />;
  return children;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/auth"
              element={
                <PublicOnlyRoute>
                  <AuthPage />
                </PublicOnlyRoute>
              }
            />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="today" element={<TodayPage />} />
              <Route path="tasks" element={<TasksRoutinePage />} />
              <Route path="habits" element={<HabitsPage />} />
              <Route path="workouts" element={<WorkoutsPage />} />
              <Route path="nutrition" element={<NutritionPage />} />
              <Route path="diet-plan" element={<DietPlanPage />} />
              <Route path="weight" element={<WeightBodyPage />} />
              <Route path="health" element={<HealthPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
