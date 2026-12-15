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
import { SettingsPage } from './pages/SettingsPage.jsx';
import { ComingSoonPage } from './pages/ComingSoonPage.jsx';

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
              <Route path="settings" element={<SettingsPage />} />

              {/* Phases 6-9 Screen Routes */}
              <Route
                path="nutrition"
                element={
                  <ComingSoonPage
                    title="Nutrition & Water Tracker"
                    phase="Phase 6"
                    description="Meal logging with Indian food presets, macro rings, +250 ml water quick-add, and one-tap repeat yesterday's meal."
                  />
                }
              />
              <Route
                path="diet-plan"
                element={
                  <ComingSoonPage
                    title="Weekly Diet Planner & Grocery List"
                    phase="Phase 6"
                    description="7-day meal schedule builder with aggregated grocery list generation and one-tap meal logging."
                  />
                }
              />
              <Route
                path="weight"
                element={
                  <ComingSoonPage
                    title="Weight & Body Measurements"
                    phase="Phase 7"
                    description="Daily weight logs with 7-day moving average trend lines, projected goal dates, measurements, and private progress photos."
                  />
                }
              />
              <Route
                path="health"
                element={
                  <ComingSoonPage
                    title="Health Metrics & Sleep"
                    phase="Phase 7"
                    description="Track sleep hours and quality, mood/energy (1-5), daily steps, optional vitals, and supplement reminders."
                  />
                }
              />
              <Route
                path="goals"
                element={
                  <ComingSoonPage
                    title="Hierarchical Goal Tree"
                    phase="Phase 8"
                    description="Connect yearly, 6-month, 3-month, monthly, and weekly goals directly to daily tasks with automatic progress aggregation."
                  />
                }
              />
              <Route
                path="reports"
                element={
                  <ComingSoonPage
                    title="Analytics & PDF/CSV Reports"
                    phase="Phase 9"
                    description="Weekly, monthly, and yearly visual analytics with clean PDF and CSV exports."
                  />
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
