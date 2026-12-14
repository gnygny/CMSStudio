import React, { useState } from 'react';
import { Lock, KeyRound, Eye, EyeOff, AlertTriangle, Activity, Moon, Sun } from 'lucide-react';
import type { AuthStatusResponse } from '../api/client';
import { PWAInstallButton } from './CrossPlatformInstall';
import { ConnectionDiagnosticsPanel } from './SystemAuditLogView';

interface AuthGateProps {
  mode: 'setup' | 'login' | 'locked';
  status: AuthStatusResponse | null;
  usernameHint?: string;
  isDark?: boolean;
  onToggleTheme?: () => void;
  onSetup: (username: string, password: string) => Promise<void>;
  onLogin: (username: string, password: string) => Promise<void>;
  onUnlock: (password: string) => Promise<void>;
  onLogout?: () => void;
}

function measureStrength(pass: string, minLen: number) {
  let score = 0;
  if (pass.length >= minLen) score += 25;
  if (pass.length >= 16) score += 15;
  if (/[A-Z]/.test(pass)) score += 15;
  if (/[a-z]/.test(pass)) score += 15;
  if (/\d/.test(pass)) score += 15;
  if (/[^A-Za-z0-9]/.test(pass)) score += 15;
  return Math.min(100, score);
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode,
  status,
  usernameHint = 'admin',
  isDark = false,
  onToggleTheme,
  onSetup,
  onLogin,
  onUnlock,
  onLogout,
}) => {
  const [username, setUsername] = useState(usernameHint);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const minLen = status?.minPasswordLength ?? 10;
  const strength = measureStrength(password, minLen);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError('Passphrase is required.');
      return;
    }
    if (mode === 'setup' && password !== confirmPassword) {
      setError('Passphrases do not match.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'setup') {
        await onSetup(username, password);
      } else if (mode === 'login') {
        await onLogin(username, password);
      } else {
        await onUnlock(password);
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError((err as Error).message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    mode === 'setup'
      ? 'Initialize Verselio Vault'
      : mode === 'locked'
        ? 'Session Locked'
        : 'Sign in to Verselio';

  const subtitle =
    mode === 'setup'
      ? 'Claim primary administrator access. Your master passphrase is hashed with scrypt and protects post-quantum encrypted flat files.'
      : mode === 'locked'
        ? 'Your control panel locked automatically to protect the vault. Re-enter your passphrase to resume.'
        : 'Zero-cookie in-memory authentication protected by brute-force resistance.';

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6 pt-safe pb-safe">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-8">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
              {mode === 'locked' ? (
                <Lock className="w-5 h-5" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4.5 6.5L12 18.5L19.5 6.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M9.5 6.5L12 11L14.5 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verselio Flat-File CMS
              </p>
            </div>
          </div>
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              data-vsl-theme-toggle="true"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          )}
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
          {subtitle}
        </p>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'locked' && (
            <div>
              <label
                htmlFor="vault-username"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Administrator Username
              </label>
              <input
                id="vault-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>
          )}

          <div>
            <label
              htmlFor="vault-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {mode === 'setup' ? 'Master Passphrase' : 'Passphrase'}
            </label>
            <div className="relative">
              <input
                id="vault-password"
                type={showPass ? 'text' : 'password'}
                autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'setup' ? 'Min 10 chars, upper, lower, number, symbol' : 'Enter passphrase'}
                className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
              <button
                type="button"
                aria-label={showPass ? 'Hide passphrase' : 'Show passphrase'}
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'setup' && (
            <>
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>Passphrase strength</span>
                  <span className="font-mono tabular-nums">{strength}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      strength >= 80 ? 'bg-emerald-600' : strength >= 50 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${strength}%` }}
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="vault-password-confirm"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm Master Passphrase
                </label>
                <input
                  id="vault-password-confirm"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter master passphrase"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {submitting
                ? 'Verifying...'
                : mode === 'setup'
                  ? 'Initialize & Unlock Vault'
                  : mode === 'locked'
                    ? 'Unlock Session'
                    : 'Sign In'}
            </span>
          </button>

          {mode === 'locked' && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer"
            >
              Sign out completely
            </button>
          )}
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span>Vault Encryption</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                {status?.pqAlgorithm || 'ML-KEM-768 + AES-256-GCM'}
              </span>
            </div>
            {status?.keyFingerprint && (
              <div className="flex items-center justify-between gap-2">
                <span>Key Fingerprint</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {status.keyFingerprint.slice(0, 14)}…
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span>Browser Storage</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                Zero cookies · Zero localStorage
              </span>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-between gap-2 flex-wrap">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setShowDiagnostics((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{showDiagnostics ? 'Hide Server Responses' : 'Recent Server Responses'}</span>
            </button>
          </div>
          {showDiagnostics && (
            <ConnectionDiagnosticsPanel onRetry={() => setShowDiagnostics(true)} />
          )}
        </div>
      </div>
    </div>
  );
};
