import React, { useState, useMemo } from 'react';
import { Download, Check, X, Search, Trash2 } from 'lucide-react';
import {
  WASTE_CATEGORIES,
  formatRelativeTime,
  type AdminStats,
  type AuthUser,
} from '../types';

interface AdminViewProps {
  admin: AuthUser;
  stats: AdminStats | null;
  loading: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

type AdminSection = 'overview' | 'logs' | 'users';

export default function AdminView({ admin, stats, loading, onRefresh, onNotify }: AdminViewProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [logQuery, setLogQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Add user form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [submitting, setSubmitting] = useState(false);

  const filteredLogs = useMemo(() => {
    if (!stats) return [];
    const q = logQuery.trim().toLowerCase();
    return stats.recent_logs.filter((log) => {
      const matchCat = categoryFilter === 'All' || log.prediction === categoryFilter;
      const matchQ =
        !q ||
        log.filename.toLowerCase().includes(q) ||
        log.prediction.toLowerCase().includes(q) ||
        String(log.id).includes(q);
      return matchCat && matchQ;
    });
  }, [stats, logQuery, categoryFilter]);

  const maxCategoryCount = useMemo(() => {
    if (!stats) return 1;
    const values = Object.values(stats.category_counts);
    return Math.max(1, ...values);
  }, [stats]);

  const handleFeedback = async (logId: number, value: 'Correct' | 'Incorrect') => {
    try {
      const res = await fetch(`/api/admin/feedback/${logId}/${value}`, { method: 'POST' });
      if (!res.ok) throw new Error('Update failed');
      onRefresh();
      onNotify(`Log #${logId} marked ${value.toLowerCase()}.`, 'success');
    } catch {
      onNotify('Failed to update feedback.', 'error');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not create account.');
      setUsername('');
      setEmail('');
      setPassword('');
      setRole('user');
      onRefresh();
      onNotify(`Account "${data.user.username}" created.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create user.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId: number, name: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      onRefresh();
      onNotify(`Removed account "${name}".`, 'success');
    } catch {
      onNotify('Failed to delete user.', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Admin console</h1>
          <p className="text-sm text-muted mt-1">
            Signed in as {admin.username} · Review logs, feedback, and user accounts.
          </p>
        </div>

        <a
          href="/api/admin/export"
          download="classification_logs.csv"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink bg-surface border border-line rounded-lg hover:bg-canvas transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </a>
      </div>

      {/* Segmented Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-lg w-fit">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'logs', label: 'Audit logs' },
            { id: 'users', label: 'Users' },
          ] as Array<{ id: AdminSection; label: string }>
        ).map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                active ? 'bg-surface text-ink border border-line/60' : 'text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading && !stats ? (
        <div className="h-64 bg-surface border border-line rounded-xl animate-pulse" />
      ) : !stats ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-ink">Unable to load admin statistics</p>
          <button
            type="button"
            onClick={onRefresh}
            className="text-sm font-medium text-forest hover:underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-6 border-y border-line">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
                    {stats.total_logs}
                  </p>
                  <p className="text-xs text-muted mt-1">Total classifications</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
                    {stats.total_users}
                  </p>
                  <p className="text-xs text-muted mt-1">Registered users</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
                    {stats.reviewed_count}
                  </p>
                  <p className="text-xs text-muted mt-1">Reviewed logs</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-forest tabular-nums">
                    {stats.reviewed_count > 0
                      ? `${Math.round((stats.verified_count / stats.reviewed_count) * 100)}%`
                      : '—'}
                  </p>
                  <p className="text-xs text-muted mt-1">Reviewer agreement</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Category Distribution (pure CSS bars — zero chart bundle bloat) */}
                <section className="bg-surface border border-line rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-ink">Class distribution</h2>
                    <p className="text-xs text-muted mt-0.5">
                      Count of logged predictions across waste categories.
                    </p>
                  </div>
                  <div className="space-y-3">
                    {WASTE_CATEGORIES.map((cls) => {
                      const count = stats.category_counts[cls] || 0;
                      const width = Math.round((count / maxCategoryCount) * 100);
                      return (
                        <div key={cls} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-ink">{cls}</span>
                            <span className="font-mono tabular-nums text-muted">{count}</span>
                          </div>
                          <div className="h-2 w-full bg-canvas rounded-full overflow-hidden">
                            <div
                              className="h-full bg-forest rounded-full transition-all duration-300"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Actual Model Plot Preview */}
                <section className="bg-surface border border-line rounded-xl p-6 space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-ink">Model confusion matrix</h2>
                    <p className="text-xs text-muted mt-0.5">
                      Baseline EfficientNetB3 evaluation across 2,111 test images.
                    </p>
                  </div>
                  <div className="rounded-lg overflow-hidden bg-white border border-line/60">
                    <img
                      src="/static/images/confusion_matrix.png"
                      alt="EfficientNetB3 confusion matrix heatmap"
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain max-h-64 mx-auto"
                    />
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* AUDIT LOGS */}
          {section === 'logs' && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={logQuery}
                    onChange={(e) => setLogQuery(e.target.value)}
                    placeholder="Search filename, class, or ID"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted/70"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-lg overflow-x-auto">
                  {['All', ...WASTE_CATEGORIES].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                        categoryFilter === cat
                          ? 'bg-surface text-ink border border-line/60'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-surface border border-line rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-line bg-canvas text-xs font-semibold text-muted">
                        <th className="py-3 px-5">ID</th>
                        <th className="py-3 px-5">Filename</th>
                        <th className="py-3 px-5">Prediction</th>
                        <th className="py-3 px-5 text-right">Confidence</th>
                        <th className="py-3 px-5">Feedback</th>
                        <th className="py-3 px-5 text-right">When</th>
                        <th className="py-3 px-5 text-right">Verify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredLogs.length > 0 ? (
                        filteredLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-canvas/60 transition-colors">
                            <td className="py-3 px-5 font-mono text-xs text-muted tabular-nums">
                              #{log.id}
                            </td>
                            <td className="py-3 px-5 font-mono text-xs text-ink max-w-[200px] truncate">
                              {log.filename}
                            </td>
                            <td className="py-3 px-5 font-medium text-ink">{log.prediction}</td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-ink">
                              {(log.confidence * 100).toFixed(1)}%
                            </td>
                            <td className="py-3 px-5 text-xs">
                              {log.feedback === 'Correct' ? (
                                <span className="text-forest font-medium">Correct</span>
                              ) : log.feedback === 'Incorrect' ? (
                                <span className="text-red-700 font-medium">Incorrect</span>
                              ) : (
                                <span className="text-muted">Pending</span>
                              )}
                            </td>
                            <td className="py-3 px-5 text-right text-xs text-muted tabular-nums whitespace-nowrap">
                              {formatRelativeTime(log.timestamp)}
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(log.id, 'Correct')}
                                  aria-label={`Mark log ${log.id} correct`}
                                  title="Mark correct"
                                  className="p-1.5 rounded text-muted hover:text-forest hover:bg-forest-soft transition-colors"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(log.id, 'Incorrect')}
                                  aria-label={`Mark log ${log.id} incorrect`}
                                  title="Mark incorrect"
                                  className="p-1.5 rounded text-muted hover:text-red-700 hover:bg-red-50 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-sm text-muted">
                            No logs match the current filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* USERS */}
          {section === 'users' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <section className="lg:col-span-4 bg-surface border border-line rounded-xl p-6 space-y-5">
                <h2 className="text-base font-semibold text-ink">Create account</h2>
                <form onSubmit={handleAddUser} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="admin-new-username" className="block text-xs font-medium text-muted">
                      Username
                    </label>
                    <input
                      id="admin-new-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="admin-new-email" className="block text-xs font-medium text-muted">
                      Email
                    </label>
                    <input
                      id="admin-new-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="admin-new-password" className="block text-xs font-medium text-muted">
                      Password
                    </label>
                    <input
                      id="admin-new-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="admin-new-role" className="block text-xs font-medium text-muted">
                      Role
                    </label>
                    <select
                      id="admin-new-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'user' | 'admin')}
                      className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-forest rounded-lg hover:bg-forest-hover disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Creating…' : 'Create account'}
                  </button>
                </form>
              </section>

              <section className="lg:col-span-8 bg-surface border border-line rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink">Registered accounts</h2>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {stats.users.length} total
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-line bg-canvas text-xs font-semibold text-muted">
                        <th className="py-3 px-5">ID</th>
                        <th className="py-3 px-5">Username</th>
                        <th className="py-3 px-5">Email</th>
                        <th className="py-3 px-5">Role</th>
                        <th className="py-3 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {stats.users.map((u) => (
                        <tr key={u.id} className="hover:bg-canvas/60 transition-colors">
                          <td className="py-3 px-5 font-mono text-xs text-muted tabular-nums">
                            #{u.id}
                          </td>
                          <td className="py-3 px-5 font-medium text-ink">{u.username}</td>
                          <td className="py-3 px-5 text-muted">{u.email}</td>
                          <td className="py-3 px-5 capitalize text-ink">{u.role}</td>
                          <td className="py-3 px-5 text-right">
                            {u.id === admin.id ? (
                              <span className="text-xs text-muted">Current</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u.id, u.username)}
                                className="p-1.5 text-muted hover:text-red-700 rounded transition-colors"
                                aria-label={`Delete user ${u.username}`}
                                title="Delete account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
