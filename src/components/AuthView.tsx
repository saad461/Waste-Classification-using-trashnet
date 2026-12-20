import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { AuthUser, ViewRoute } from '../types';

interface AuthViewProps {
  mode: 'login' | 'register' | 'admin_login';
  onNavigate: (view: ViewRoute) => void;
  onAuthenticated: (user: AuthUser) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export default function AuthView({ mode, onNavigate, onAuthenticated, onNotify }: AuthViewProps) {
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setError(null);
    setPassword('');
    setConfirm('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Registration failed.');
        }
        resetForm();
        onNotify('Account created. You can now sign in.', 'success');
        onNavigate('login');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Registration failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const role = mode === 'admin_login' ? 'admin' : 'user';
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, role }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid credentials.');
      }
      onAuthenticated(data.user as AuthUser);
      onNotify(role === 'admin' ? 'Signed in to admin console.' : 'Signed in.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'register'
      ? 'Create an account'
      : mode === 'admin_login'
        ? 'Admin sign in'
        : 'Sign in';

  const subtitle =
    mode === 'register'
      ? 'Save your scan history across sessions.'
      : mode === 'admin_login'
        ? 'Review audit logs, feedback, and registered accounts.'
        : 'Access your personal classification history.';

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-surface border border-line rounded-xl p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="auth-username" className="block text-xs font-medium text-muted">
                  Username
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="yourname"
                  className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs font-medium text-muted">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink"
                />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="auth-identifier" className="block text-xs font-medium text-muted">
                Username or email
              </label>
              <input
                id="auth-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={mode === 'admin_login' ? 'admin' : 'user1'}
                className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-muted">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'register' ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink"
            />
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-confirm" className="block text-xs font-medium text-muted">
                Confirm password
              </label>
              <input
                id="auth-confirm"
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink"
              />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-forest rounded-lg hover:bg-forest-hover disabled:opacity-60 transition-colors"
          >
            {loading
              ? 'Please wait…'
              : mode === 'register'
                ? 'Create account'
                : mode === 'admin_login'
                  ? 'Sign in as admin'
                  : 'Sign in'}
          </button>
        </form>

        {/* Quiet demo credentials hint */}
        {mode !== 'register' && (
          <p className="text-xs text-muted border-t border-line pt-4">
            Demo access:{' '}
            <span className="font-mono text-ink">
              {mode === 'admin_login' ? 'admin / adminpassword' : 'user1 / password123'}
            </span>
          </p>
        )}

        {/* Mode switch links */}
        <div className="flex items-center justify-between text-xs text-muted pt-1">
          {mode === 'login' && (
            <>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onNavigate('register');
                }}
                className="hover:text-ink font-medium"
              >
                Create an account
              </button>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onNavigate('admin_login');
                }}
                className="hover:text-ink font-medium"
              >
                Admin sign in
              </button>
            </>
          )}
          {mode === 'register' && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                onNavigate('login');
              }}
              className="hover:text-ink font-medium"
            >
              Already have an account? Sign in
            </button>
          )}
          {mode === 'admin_login' && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                onNavigate('login');
              }}
              className="hover:text-ink font-medium"
            >
              User sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
