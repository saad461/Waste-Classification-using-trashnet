import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import ClassifierView from './components/ClassifierView';
import MetricsView from './components/MetricsView';
import DashboardView from './components/DashboardView';
import AdminView from './components/AdminView';
import AuthView from './components/AuthView';
import type { AdminStats, AuthUser, ClassificationLog, ViewRoute } from './types';

const STORAGE_USER_KEY = 'ecoclassify_user';
const STORAGE_ADMIN_KEY = 'ecoclassify_admin';

function readStoredAuth(key: string): AuthUser | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewRoute>('home');
  const [user, setUser] = useState<AuthUser | null>(() => readStoredAuth(STORAGE_USER_KEY));
  const [admin, setAdmin] = useState<AuthUser | null>(() => readStoredAuth(STORAGE_ADMIN_KEY));

  const [userLogs, setUserLogs] = useState<ClassificationLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchUserLogs = useCallback(async (userId: number) => {
    setLogsLoading(true);
    try {
      const res = await fetch(`/api/logs?user_id=${userId}`);
      if (!res.ok) throw new Error('Failed to load logs');
      const data = await res.json();
      setUserLogs(data.logs || []);
    } catch {
      setUserLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  const fetchAdminStats = useCallback(async () => {
    setAdminLoading(true);
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to load stats');
      const data = await res.json();
      setAdminStats(data as AdminStats);
    } catch {
      setAdminStats(null);
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchUserLogs(user.id);
    } else {
      setUserLogs([]);
    }
  }, [user, fetchUserLogs]);

  useEffect(() => {
    if (admin) {
      fetchAdminStats();
    } else {
      setAdminStats(null);
    }
  }, [admin, fetchAdminStats]);

  const handleAuthenticated = (account: AuthUser) => {
    if (account.role === 'admin') {
      setAdmin(account);
      setUser(null);
      localStorage.setItem(STORAGE_ADMIN_KEY, JSON.stringify(account));
      localStorage.removeItem(STORAGE_USER_KEY);
      setActiveView('admin');
    } else {
      setUser(account);
      setAdmin(null);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(account));
      localStorage.removeItem(STORAGE_ADMIN_KEY);
      setActiveView('dashboard');
    }
  };

  const handleSignOut = () => {
    setUser(null);
    setAdmin(null);
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_ADMIN_KEY);
    setActiveView('home');
    notify('Signed out.', 'success');
  };

  const handleDeleteLog = async (logId: number) => {
    try {
      const res = await fetch(`/api/logs/${logId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      if (user) fetchUserLogs(user.id);
      if (admin) fetchAdminStats();
      notify('Scan removed.', 'success');
    } catch {
      notify('Could not delete scan.', 'error');
    }
  };

  const handleNavigate = (view: ViewRoute) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleClassified = () => {
    if (user) fetchUserLogs(user.id);
    if (admin) fetchAdminStats();
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        user={user}
        admin={admin}
        onSignOut={handleSignOut}
      />

      {/* Non-intrusive toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-sm font-medium border transition-opacity duration-150 ${
            toast.tone === 'error'
              ? 'bg-red-50 text-red-800 border-red-200'
              : 'bg-ink text-white border-ink'
          }`}
        >
          {toast.text}
        </div>
      )}

      <main className="flex-1">
        {activeView === 'home' && <HomeView onNavigate={handleNavigate} />}

        {activeView === 'classifier' && (
          <ClassifierView user={user} onClassified={handleClassified} onNotify={notify} />
        )}

        {activeView === 'metrics' && <MetricsView />}

        {activeView === 'dashboard' && user && (
          <DashboardView
            user={user}
            logs={userLogs}
            loading={logsLoading}
            onDeleteLog={handleDeleteLog}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'admin' && admin && (
          <AdminView
            admin={admin}
            stats={adminStats}
            loading={adminLoading}
            onRefresh={fetchAdminStats}
            onNotify={notify}
          />
        )}

        {(activeView === 'login' || activeView === 'register' || activeView === 'admin_login') && (
          <AuthView
            mode={activeView}
            onNavigate={handleNavigate}
            onAuthenticated={handleAuthenticated}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-line bg-surface mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <p>© {new Date().getFullYear()} EcoClassify · Automated Waste Classification System</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('classifier')}
              className="hover:text-ink transition-colors"
            >
              Classifier
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('metrics')}
              className="hover:text-ink transition-colors"
            >
              Model Metrics
            </button>
            {!admin && (
              <button
                type="button"
                onClick={() => handleNavigate('admin_login')}
                className="hover:text-ink transition-colors"
              >
                Admin portal
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
