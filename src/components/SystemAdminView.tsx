import React, { useState } from 'react';
import {
  Shield,
  Users,
  Puzzle,
  Globe,
  Sliders,
  KeyRound,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  AlertTriangle,
  Activity,
  Settings,
} from 'lucide-react';
import { api } from '../api/client';
import { PaymentSecretsCard } from './PaymentSecretsCard';
import { SystemAuditLogView } from './SystemAuditLogView';
import {
  CONFIGURABLE_SITE_PLUGIN_IDS,
  SitePluginsConfigPanel,
} from './SitePluginsConfigPanel';
import { sanitizeCustomHeadHtml } from '../utils/advancedBlocks';
import type {
  CmsStateBundle,
  PermissionKey,
  PluginItem,
  UserAccount,
} from '../types/cms';

interface SystemAdminViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

const PERMISSION_LABELS: Record<PermissionKey, string> = {
  manage_posts: 'Posts',
  manage_pages: 'Pages',
  manage_media: 'Media',
  manage_taxonomies: 'Taxonomies',
  manage_store: 'Store',
  manage_themes: 'Themes',
  manage_plugins: 'Plugins',
  manage_backups: 'Backups',
  manage_users: 'Users',
  manage_settings: 'Settings',
};

export const SystemAdminView: React.FC<SystemAdminViewProps> = ({ state, onStateChange }) => {
  const [tab, setTab] = useState<'security' | 'users' | 'plugins' | 'site' | 'cms' | 'audit'>('security');
  const [secDraft, setSecDraft] = useState(state.securitySettings);
  const [siteDraft, setSiteDraft] = useState(state.siteSettings);
  const [cmsDraft, setCmsDraft] = useState(state.cmsSettings);
  const [notice, setNotice] = useState<string | null>(null);

  // New user form
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newGroupId, setNewGroupId] = useState(state.groups[1]?.id || state.groups[0]?.id || 'grp-editor');

  // New custom plugin form
  const [pluginName, setPluginName] = useState('');
  const [pluginDesc, setPluginDesc] = useState('');
  const [activeConfigPluginId, setActiveConfigPluginId] = useState<string | null>(null);

  // Change admin password form
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPassFields, setShowPassFields] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const newPassStrength = (() => {
    let score = 0;
    const minLen = state.securitySettings.minPasswordLength || 10;
    if (newPass.length >= minLen) score += 25;
    if (newPass.length >= 16) score += 15;
    if (/[A-Z]/.test(newPass)) score += 15;
    if (/[a-z]/.test(newPass)) score += 15;
    if (/\d/.test(newPass)) score += 15;
    if (/[^A-Za-z0-9]/.test(newPass)) score += 15;
    return Math.min(100, score);
  })();

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    if (!currentPass || !newPass) {
      setPassError('Enter your current passphrase and a new passphrase.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassError('New passphrase and confirmation do not match.');
      return;
    }
    setChangingPass(true);
    try {
      const res = await api.changePassword(currentPass, newPass);
      api.setToken(res.token);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      flash('Administrator passphrase updated with scrypt hash and active session rotated.');
    } catch (err) {
      setPassError((err as Error).message || 'Could not update passphrase.');
    } finally {
      setChangingPass(false);
    }
  };

  const toggleGroupPermission = async (groupId: string, key: PermissionKey) => {
    const updated = state.groups.map((g) =>
      g.id === groupId
        ? { ...g, permissions: { ...g.permissions, [key]: !g.permissions[key] } }
        : g
    );
    const res = await api.saveCollection('groups', updated);
    onStateChange(res.state);
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newDisplayName.trim()) return;
    const u: UserAccount = {
      id: `usr-${Date.now()}`,
      username: newUsername.trim().toLowerCase(),
      displayName: newDisplayName.trim(),
      email: newEmail.trim() || `${newUsername.trim()}@verselio.studio`,
      groupId: newGroupId,
      active: true,
      createdAt: new Date().toISOString(),
    };
    const res = await api.saveCollection('users', [...state.users, u]);
    onStateChange(res.state);
    setNewUsername('');
    setNewDisplayName('');
    setNewEmail('');
    flash(`Added user ${u.displayName}.`);
  };

  const togglePlugin = async (id: string) => {
    const next = state.plugins.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p));
    const res = await api.saveCollection('plugins', next);
    onStateChange(res.state);
  };

  const savePluginConfig = async (pluginId: string, config: Record<string, unknown>) => {
    const next = state.plugins.map((p) =>
      p.id === pluginId ? { ...p, config } : p
    );
    const res = await api.saveCollection('plugins', next);
    onStateChange(res.state);
    const plg = state.plugins.find((p) => p.id === pluginId);
    flash(`Saved configuration for "${plg?.name || pluginId}" and rebuilt site preview.`);
  };

  const installPlugin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pluginName.trim()) return;
    const item: PluginItem = {
      id: `plg-${Date.now()}`,
      name: pluginName.trim(),
      version: '1.0.0',
      author: 'Custom Extension',
      category: 'content',
      description: pluginDesc.trim() || 'Custom flat-file extension registered in verselio-store/plugins/.',
      enabled: true,
      config: {},
    };
    const res = await api.saveCollection('plugins', [...state.plugins, item]);
    onStateChange(res.state);
    setPluginName('');
    setPluginDesc('');
    flash(`Registered plugin "${item.name}".`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Security, Access Control, Plugins &amp; Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Post-quantum cryptography, brute-force locker, RBAC groups, Publii plugins, Website &amp; CMS settings
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
        {[
          { id: 'security', label: 'Security Vault', icon: Shield },
          { id: 'users', label: 'Users & Groups', icon: Users },
          { id: 'plugins', label: `Plugins (${state.plugins.filter((p) => p.enabled).length}/${state.plugins.length})`, icon: Puzzle },
          { id: 'site', label: 'Website Settings', icon: Globe },
          { id: 'cms', label: 'CMS Global Settings', icon: Sliders },
          { id: 'audit', label: 'Audit Log & Responses', icon: Activity },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* SECURITY VAULT */}
      {tab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Brute-Force Resistance &amp; Inactivity Locker
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="sec-inactivity" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Inactivity Auto-Lock (Minutes)
                </label>
                <select
                  id="sec-inactivity"
                  value={secDraft.inactivityLockMinutes}
                  onChange={(e) => setSecDraft((s) => ({ ...s, inactivityLockMinutes: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {[1, 5, 10, 15, 30, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} minute{m === 1 ? '' : 's'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sec-max-attempts" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Max Failed Password Attempts
                </label>
                <select
                  id="sec-max-attempts"
                  value={secDraft.maxLoginAttempts}
                  onChange={(e) => setSecDraft((s) => ({ ...s, maxLoginAttempts: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {[3, 5, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} attempts before lockout
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Lockout Cooldown (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={secDraft.lockoutDurationMinutes}
                  onChange={(e) => setSecDraft((s) => ({ ...s, lockoutDurationMinutes: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Min High-Security Passphrase Length
                </label>
                <input
                  type="number"
                  min={8}
                  max={64}
                  value={secDraft.minPasswordLength}
                  onChange={(e) => setSecDraft((s) => ({ ...s, minPasswordLength: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await api.saveCollection('securitySettings', secDraft);
                onStateChange(res.state);
                flash('Security & locker policy updated.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Security Policy
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Post-Quantum Vault &amp; GDPR / CCPA / PECR Compliance
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Cipher Suite</span>
                <span className="font-mono font-medium">{state.securitySettings.pqAlgorithm}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Password KDF</span>
                <span className="font-mono font-medium">{state.securitySettings.kdfAlgorithm}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">ML-KEM-768 Fingerprint</span>
                <span className="font-mono font-medium">{state.securitySettings.keyFingerprint}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">GDPR · CCPA · PECR</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  Native Zero-Cookie &amp; Zero-LocalStorage
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await api.rotatePqKeys();
                onStateChange(res.state);
                flash(`Rotated ML-KEM-768 keypair and re-encrypted all flat files (${res.fingerprint}).`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Rotate Post-Quantum Vault Keys
            </button>
          </div>

          {/* MODIFY ADMINISTRATOR PASSWORD */}
          <form
            onSubmit={handleChangePassword}
            className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-blue-600" />
                  Modify Administrator Passphrase
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Re-hashes your master passphrase with scrypt, seals it inside the PQ vault, and rotates active session tokens.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPassFields((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {showPassFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPassFields ? 'Hide Passphrases' : 'Show Passphrases'}</span>
              </button>
            </div>

            {passError && (
              <div
                role="alert"
                className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{passError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="pw-current"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Current Passphrase
                </label>
                <input
                  id="pw-current"
                  type={showPassFields ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="Enter current passphrase"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="pw-new"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  New Passphrase (min {state.securitySettings.minPasswordLength} chars)
                </label>
                <input
                  id="pw-new"
                  type={showPassFields ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Upper, lower, number, symbol"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  required
                />
                {newPass.length > 0 && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          newPassStrength >= 80
                            ? 'bg-emerald-600'
                            : newPassStrength >= 50
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${newPassStrength}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                      {newPassStrength}%
                    </span>
                  </div>
                )}
              </div>
              <div>
                <label
                  htmlFor="pw-confirm"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Confirm New Passphrase
                </label>
                <input
                  id="pw-confirm"
                  type={showPassFields ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Re-enter new passphrase"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={changingPass}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{changingPass ? 'Updating Passphrase...' : 'Update Master Passphrase'}</span>
            </button>
          </form>
        </div>
      )}

      {/* USERS & GRANULAR RBAC GROUPS */}
      {tab === 'users' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Granular Access Control Matrix (User Groups)
              </h2>
            </div>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4 font-medium">Group</th>
                  {(Object.keys(PERMISSION_LABELS) as PermissionKey[]).map((k) => (
                    <th key={k} className="py-3 px-2 font-medium text-center">
                      {PERMISSION_LABELS[k]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.groups.map((grp) => (
                  <tr key={grp.id}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {grp.name}
                    </td>
                    {(Object.keys(PERMISSION_LABELS) as PermissionKey[]).map((k) => (
                      <td key={k} className="py-3 px-2 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${grp.name} ${PERMISSION_LABELS[k]}`}
                          checked={grp.permissions[k]}
                          disabled={grp.id === 'grp-admin'}
                          onChange={() => toggleGroupPermission(grp.id, k)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={addUser}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
            >
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Add User Account
              </h3>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Username"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                required
              />
              <input
                type="text"
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="Display Name"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                required
              />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={newGroupId}
                onChange={(e) => setNewGroupId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {state.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                Add User
              </button>
            </form>

            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {state.users.map((u) => {
                const grp = state.groups.find((g) => g.id === u.groupId);
                return (
                  <div key={u.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {u.displayName} <span className="font-mono text-xs text-slate-400">@{u.username}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {grp?.name || u.groupId} · {u.email}
                      </div>
                    </div>
                    {u.id !== 'usr-admin' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.saveCollection(
                            'users',
                            state.users.filter((x) => x.id !== u.id)
                          );
                          onStateChange(res.state);
                        }}
                        className="p-1.5 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PLUGINS (Publii-style) */}
      {tab === 'plugins' && (
        <div className="space-y-6">
          {activeConfigPluginId && (() => {
            const targetPlugin = state.plugins.find((p) => p.id === activeConfigPluginId);
            return targetPlugin ? (
              <SitePluginsConfigPanel
                plugin={targetPlugin}
                state={state}
                onSaveConfig={savePluginConfig}
                onClose={() => setActiveConfigPluginId(null)}
              />
            ) : null;
          })()}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
              {state.plugins.map((plg) => {
                const isConfigurable = CONFIGURABLE_SITE_PLUGIN_IDS.has(plg.id);
                const isOpen = activeConfigPluginId === plg.id;
                return (
                  <div
                    key={plg.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-5 flex flex-col justify-between gap-3 ${
                      isOpen
                        ? 'border-blue-600 ring-1 ring-blue-600/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">{plg.name}</div>
                        <input
                          type="checkbox"
                          aria-label={`Toggle plugin ${plg.name}`}
                          checked={plg.enabled}
                          onChange={() => togglePlugin(plg.id)}
                          className="cursor-pointer mt-0.5"
                        />
                      </div>
                      <div className="text-xs text-slate-400 font-mono mt-0.5">
                        v{plg.version} · {plg.category} · {plg.author}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                        {plg.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-medium text-slate-500">
                        {plg.enabled ? 'Active in static pipeline' : 'Disabled'}
                      </span>
                      {isConfigurable && (
                        <button
                          type="button"
                          onClick={() => setActiveConfigPluginId(isOpen ? null : plg.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                            isOpen
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Settings className="w-3 h-3" />
                          <span>{isOpen ? 'Editing' : 'Configure'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          <form
            onSubmit={installPlugin}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Register Flat-File Plugin
            </h2>
            <input
              type="text"
              value={pluginName}
              onChange={(e) => setPluginName(e.target.value)}
              placeholder="Plugin name"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <textarea
              rows={3}
              value={pluginDesc}
              onChange={(e) => setPluginDesc(e.target.value)}
              placeholder="Plugin hook description..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Install Plugin
            </button>
          </form>
          </div>
        </div>
      )}

      {/* WEBSITE SETTINGS (Publii Website Settings + Plyr + Lightbox + RSS Resize + Payment Secrets) */}
      {tab === 'site' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-blog-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Blog Title (Default: Verselio Studio)
                </label>
                <input
                  id="admin-blog-title"
                  type="text"
                  value={siteDraft.siteName}
                  onChange={(e) => setSiteDraft((s) => ({ ...s, siteName: e.target.value }))}
                  placeholder="Verselio Studio"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Canonical Domain URL</label>
                <input
                  type="url"
                  value={siteDraft.siteUrl}
                  onChange={(e) => setSiteDraft((s) => ({ ...s, siteUrl: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">RSS Featured Picture Width (px)</label>
                <input
                  type="number"
                  value={siteDraft.rssImageWidth}
                  onChange={(e) => setSiteDraft((s) => ({ ...s, rssImageWidth: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">RSS Featured Picture Height (px)</label>
                <input
                  type="number"
                  value={siteDraft.rssImageHeight}
                  onChange={(e) => setSiteDraft((s) => ({ ...s, rssImageHeight: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Enable Website Search Feature
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    When disabled, the header search box, Search nav link, search.html, and search-index.json are omitted from exported code.
                  </p>
                </div>
                <input
                  id="admin-search-enabled"
                  type="checkbox"
                  checked={siteDraft.searchEnabled !== false}
                  onChange={(e) => setSiteDraft((s) => ({ ...s, searchEnabled: e.target.checked }))}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Hide Store from Published CMS Output
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    When enabled, store.html, store-data.json, Store buttons, and public checkout scripts are excluded completely.
                  </p>
                </div>
                <input
                  id="admin-store-hidden"
                  type="checkbox"
                  checked={Boolean(siteDraft.storeHidden)}
                  onChange={(e) => setSiteDraft((s) => ({ ...s, storeHidden: e.target.checked }))}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 cursor-pointer shrink-0"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Built-in Plyr Media Player Options
                </div>
                <input
                  type="text"
                  value={siteDraft.plyrConfig.version}
                  onChange={(e) =>
                    setSiteDraft((s) => ({ ...s, plyrConfig: { ...s.plyrConfig, version: e.target.value } }))
                  }
                  placeholder="Plyr engine version tag"
                  className="w-full px-3 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.plyrConfig.captionsDefault}
                    onChange={(e) =>
                      setSiteDraft((s) => ({
                        ...s,
                        plyrConfig: { ...s.plyrConfig, captionsDefault: e.target.checked },
                      }))
                    }
                  />
                  <span>Enable WebVTT captions by default</span>
                </label>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Core Lightbox Gallery Options
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.lightboxConfig.enableZoom}
                    onChange={(e) =>
                      setSiteDraft((s) => ({
                        ...s,
                        lightboxConfig: { ...s.lightboxConfig, enableZoom: e.target.checked },
                      }))
                    }
                  />
                  <span>Enable Zoom controls</span>
                </label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.lightboxConfig.enableSlideshow}
                    onChange={(e) =>
                      setSiteDraft((s) => ({
                        ...s,
                        lightboxConfig: { ...s.lightboxConfig, enableSlideshow: e.target.checked },
                      }))
                    }
                  />
                  <span>Enable Autoplay Slideshow &amp; Thumbnails</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Tag Display Options (End of Posts &amp; Pages)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.showTagsAtPostEnd !== false}
                    onChange={(e) =>
                      setSiteDraft((s) => ({ ...s, showTagsAtPostEnd: e.target.checked }))
                    }
                    className="accent-blue-600"
                  />
                  <span>Show tags at the end of posts (default)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.showTagsAtPageEnd !== false}
                    onChange={(e) =>
                      setSiteDraft((s) => ({ ...s, showTagsAtPageEnd: e.target.checked }))
                    }
                    className="accent-blue-600"
                  />
                  <span>Show tags at the end of pages (default)</span>
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                Individual posts and pages can override this in their editor sidebar. Post card tags are controlled in Post Card Designer.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Continue Reading — Post-to-Post Navigation
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Optional navigation bar at the bottom of each post to jump to previous/next posts or browse by page number.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.postNavigationEnabled !== false}
                    onChange={(e) =>
                      setSiteDraft((s) => ({ ...s, postNavigationEnabled: e.target.checked }))
                    }
                    className="accent-blue-600"
                  />
                  <span>Enable Post Navigation</span>
                </label>
              </div>

              {siteDraft.postNavigationEnabled !== false && (
                <div className="space-y-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'arrows',
                          title: 'Prev / Next Arrows',
                          desc: 'Directional arrow cards for previous & next posts',
                        },
                        {
                          id: 'numbered',
                          title: 'Page Numbering',
                          desc: 'Numbered buttons (1, 2, 3…) to jump to any post',
                        },
                        {
                          id: 'both',
                          title: 'Arrows + Numbering',
                          desc: 'Prev/Next cards paired with numbered archive bar',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = (siteDraft.postNavigationStyle || 'both') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSiteDraft((s) => ({ ...s, postNavigationStyle: opt.id }))
                          }
                          className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {opt.title}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {((siteDraft.postNavigationStyle || 'both') === 'arrows' ||
                    (siteDraft.postNavigationStyle || 'both') === 'both') && (
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteDraft.postNavigationShowTitles !== false}
                        onChange={(e) =>
                          setSiteDraft((s) => ({
                            ...s,
                            postNavigationShowTitles: e.target.checked,
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span>Show Previous &amp; Next post titles on arrow cards</span>
                    </label>
                  )}

                  {/* Miniature live preview */}
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Preview
                    </div>
                    {((siteDraft.postNavigationStyle || 'both') === 'arrows' ||
                      (siteDraft.postNavigationStyle || 'both') === 'both') && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                          <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                            &larr; Previous Post
                          </div>
                          {siteDraft.postNavigationShowTitles !== false && (
                            <div className="text-[11px] font-medium text-slate-800 dark:text-slate-200 truncate mt-0.5">
                              Timber, Concrete &amp; Morning Mist
                            </div>
                          )}
                        </div>
                        <div className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-right">
                          <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                            Next Post &rarr;
                          </div>
                          {siteDraft.postNavigationShowTitles !== false && (
                            <div className="text-[11px] font-medium text-slate-800 dark:text-slate-200 truncate mt-0.5">
                              Post-Quantum Flat-File Security
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {((siteDraft.postNavigationStyle || 'both') === 'numbered' ||
                      (siteDraft.postNavigationStyle || 'both') === 'both') && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1">
                          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500">
                            &larr;
                          </span>
                          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300">
                            1
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold">
                            2
                          </span>
                          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300">
                            3
                          </span>
                          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500">
                            &rarr;
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">Post 2 of 3</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Optional Reading Scroll Progress Bar */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Optional Scroll Progress Bar
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Displays a lightweight GPU-composited reading progress bar across exported pages and posts.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(siteDraft.scrollProgressEnabled)}
                    onChange={(e) =>
                      setSiteDraft((s) => ({ ...s, scrollProgressEnabled: e.target.checked }))
                    }
                    className="accent-blue-600"
                  />
                  <span>Enable Scroll Progress Bar</span>
                </label>
              </div>

              {siteDraft.scrollProgressEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Position
                    </label>
                    <select
                      value={siteDraft.scrollProgressPosition || 'top'}
                      onChange={(e) =>
                        setSiteDraft((s) => ({
                          ...s,
                          scrollProgressPosition: e.target.value as 'top' | 'bottom',
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="top">Top of Viewport</option>
                      <option value="bottom">Bottom of Viewport</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Style
                    </label>
                    <select
                      value={siteDraft.scrollProgressStyle || 'gradient'}
                      onChange={(e) =>
                        setSiteDraft((s) => ({
                          ...s,
                          scrollProgressStyle: e.target.value as 'solid' | 'gradient' | 'glow',
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="solid">Solid Color</option>
                      <option value="gradient">Accent Gradient</option>
                      <option value="glow">Soft Glow</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Height ({siteDraft.scrollProgressHeightPx || 3}px)
                    </label>
                    <input
                      type="range"
                      min={2}
                      max={8}
                      value={siteDraft.scrollProgressHeightPx || 3}
                      onChange={(e) =>
                        setSiteDraft((s) => ({
                          ...s,
                          scrollProgressHeightPx: Number(e.target.value),
                        }))
                      }
                      className="w-full mt-2 accent-blue-600"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Bar Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={siteDraft.scrollProgressColor || '#2563eb'}
                        onChange={(e) =>
                          setSiteDraft((s) => ({ ...s, scrollProgressColor: e.target.value }))
                        }
                        className="h-8 w-10 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(siteDraft.scrollProgressShowPercent)}
                          onChange={(e) =>
                            setSiteDraft((s) => ({
                              ...s,
                              scrollProgressShowPercent: e.target.checked,
                            }))
                          }
                        />
                        <span>Show %</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Custom HTML Lines in <head> */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="custom-head-html-input"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Custom HTML Lines in &lt;head&gt;
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Inject custom &lt;meta&gt;, &lt;link&gt; (verification, favicon, preconnect, rel=&quot;me&quot;), JSON-LD structured data, or &lt;style&gt; rules into the exported site header. Executable scripts are automatically sanitized.
                  </p>
                </div>
                {(() => {
                  const preview = sanitizeCustomHeadHtml(siteDraft.customHeadHtml);
                  return (
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {preview.acceptedCount} valid tag(s)
                      {preview.blockedLines.length > 0 ? ` · ${preview.blockedLines.length} blocked` : ''}
                    </span>
                  );
                })()}
              </div>
              <textarea
                id="custom-head-html-input"
                rows={4}
                value={siteDraft.customHeadHtml || ''}
                onChange={(e) =>
                  setSiteDraft((s) => ({ ...s, customHeadHtml: e.target.value }))
                }
                placeholder={'<meta name="theme-color" content="#0f172a" />\n<link rel="me" href="https://mastodon.social/@verselio" />'}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {(() => {
                const check = sanitizeCustomHeadHtml(siteDraft.customHeadHtml);
                if (check.blockedLines.length === 0) return null;
                return (
                  <div className="p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5">
                    {check.blockedLines.map((msg, i) => (
                      <div key={i}>{msg}</div>
                    ))}
                  </div>
                );
              })()}
            </div>

            <button
              type="button"
              onClick={async () => {
                const res = await api.saveCollection('siteSettings', siteDraft);
                onStateChange(res.state);
                flash('Website settings saved.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Website Settings
            </button>
          </div>

          <PaymentSecretsCard onSaved={flash} />
        </div>
      )}

      {/* CMS GLOBAL SETTINGS */}
      {tab === 'cms' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Control Panel Theme
              </label>
              <select
                value={cmsDraft.controlPanelTheme}
                onChange={(e) =>
                  setCmsDraft((c) => ({ ...c, controlPanelTheme: e.target.value as 'light' | 'dark' }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="light">Light (Statamic Crisp)</option>
                <option value="dark">Dark (Midnight Slate)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Flat-File Compression
              </label>
              <select
                value={cmsDraft.compressionMethod}
                onChange={(e) =>
                  setCmsDraft((c) => ({ ...c, compressionMethod: e.target.value as 'gzip' | 'brotli' }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="gzip">Gzip (Fast CPU)</option>
                <option value="brotli">Brotli (Max Disk Savings)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Compression Level ({cmsDraft.compressionLevel})
              </label>
              <input
                type="range"
                min={1}
                max={9}
                value={cmsDraft.compressionLevel}
                onChange={(e) => setCmsDraft((c) => ({ ...c, compressionLevel: Number(e.target.value) }))}
                className="verselio-range w-full mt-2"
              />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cmsDraft.monthlyFolderStorage}
                onChange={(e) => setCmsDraft((c) => ({ ...c, monthlyFolderStorage: e.target.checked }))}
              />
              <span>Store content in separate monthly folders (content/YYYY-MM/)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cmsDraft.minifyStaticHtml}
                onChange={(e) => setCmsDraft((c) => ({ ...c, minifyStaticHtml: e.target.checked }))}
              />
              <span>Minify exported HTML5 output for faster delivery</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cmsDraft.stripObsoleteJs}
                onChange={(e) => setCmsDraft((c) => ({ ...c, stripObsoleteJs: e.target.checked }))}
              />
              <span>HTML5 Throughout — Strip obsolete JavaScript from static exports</span>
            </label>
          </div>

          <button
            type="button"
            onClick={async () => {
              const res = await api.saveCollection('cmsSettings', cmsDraft);
              onStateChange(res.state);
              flash('CMS global settings saved.');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save CMS Settings
          </button>
        </div>
      )}

      {/* SYSTEM AUDIT LOG & SERVER RESPONSES */}
      {tab === 'audit' && <SystemAuditLogView compact />}
    </div>
  );
};
