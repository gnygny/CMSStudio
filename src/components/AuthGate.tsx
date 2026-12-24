import React, { useState } from 'react';
import {
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  AlertTriangle,
  Activity,
  Moon,
  Sun,
  FolderOpen,
  FolderPlus,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Trash2,
  X,
} from 'lucide-react';
import type { AuthStatusResponse, CmsWorkspaceSummary } from '../api/client';
import { VerselioLogo } from './VerselioLogo';
import { PWAInstallButton } from './CrossPlatformInstall';
import { ConnectionDiagnosticsPanel } from './SystemAuditLogView';

interface AuthGateProps {
  mode: 'setup' | 'login' | 'locked';
  status: AuthStatusResponse | null;
  workspaces?: CmsWorkspaceSummary[];
  activeWorkspaceId?: string;
  initialShowWorkspacePicker?: boolean;
  usernameHint?: string;
  isDark?: boolean;
  onToggleTheme?: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  onSelectWorkspace?: (workspaceId: string) => Promise<void>;
  onCreateWorkspace?: (name: string, slug?: string) => Promise<void>;
  onUnlockDeleteWorkspace?: (
    workspaceId: string,
    passphrase: string
  ) => Promise<{
    unlocked: boolean;
    deleteToken: string;
    expiresInSec: number;
    workspace: {
      id: string;
      name: string;
      folderName: string;
      postCount: number;
      pageCount: number;
      mediaCount: number;
    };
  }>;
  onDeleteWorkspace?: (workspaceId: string, deleteToken: string) => Promise<void>;
  onCloneWorkspace?: (
    workspaceId: string,
    passphrase: string,
    name: string,
    slug?: string
  ) => Promise<void>;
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

function previewFolderSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode,
  status,
  workspaces = [],
  activeWorkspaceId,
  initialShowWorkspacePicker = false,
  usernameHint = 'admin',
  isDark = false,
  onToggleTheme,
  onSelectWorkspace,
  onCreateWorkspace,
  onUnlockDeleteWorkspace,
  onDeleteWorkspace,
  onCloneWorkspace,
  onSetup,
  onLogin,
  onUnlock,
  onLogout,
}) => {
  const canPickWorkspace = mode !== 'locked' && Boolean(onSelectWorkspace && onCreateWorkspace);
  const [step, setStep] = useState<'workspace' | 'auth'>(
    canPickWorkspace && initialShowWorkspacePicker && workspaces.length > 0 ? 'workspace' : 'auth'
  );
  const [creatingNew, setCreatingNew] = useState(false);
  const [newCmsName, setNewCmsName] = useState('');
  const [newCmsSlug, setNewCmsSlug] = useState('');
  const [workspaceBusyId, setWorkspaceBusyId] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [workspaceNotice, setWorkspaceNotice] = useState<string | null>(null);

  // Clone CMS modal state
  const [cloneTarget, setCloneTarget] = useState<CmsWorkspaceSummary | null>(null);
  const [cloneName, setCloneName] = useState('');
  const [cloneSlug, setCloneSlug] = useState('');
  const [clonePassphrase, setClonePassphrase] = useState('');
  const [cloneBusy, setCloneBusy] = useState(false);

  // Two-step Delete CMS state (Step 1: Passphrase unlock -> Step 2: Explicit confirmation)
  const [deleteTarget, setDeleteTarget] = useState<CmsWorkspaceSummary | null>(null);
  const [deletePassphrase, setDeletePassphrase] = useState('');
  const [deleteToken, setDeleteToken] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [username, setUsername] = useState(usernameHint);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const activeWorkspace =
    workspaces.find((w) => w.id === (activeWorkspaceId || status?.activeWorkspace?.id)) ||
    workspaces[0];

  const minLen = status?.minPasswordLength ?? 10;
  const strength = measureStrength(password, minLen);

  const closeWorkspaceActionDialogs = () => {
    setCloneTarget(null);
    setClonePassphrase('');
    setCloneName('');
    setCloneSlug('');
    setDeleteTarget(null);
    setDeletePassphrase('');
    setDeleteToken(null);
  };

  const handleChooseWorkspace = async (workspaceId: string) => {
    if (!onSelectWorkspace) return;
    setWorkspaceError(null);
    setWorkspaceNotice(null);
    setWorkspaceBusyId(workspaceId);
    try {
      await onSelectWorkspace(workspaceId);
      setStep('auth');
      setError(null);
    } catch (err) {
      setWorkspaceError((err as Error).message || 'Could not switch CMS workspace.');
    } finally {
      setWorkspaceBusyId(null);
    }
  };

  const handleCreateNewWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateWorkspace) return;
    setWorkspaceError(null);
    setWorkspaceNotice(null);
    if (newCmsName.trim().length < 2) {
      setWorkspaceError('Please enter a CMS name (at least 2 characters).');
      return;
    }
    setWorkspaceBusyId('__create__');
    try {
      await onCreateWorkspace(newCmsName.trim(), newCmsSlug.trim() || undefined);
      setNewCmsName('');
      setNewCmsSlug('');
      setCreatingNew(false);
      setStep('auth');
      setError(null);
    } catch (err) {
      setWorkspaceError((err as Error).message || 'Could not create new CMS folder.');
    } finally {
      setWorkspaceBusyId(null);
    }
  };

  const openCloneDialog = (ws: CmsWorkspaceSummary) => {
    setCreatingNew(false);
    setDeleteTarget(null);
    setDeleteToken(null);
    setDeletePassphrase('');
    setWorkspaceError(null);
    setWorkspaceNotice(null);
    setCloneTarget(ws);
    setCloneName(`${ws.name} Copy`);
    setCloneSlug('');
    setClonePassphrase('');
  };

  const handleCloneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneTarget || !onCloneWorkspace) return;
    setWorkspaceError(null);
    setWorkspaceNotice(null);
    if (!clonePassphrase) {
      setWorkspaceError('Passphrase is required to clone this CMS.');
      return;
    }
    if (cloneName.trim().length < 2) {
      setWorkspaceError('Please enter a name (at least 2 characters) for the cloned CMS.');
      return;
    }
    setCloneBusy(true);
    try {
      await onCloneWorkspace(
        cloneTarget.id,
        clonePassphrase,
        cloneName.trim(),
        cloneSlug.trim() || undefined
      );
      const createdName = cloneName.trim();
      closeWorkspaceActionDialogs();
      setWorkspaceNotice(`Cloned "${cloneTarget.name}" into "${createdName}" with all content.`);
    } catch (err) {
      setWorkspaceError((err as Error).message || 'Could not clone CMS.');
    } finally {
      setCloneBusy(false);
    }
  };

  const openDeleteDialog = (ws: CmsWorkspaceSummary) => {
    setCreatingNew(false);
    setCloneTarget(null);
    setClonePassphrase('');
    setWorkspaceError(null);
    setWorkspaceNotice(null);
    setDeleteTarget(ws);
    setDeletePassphrase('');
    setDeleteToken(null);
  };

  const handleUnlockDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget || !onUnlockDeleteWorkspace) return;
    setWorkspaceError(null);
    setWorkspaceNotice(null);
    if (!deletePassphrase) {
      setWorkspaceError('Enter the CMS passphrase to unlock deletion.');
      return;
    }
    setDeleteBusy(true);
    try {
      const res = await onUnlockDeleteWorkspace(deleteTarget.id, deletePassphrase);
      setDeleteToken(res.deleteToken);
      setDeletePassphrase('');
    } catch (err) {
      setWorkspaceError((err as Error).message || 'Invalid passphrase for this CMS.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !deleteToken || !onDeleteWorkspace) return;
    setWorkspaceError(null);
    setDeleteBusy(true);
    try {
      const deletedName = deleteTarget.name;
      await onDeleteWorkspace(deleteTarget.id, deleteToken);
      closeWorkspaceActionDialogs();
      setWorkspaceNotice(`Deleted CMS "${deletedName}" and its folder permanently.`);
    } catch (err) {
      setWorkspaceError((err as Error).message || 'Could not delete CMS.');
    } finally {
      setDeleteBusy(false);
    }
  };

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
    step === 'workspace'
      ? 'Select or Create a CMS'
      : mode === 'setup'
        ? 'Initialize Verselio Vault'
        : mode === 'locked'
          ? 'Session Locked'
          : 'Sign in to Verselio';

  const subtitle =
    step === 'workspace'
      ? 'Each CMS runs inside its own isolated flat-file folder with independent posts, pages, media, themes, and post-quantum encryption keys.'
      : mode === 'setup'
        ? 'Claim primary administrator access. Your master passphrase is hashed with scrypt and protects post-quantum encrypted flat files.'
        : mode === 'locked'
          ? 'Your control panel locked automatically to protect the vault. Re-enter your passphrase to resume.'
          : 'Zero-cookie in-memory authentication protected by brute-force resistance.';

  const computedSlugPreview = previewFolderSlug(newCmsSlug || newCmsName) || 'my-cms';

  const workspaceIconTones = [
    'bg-indigo-100/90 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
    'bg-sky-100/90 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
    'bg-emerald-100/90 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
    'bg-violet-100/90 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300',
    'bg-amber-100/90 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
    'bg-rose-100/90 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
  ];

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-indigo-50/40 to-cyan-50/30 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/30 flex items-center justify-center p-4 sm:p-6 pt-safe pb-safe">
      <div
        className={`w-full ${
          step === 'workspace' ? 'max-w-2xl' : 'max-w-md'
        } bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-8 shadow-sm`}
      >
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <VerselioLogo
              size={46}
              label="Verselio"
              className="drop-shadow-sm"
            />
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {title}
              </h1>
              <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                Verselio Flat-File Studio
              </p>
            </div>
          </div>
          {onToggleTheme && (
            <button
              type="button"
              onClick={(e) => onToggleTheme(e)}
              data-vsl-theme-toggle="true"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
              )}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          )}
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
          {subtitle}
        </p>

        {/* STEP 1: MULTI-CMS WORKSPACE CHOOSER */}
        {step === 'workspace' && canPickWorkspace ? (
          <div className="space-y-4">
            {workspaceError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{workspaceError}</span>
              </div>
            )}

            {workspaceNotice && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{workspaceNotice}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Existing CMS Folders ({workspaces.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  closeWorkspaceActionDialogs();
                  setCreatingNew((v) => !v);
                  setWorkspaceError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{creatingNew ? 'Cancel New CMS' : 'Create New CMS'}</span>
              </button>
            </div>

            {creatingNew && (
              <form
                onSubmit={handleCreateNewWorkspace}
                className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-3"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Create a New Isolated CMS Instance
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="new-cms-name"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      CMS / Site Name
                    </label>
                    <input
                      id="new-cms-name"
                      type="text"
                      value={newCmsName}
                      onChange={(e) => setNewCmsName(e.target.value)}
                      placeholder="e.g. Atelier Magazine"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-cms-folder"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Folder Name (optional)
                    </label>
                    <input
                      id="new-cms-folder"
                      type="text"
                      value={newCmsSlug}
                      onChange={(e) => setNewCmsSlug(e.target.value)}
                      placeholder={computedSlugPreview}
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Folder: verselio-workspaces/{computedSlugPreview}/
                  </span>
                  <button
                    type="submit"
                    disabled={workspaceBusyId === '__create__'}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium disabled:opacity-60 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>
                      {workspaceBusyId === '__create__' ? 'Creating Folder...' : 'Create & Open CMS'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* CLONE CMS PANEL (Requires Source Passphrase) */}
            {cloneTarget && (
              <form
                onSubmit={handleCloneSubmit}
                className="p-4 rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <Copy className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Clone CMS: {cloneTarget.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={closeWorkspaceActionDialogs}
                    aria-label="Cancel clone"
                    className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Duplicates all posts, pages, media, themes, and settings from{' '}
                  <span className="font-mono">{cloneTarget.folderName}/</span>. Enter this CMS&apos;s
                  passphrase to authorize duplication.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="clone-cms-name"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      New Cloned CMS Name
                    </label>
                    <input
                      id="clone-cms-name"
                      type="text"
                      value={cloneName}
                      onChange={(e) => setCloneName(e.target.value)}
                      placeholder="e.g. Site Copy"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="clone-cms-slug"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      New Folder Name (optional)
                    </label>
                    <input
                      id="clone-cms-slug"
                      type="text"
                      value={cloneSlug}
                      onChange={(e) => setCloneSlug(e.target.value)}
                      placeholder={previewFolderSlug(cloneName) || 'cloned-cms'}
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="clone-cms-passphrase"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Passphrase for &ldquo;{cloneTarget.name}&rdquo;
                  </label>
                  <input
                    id="clone-cms-passphrase"
                    type="password"
                    autoComplete="current-password"
                    value={clonePassphrase}
                    onChange={(e) => setClonePassphrase(e.target.value)}
                    placeholder="Enter CMS passphrase to duplicate"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    required
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeWorkspaceActionDialogs}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={cloneBusy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{cloneBusy ? 'Cloning CMS...' : 'Verify & Clone CMS'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TWO-STEP DELETE CMS PANEL (Step 1: Passphrase Unlock -> Step 2: Explicit Confirmation) */}
            {deleteTarget && (
              <div className="p-4 rounded-xl border border-red-300 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-800 dark:text-red-300">
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {deleteToken
                        ? `Confirm Permanent Delete: ${deleteTarget.name}`
                        : `Unlock Delete for: ${deleteTarget.name}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={closeWorkspaceActionDialogs}
                    aria-label="Cancel delete"
                    className="p-1 rounded text-red-500 hover:text-red-800 dark:hover:text-red-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!deleteToken ? (
                  <form onSubmit={handleUnlockDeleteSubmit} className="space-y-3">
                    <p className="text-[11px] text-red-700 dark:text-red-300">
                      Step 1 of 2 — Enter the passphrase for{' '}
                      <strong>{deleteTarget.name}</strong> to unlock deletion of folder{' '}
                      <span className="font-mono">{deleteTarget.folderName}/</span>.
                    </p>
                    <div>
                      <label
                        htmlFor="delete-cms-passphrase"
                        className="block text-[11px] font-medium text-red-800 dark:text-red-200 mb-1"
                      >
                        CMS Passphrase
                      </label>
                      <input
                        id="delete-cms-passphrase"
                        type="password"
                        autoComplete="current-password"
                        value={deletePassphrase}
                        onChange={(e) => setDeletePassphrase(e.target.value)}
                        placeholder="Enter passphrase to unlock delete"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        required
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={closeWorkspaceActionDialogs}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={deleteBusy}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{deleteBusy ? 'Verifying...' : 'Unlock Delete'}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg bg-red-100/80 dark:bg-red-950/70 border border-red-300 dark:border-red-800 text-xs text-red-900 dark:text-red-200 space-y-1">
                      <p className="font-semibold">
                        Step 2 of 2 — Passphrase verified. Confirm permanent deletion?
                      </p>
                      <p className="text-[11px] leading-relaxed">
                        This will permanently erase <strong>{deleteTarget.name}</strong> (
                        <span className="font-mono">{deleteTarget.folderName}/</span>) including all{' '}
                        {deleteTarget.postCount} posts, {deleteTarget.pageCount} pages,{' '}
                        {deleteTarget.mediaCount} media files, backups, and encrypted vault keys.
                        This action cannot be undone.
                      </p>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={closeWorkspaceActionDialogs}
                        disabled={deleteBusy}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Keep CMS
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleConfirmDelete()}
                        disabled={deleteBusy}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deleteBusy ? 'Deleting Folder...' : 'Confirm Permanent Delete'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
              {workspaces.map((ws, wsIdx) => {
                const isSelected = ws.id === (activeWorkspaceId || activeWorkspace?.id);
                const busy = workspaceBusyId === ws.id;
                const folderTone = workspaceIconTones[wsIdx % workspaceIconTones.length];
                const canDelete = workspaces.length > 1 && Boolean(onUnlockDeleteWorkspace && onDeleteWorkspace);
                return (
                  <div
                    key={ws.id}
                    className={`group w-full p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-white dark:hover:bg-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={workspaceBusyId !== null}
                      onClick={() => void handleChooseWorkspace(ws.id)}
                      className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer disabled:opacity-60"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${folderTone}`}
                      >
                        <FolderOpen className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {ws.name}
                          </span>
                          {ws.isDefault && (
                            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                              · Primary
                            </span>
                          )}
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {ws.folderName}/ · <span className="tabular-nums">{ws.postCount}</span> posts ·{' '}
                          <span className="tabular-nums">{ws.pageCount}</span> pages
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onCloneWorkspace && (
                        <button
                          type="button"
                          onClick={() => openCloneDialog(ws)}
                          disabled={workspaceBusyId !== null}
                          title={`Clone ${ws.name}`}
                          aria-label={`Clone ${ws.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer disabled:opacity-50"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Clone</span>
                        </button>
                      )}
                      {onUnlockDeleteWorkspace && onDeleteWorkspace && (
                        <button
                          type="button"
                          onClick={() => openDeleteDialog(ws)}
                          disabled={!canDelete || workspaceBusyId !== null}
                          title={
                            canDelete
                              ? `Delete ${ws.name}`
                              : 'Create another CMS before deleting the last remaining CMS'
                          }
                          aria-label={`Delete ${ws.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-red-600 dark:text-red-400 hover:border-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={workspaceBusyId !== null}
                        onClick={() => void handleChooseWorkspace(ws.id)}
                        aria-label={`Open ${ws.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer disabled:opacity-60"
                      >
                        <span>{busy ? '...' : 'Open'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* STEP 2: VAULT AUTHENTICATION FOR SELECTED CMS */
          <>
            {canPickWorkspace && activeWorkspace && (
              <div className="mb-4 px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {activeWorkspace.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {activeWorkspace.folderName}/
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('workspace')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Switch CMS</span>
                </button>
              </div>
            )}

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
                    placeholder={
                      mode === 'setup'
                        ? 'Min 10 chars, upper, lower, number, symbol'
                        : 'Enter passphrase'
                    }
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPass ? 'Hide passphrase' : 'Show passphrase'}
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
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
                          strength >= 80
                            ? 'bg-emerald-600'
                            : strength >= 50
                              ? 'bg-amber-500'
                              : 'bg-red-500'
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
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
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
          </>
        )}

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
