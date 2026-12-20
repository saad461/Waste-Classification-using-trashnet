import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AuthUser, ViewRoute } from '../types';

interface NavbarProps {
  activeView: ViewRoute;
  onNavigate: (view: ViewRoute) => void;
  user: AuthUser | null;
  admin: AuthUser | null;
  onSignOut: () => void;
}

export default function Navbar({ activeView, onNavigate, user, admin, onSignOut }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; view: ViewRoute }> = [
    { label: 'Home', view: 'home' },
    { label: 'Classifier', view: 'classifier' },
    { label: 'Model Metrics', view: 'metrics' },
  ];

  if (user) {
    navItems.push({ label: 'History', view: 'dashboard' });
  }
  if (admin) {
    navItems.push({ label: 'Admin', view: 'admin' });
  }

  const handleNav = (view: ViewRoute) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:rounded"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#146C43"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-2.741l3.52-6.175a1.83 1.83 0 0 1 3.14 0l3.52 6.175A1.83 1.83 0 0 1 11.955 19H9" />
            <path d="M12 15l4.5-8" />
            <path d="M16.5 12h3.68a1.83 1.83 0 0 0 1.57-2.741l-3.52-6.175a1.83 1.83 0 0 0-3.14 0l-2.05 3.595" />
          </svg>
          <span>EcoClassify</span>
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-forest"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user || admin ? (
            <button
              type="button"
              onClick={onSignOut}
              className="hidden md:inline-flex items-center px-4 py-2 text-sm font-medium text-ink bg-surface border border-line rounded-lg hover:bg-canvas transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="hidden md:inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-forest rounded-lg hover:bg-forest-hover transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink hover:bg-canvas transition-colors"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Lightweight mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-line bg-surface px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-forest-soft text-forest' : 'text-ink hover:bg-canvas'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-line">
            {user || admin ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
              >
                Sign out ({admin ? admin.username : user?.username})
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white bg-forest rounded-lg hover:bg-forest-hover transition-colors"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('admin_login')}
                  className="w-full px-4 py-2.5 text-sm font-medium text-ink bg-canvas rounded-lg hover:bg-line/50 transition-colors"
                >
                  Admin portal
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
