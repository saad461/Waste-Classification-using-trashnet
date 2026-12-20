import React, { useState, useMemo } from 'react';
import { Trash2, Search } from 'lucide-react';
import {
  WASTE_CATEGORIES,
  formatRelativeTime,
  type AuthUser,
  type ClassificationLog,
  type ViewRoute,
} from '../types';

interface DashboardViewProps {
  user: AuthUser;
  logs: ClassificationLog[];
  loading: boolean;
  onDeleteLog: (id: number) => void;
  onNavigate: (view: ViewRoute) => void;
}

export default function DashboardView({
  user,
  logs,
  loading,
  onDeleteLog,
  onNavigate,
}: DashboardViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesCategory = categoryFilter === 'All' || log.prediction === categoryFilter;
      const matchesQuery =
        !q ||
        log.filename.toLowerCase().includes(q) ||
        log.prediction.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [logs, query, categoryFilter]);

  const avgConfidence = useMemo(() => {
    if (!logs.length) return null;
    const sum = logs.reduce((acc, l) => acc + l.confidence, 0);
    return `${((sum / logs.length) * 100).toFixed(1)}%`;
  }, [logs]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Classification history</h1>
          <p className="text-sm text-muted mt-1">
            Signed in as {user.username} · {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('classifier')}
          className="inline-flex items-center px-4 py-2.5 text-sm font-semibold text-white bg-forest rounded-lg hover:bg-forest-hover transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Classify new item
        </button>
      </div>

      {/* Clean unboxed summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 py-6 border-y border-line">
        <div>
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">{logs.length}</p>
          <p className="text-xs text-muted mt-1">Total scans</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {avgConfidence ?? '—'}
          </p>
          <p className="text-xs text-muted mt-1">Average confidence</p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {logs.filter((l) => l.feedback === 'Correct').length}
          </p>
          <p className="text-xs text-muted mt-1">Verified accurate</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by file or category"
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted/70"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-lg overflow-x-auto">
          {['All', ...WASTE_CATEGORIES].map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'bg-surface text-ink border border-line/60' : 'text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-xs font-semibold text-muted">
                <th className="py-3 px-5">ID</th>
                <th className="py-3 px-5">Filename</th>
                <th className="py-3 px-5">Prediction</th>
                <th className="py-3 px-5 text-right">Confidence</th>
                <th className="py-3 px-5">Review</th>
                <th className="py-3 px-5 text-right">When</th>
                <th className="py-3 px-5 text-right w-16">
                  <span className="sr-only">Delete</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="py-3.5 px-5">
                      <div className="h-4 bg-canvas rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs text-muted tabular-nums">
                      #{log.id}
                    </td>
                    <td className="py-3 px-5 text-ink font-mono text-xs max-w-[220px] truncate">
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
                        <span className="text-muted">Unreviewed</span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-muted tabular-nums whitespace-nowrap">
                      {formatRelativeTime(log.timestamp)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        className="p-1.5 text-muted hover:text-red-700 rounded transition-colors"
                        aria-label={`Delete scan ${log.id}`}
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-14 px-5 text-center space-y-3">
                    <p className="text-sm font-medium text-ink">
                      {logs.length === 0
                        ? 'No scans recorded yet'
                        : 'No scans match your current filter'}
                    </p>
                    <p className="text-xs text-muted">
                      {logs.length === 0
                        ? 'Upload your first waste image to start tracking classifications.'
                        : 'Try clearing your search term or selecting All categories.'}
                    </p>
                    {logs.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onNavigate('classifier')}
                        className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-forest rounded-lg hover:bg-forest-hover transition-colors"
                      >
                        Open classifier
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
