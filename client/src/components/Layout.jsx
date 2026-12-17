import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Sparkles,
  CheckSquare,
  Dumbbell,
  Flame,
  Settings,
  Moon,
  Sun,
  LogOut,
  Utensils,
  CalendarRange,
  Scale,
  HeartPulse,
  Target,
  BarChart3,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { flushOfflineQueue, getOfflineQueue } from '../utils/offlineQueue.js';

const DAILY_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/today', label: 'Today', icon: Sparkles },
  { to: '/tasks', label: 'Tasks & Routine', icon: CheckSquare },
  { to: '/habits', label: 'Habits', icon: Flame },
];

const WELLNESS_NAV = [
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/nutrition', label: 'Nutrition', icon: Utensils },
  { to: '/diet-plan', label: 'Diet Plan', icon: CalendarRange },
  { to: '/weight', label: 'Weight & Body', icon: Scale },
  { to: '/health', label: 'Health Metrics', icon: HeartPulse },
];

const PLANNING_NAV = [
  { to: '/goals', label: 'Goals Tree', icon: Target },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/today', label: 'Today', icon: Sparkles },
  { to: '/nutrition', label: 'Nutrition', icon: Utensils },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/settings', label: 'Profile', icon: Settings },
];

export function Layout() {
  const { user, token, theme, toggleTheme, logout } = useAuth();
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(() => navigator.onLine);
  const [queuedCount, setQueuedCount] = useState(() => getOfflineQueue().length);

  useEffect(() => {
    const handleOnline = async () => {
      setOnline(true);
      if (token) {
        const res = await flushOfflineQueue(token);
        if (res.synced > 0) {
          queryClient.invalidateQueries();
        }
      }
      setQueuedCount(getOfflineQueue().length);
    };
    const handleOffline = () => setOnline(false);
    const handleQueueChange = () => setQueuedCount(getOfflineQueue().length);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('dayly-offline-queue-changed', handleQueueChange);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('dayly-offline-queue-changed', handleQueueChange);
    };
  }, [token, queryClient]);

  const renderSection = (title, items) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-subtle)]">
        {title}
      </p>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-[#F4A5B8] to-[#E87A96] text-white shadow-sm'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--pink-wash)] hover:text-[var(--ink-primary)]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-cream)] text-[var(--ink-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-blush)] bg-[var(--bg-blush)]/75 backdrop-blur-md">
        <div className="flex items-center justify-between px-5 py-5 border-b border-[var(--border-blush)]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F4A5B8] to-[#E87A96] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-xl tracking-tight text-[var(--ink-primary)]">
                Dayly
              </span>
              <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                Routine · Health · Goals
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            title="Toggle light/dark mode"
            className="rounded-xl p-2 text-[var(--ink-muted)] hover:bg-[var(--pink-wash)] hover:text-[var(--pink-deep)] transition"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {renderSection('Daily Focus', DAILY_NAV)}
          {renderSection('Fitness & Nutrition', WELLNESS_NAV)}
          {renderSection('Goals & Insights', PLANNING_NAV)}
        </nav>

        <div className="border-t border-[var(--border-blush)] p-3">
          <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-card)] p-2.5 border border-[var(--border-blush)]">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                {user?.name || 'Dayly User'}
              </p>
              <p className="truncate text-[11px] text-[var(--ink-muted)]">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Log out"
              className="rounded-xl p-2 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-h-screen">
        {/* Mobile Header */}
        <header className="sticky top-0 z-20 flex lg:hidden items-center justify-between border-b border-[var(--border-blush)] bg-[var(--bg-cream)]/90 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#F4A5B8] to-[#E87A96] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-lg text-[var(--ink-primary)]">Dayly</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl p-2 text-[var(--ink-muted)] hover:bg-[var(--pink-wash)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl p-2 text-[var(--ink-muted)] hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {(!online || queuedCount > 0) && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center justify-between dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <WifiOff className="h-3.5 w-3.5" />
              {online
                ? `${queuedCount} offline log(s) waiting to sync`
                : `Offline mode — ${queuedCount} log(s) queued for automatic sync`}
            </span>
            {online && queuedCount > 0 && (
              <button
                type="button"
                onClick={async () => {
                  await flushOfflineQueue(token);
                  setQueuedCount(getOfflineQueue().length);
                  queryClient.invalidateQueries();
                }}
                className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Sync now
              </button>
            )}
          </div>
        )}

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden items-center justify-around border-t border-[var(--border-blush)] bg-[var(--bg-card)]/95 px-1 py-1.5 backdrop-blur-md">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition ${
                  isActive
                    ? 'text-[var(--pink-deep)] bg-[var(--pink-wash)]'
                    : 'text-[var(--ink-muted)]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
