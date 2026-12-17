import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Layers,
  Image as ImageIcon,
  Tags,
  Compass,
  ShoppingBag,
  Palette,
  Sparkles,
  Package,
  ShieldCheck,
  Search,
  Lock,
  Eye,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Activity,
  FolderOpen,
} from 'lucide-react';
import { api, type AuthStatusResponse, type CmsWorkspaceSummary } from './api/client';
import type { CmsStateBundle, UserAccount, UserGroup } from './types/cms';
import { AuthGate } from './components/AuthGate';
import { ConnectionDiagnosticsPanel, SystemAuditLogView } from './components/SystemAuditLogView';
import { OfflineIndicator, PWAInstallButton } from './components/CrossPlatformInstall';
import { usePWAInstall } from './hooks/usePWAInstall';

// Lazy-loaded studio sections & modals keep initial parse/compile CPU and memory minimal
const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const PostsView = lazy(() =>
  import('./components/PostsView').then((m) => ({ default: m.PostsView }))
);
const PagesView = lazy(() =>
  import('./components/PagesView').then((m) => ({ default: m.PagesView }))
);
const MediaView = lazy(() =>
  import('./components/MediaView').then((m) => ({ default: m.MediaView }))
);
const TaxonomiesView = lazy(() =>
  import('./components/TaxonomiesView').then((m) => ({ default: m.TaxonomiesView }))
);
const SiteStructureView = lazy(() =>
  import('./components/SiteStructureView').then((m) => ({ default: m.SiteStructureView }))
);
const StoreView = lazy(() =>
  import('./components/StoreView').then((m) => ({ default: m.StoreView }))
);
const ThemeDesignerView = lazy(() =>
  import('./components/ThemeDesignerView').then((m) => ({ default: m.ThemeDesignerView }))
);
const AnimatorView = lazy(() =>
  import('./components/AnimatorView').then((m) => ({ default: m.AnimatorView }))
);
const ToolsAndExportView = lazy(() =>
  import('./components/ToolsAndExportView').then((m) => ({ default: m.ToolsAndExportView }))
);
const SystemAdminView = lazy(() =>
  import('./components/SystemAdminView').then((m) => ({ default: m.SystemAdminView }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const LivePreviewModal = lazy(() =>
  import('./components/LivePreviewModal').then((m) => ({ default: m.LivePreviewModal }))
);

const SectionLoadingFallback: React.FC = () => (
  <div className="space-y-6" role="status" aria-label="Loading workspace section">
    <div className="h-8 w-56 rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        />
      ))}
    </div>
    <div className="h-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" />
  </div>
);

type SectionId =
  | 'dashboard'
  | 'posts'
  | 'pages'
  | 'media'
  | 'taxonomies'
  | 'structure'
  | 'store'
  | 'themes'
  | 'animator'
  | 'tools'
  | 'system'
  | 'audit';

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: SectionId; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    heading: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Content',
    items: [
      { id: 'posts', label: 'Posts', icon: FileText },
      { id: 'pages', label: 'Pages & 404', icon: Layers },
      { id: 'media', label: 'Media Library', icon: ImageIcon },
      { id: 'taxonomies', label: 'Taxonomies & Blueprints', icon: Tags },
    ],
  },
  {
    heading: 'Site & Commerce',
    items: [
      { id: 'structure', label: 'Menus, Footer & Fonts', icon: Compass },
      { id: 'store', label: 'Store & Checkout', icon: ShoppingBag },
      { id: 'themes', label: 'Theme Designer', icon: Palette },
      { id: 'animator', label: 'Animator', icon: Sparkles },
    ],
  },
  {
    heading: 'Delivery & Vault',
    items: [
      { id: 'tools', label: 'Export ZIP & Backups', icon: Package },
      { id: 'system', label: 'Security, Users & Plugins', icon: ShieldCheck },
      { id: 'audit', label: 'System Audit Log', icon: Activity },
    ],
  },
];

const SECTION_LABELS: Record<SectionId, string> = {
  dashboard: 'Dashboard',
  posts: 'Posts',
  pages: 'Pages & 404',
  media: 'Media Library',
  taxonomies: 'Taxonomies & Blueprints',
  structure: 'Menus, Authors, Footer & Fonts',
  store: 'Store & Checkout',
  themes: 'Theme Designer',
  animator: 'Interactive Animator',
  tools: 'Export ZIP, RSS & Backups',
  system: 'Security, Users, Plugins & Settings',
  audit: 'System Audit Log & Server Responses',
};

export default function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authLoadError, setAuthLoadError] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [workspaces, setWorkspaces] = useState<CmsWorkspaceSummary[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('ws-default');
  const [showWorkspacePickerOnAuth, setShowWorkspacePickerOnAuth] = useState(true);
  const [sessionUser, setSessionUser] = useState<UserAccount | null>(null);
  const [sessionGroup, setSessionGroup] = useState<UserGroup | null>(null);
  const [locked, setLocked] = useState(false);

  const [cmsState, setCmsState] = useState<CmsStateBundle | null>(null);
  const [section, setSection] = useState<SectionId>('dashboard');
  const [openItemId, setOpenItemId] = useState<string | undefined>(undefined);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewRoute, setPreviewRoute] = useState<string>('index.html');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const leaveGuardRef = useRef<((proceed: () => void) => void) | null>(null);
  const registerLeaveGuard = useCallback((guard: ((proceed: () => void) => void) | null) => {
    leaveGuardRef.current = guard;
  }, []);
  const openPreview = useCallback((route = 'index.html') => {
    setPreviewRoute(route || 'index.html');
    setPreviewOpen(true);
  }, []);
  const { platform } = usePWAInstall();
  const shortcutLabel = platform === 'macOS' ? '⌘K' : 'Ctrl+K';

  // Full CMS Dark / Light mode swap (instant local override + synced to server cmsSettings)
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('verselio_cms_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const isDark = (cmsState?.cmsSettings.controlPanelTheme ?? localTheme) === 'dark';
  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(isDark));
    try {
      window.localStorage.setItem('verselio_cms_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore restricted storage
    }
  }, [isDark]);

  const loadAuthStatus = useCallback(async () => {
    setLoadingAuth(true);
    setAuthLoadError(null);
    let lastError: string | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const [status, wsRes] = await Promise.all([
          api.getAuthStatus(),
          api.listWorkspaces().catch(() => null),
        ]);
        setAuthStatus(status);
        if (wsRes && Array.isArray(wsRes.workspaces)) {
          setWorkspaces(wsRes.workspaces);
          setActiveWorkspaceId(wsRes.activeWorkspaceId || status.activeWorkspace?.id || 'ws-default');
        } else if (status.activeWorkspace) {
          setActiveWorkspaceId(status.activeWorkspace.id);
        }
        setLoadingAuth(false);
        return;
      } catch (err) {
        lastError = (err as Error).message || 'Unable to connect to Verselio server.';
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
        }
      }
    }
    setAuthLoadError(lastError);
    setLoadingAuth(false);
  }, []);

  // Initial auth status check
  useEffect(() => {
    api.setOnLock(() => setLocked(true));
    void loadAuthStatus();
  }, [loadAuthStatus]);

  // Cmd/Ctrl + K command palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (sessionUser && !locked) setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sessionUser, locked]);

  // Inactivity Auto-Lock Watcher (zero cookies / zero localStorage)
  const lockNow = useCallback(async () => {
    setLocked(true);
    try {
      await api.lockSession();
    } catch {
      // session already locked locally
    }
  }, []);

  useEffect(() => {
    if (!sessionUser || locked || !cmsState) return;
    const timeoutMs = Math.max(1, cmsState.securitySettings.inactivityLockMinutes) * 60 * 1000;
    let timer = setTimeout(lockNow, timeoutMs);
    let lastResetAt = Date.now();

    // Throttle timer resets to at most once every 15s to eliminate continuous mousemove CPU churn
    const reset = () => {
      const now = Date.now();
      if (now - lastResetAt < 15000) return;
      lastResetAt = now;
      clearTimeout(timer);
      timer = setTimeout(lockNow, timeoutMs);
    };

    const events = ['mousemove', 'keydown', 'pointerdown', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [sessionUser, locked, cmsState?.securitySettings.inactivityLockMinutes, lockNow]);

  const hydrateAfterAuth = async (token: string, user: UserAccount, group: UserGroup) => {
    api.setToken(token);
    setSessionUser(user);
    setSessionGroup(group);
    setLocked(false);
    const state = await api.fetchState();
    setCmsState(state);
  };

  const handleSetup = async (username: string, password: string) => {
    const res = await api.setupAdmin(username, password);
    setAuthStatus((prev) => (prev ? { ...prev, requiresSetup: false } : prev));
    await hydrateAfterAuth(res.token, res.user, res.group);
  };

  const handleLogin = async (username: string, password: string) => {
    const res = await api.login(username, password);
    await hydrateAfterAuth(res.token, res.user, res.group);
  };

  const handleUnlock = async (password: string) => {
    await api.unlockSession(password);
    setLocked(false);
    const state = await api.fetchState();
    setCmsState(state);
  };

  const handleSelectWorkspace = async (workspaceId: string) => {
    const res = await api.selectWorkspace(workspaceId);
    setWorkspaces(res.workspaces);
    setActiveWorkspaceId(res.activeWorkspaceId);
    setAuthStatus(res.authStatus);
    setShowWorkspacePickerOnAuth(false);
  };

  const handleCreateWorkspace = async (name: string, slug?: string) => {
    const res = await api.createWorkspace(name, slug);
    setWorkspaces(res.workspaces);
    setActiveWorkspaceId(res.activeWorkspaceId);
    setAuthStatus(res.authStatus);
    setShowWorkspacePickerOnAuth(false);
  };

  const handleLogout = async (openWorkspaceChooser = false) => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    api.setToken(null);
    setSessionUser(null);
    setSessionGroup(null);
    setCmsState(null);
    setLocked(false);
    setShowWorkspacePickerOnAuth(openWorkspaceChooser);
    void loadAuthStatus();
  };

  const handleNavigate = (nextSec: string, itemId?: string) => {
    const proceed = () => {
      setSection(nextSec as SectionId);
      setOpenItemId(itemId);
      setMobileMenuOpen(false);
    };
    if (leaveGuardRef.current) {
      leaveGuardRef.current(proceed);
    } else {
      proceed();
    }
  };

  const activeThemeObj = cmsState
    ? cmsState.themes.find((t) => t.id === cmsState.cmsSettings.activeThemeId) || cmsState.themes[0]
    : null;

  const toggleDarkTheme = async (ev?: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme: 'light' | 'dark' = isDark ? 'light' : 'dark';
    const animType = activeThemeObj?.themeSwitchAnimation || 'circle-reveal';
    const durationMs = Math.max(150, Math.min(1400, activeThemeObj?.themeSwitchDurationMs || 520));

    const applySwitch = () => {
      setLocalTheme(nextTheme);
      document.documentElement.classList.toggle('dark', nextTheme === 'dark');
      if (cmsState) {
        setCmsState((prev) =>
          prev
            ? {
                ...prev,
                cmsSettings: { ...prev.cmsSettings, controlPanelTheme: nextTheme },
              }
            : prev
        );
      }
    };

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reduceMotion && animType !== 'none' && typeof document !== 'undefined') {
      const root = document.documentElement;
      const rect = ev?.currentTarget?.getBoundingClientRect();
      const x = rect ? Math.round(rect.left + rect.width / 2) : Math.round(window.innerWidth * 0.85);
      const y = rect ? Math.round(rect.top + rect.height / 2) : 28;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      root.style.setProperty('--vsl-theme-x', `${x}px`);
      root.style.setProperty('--vsl-theme-y', `${y}px`);
      root.style.setProperty('--vsl-theme-r', `${Math.ceil(endRadius)}px`);
      root.style.setProperty('--vsl-theme-ms', `${durationMs}ms`);
      root.setAttribute('data-vsl-theme-anim', animType);

      const startVT = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition;
      if (typeof startVT === 'function') {
        try {
          const vt = startVT.call(document, () => {
            applySwitch();
          });
          vt.finished.finally(() => {
            root.removeAttribute('data-vsl-theme-anim');
          });
        } catch {
          applySwitch();
          root.removeAttribute('data-vsl-theme-anim');
        }
      } else {
        root.classList.add('vsl-theme-transitioning');
        applySwitch();
        window.setTimeout(() => {
          root.classList.remove('vsl-theme-transitioning');
          root.removeAttribute('data-vsl-theme-anim');
        }, durationMs + 40);
      }
    } else {
      applySwitch();
    }

    if (!cmsState) return;
    try {
      const res = await api.saveCollection('cmsSettings', {
        ...cmsState.cmsSettings,
        controlPanelTheme: nextTheme,
      });
      setCmsState(res.state);
    } catch {
      // keep local dark/light swap even if offline
    }
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500">
        Initializing Verselio Post-Quantum Vault...
      </div>
    );
  }

  if (authLoadError && !authStatus) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-4">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Could not reach Verselio Vault
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{authLoadError}</p>
          <button
            type="button"
            onClick={() => void loadAuthStatus()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            Retry Connection
          </button>
          <ConnectionDiagnosticsPanel onRetry={() => void loadAuthStatus()} />
        </div>
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <AuthGate
        mode={authStatus?.requiresSetup ? 'setup' : 'login'}
        status={authStatus}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        initialShowWorkspacePicker={showWorkspacePickerOnAuth}
        isDark={isDark}
        onToggleTheme={(e) => void toggleDarkTheme(e)}
        onSelectWorkspace={handleSelectWorkspace}
        onCreateWorkspace={handleCreateWorkspace}
        onSetup={handleSetup}
        onLogin={handleLogin}
        onUnlock={handleUnlock}
      />
    );
  }

  if (locked) {
    return (
      <AuthGate
        mode="locked"
        status={authStatus}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        usernameHint={sessionUser.username}
        isDark={isDark}
        onToggleTheme={(e) => void toggleDarkTheme(e)}
        onSetup={handleSetup}
        onLogin={handleLogin}
        onUnlock={handleUnlock}
        onLogout={() => void handleLogout(true)}
      />
    );
  }

  if (!cmsState) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500">
        Decrypting flat-file workspace...
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="inline-flex items-center gap-2.5 font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-md bg-slate-900 dark:bg-blue-600 text-white inline-flex items-center justify-center shrink-0"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
              <path d="M2.5 3.5L8 13L13.5 3.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span>Verselio</span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            onClick={() => setSidebarCollapsed(true)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-2 -mr-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <nav aria-label="Control panel navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <div className="px-3 mb-1.5 text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
              {group.heading}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = section === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0 pb-safe">
        <div className="px-2.5 py-1 text-xs">
          <div className="font-medium text-slate-900 dark:text-white truncate">{sessionUser.displayName}</div>
          <div className="text-[11px] text-slate-500 truncate">
            {sessionGroup?.name || 'Admin'}
            {authStatus?.activeWorkspace?.folderName ? ` · ${authStatus.activeWorkspace.folderName}` : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Switch / Create CMS</span>
        </button>
        <PWAInstallButton compact />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => void toggleDarkTheme(e)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout(false)}
            aria-label="Sign out"
            className="inline-flex items-center justify-center p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-clip">
      {/* Desktop Sidebar (collapsible on lg+ for ultra-wide canvas freedom) */}
      {!sidebarCollapsed && (
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile & Tablet Slide-Over Drawer (opaque backdrop avoids costly full-screen GPU blur) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Bar (solid surface eliminates sticky GPU backdrop-filter readback) */}
        <header className="h-12 md:h-14 pt-safe sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            {sidebarCollapsed && (
              <button
                type="button"
                aria-label="Expand sidebar"
                title="Expand sidebar"
                onClick={() => setSidebarCollapsed(false)}
                className="hidden lg:inline-flex p-2 -ml-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline">{cmsState.siteSettings.siteName}</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 dark:text-white truncate">
                {SECTION_LABELS[section]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Fast global search"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline font-mono text-[10px] text-slate-400">{shortcutLabel}</kbd>
            </button>

            <button
              type="button"
              onClick={(e) => void toggleDarkTheme(e)}
              aria-label={isDark ? 'Switch CMS to Light Mode' : 'Switch CMS to Dark Mode'}
              title={isDark ? 'Switch CMS to Light Mode' : 'Switch CMS to Dark Mode'}
              data-vsl-theme-toggle="true"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span className="hidden md:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => openPreview('index.html')}
              aria-label="Preview Site"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview Site</span>
            </button>

            <button
              type="button"
              onClick={lockNow}
              aria-label="Lock vault session"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock Vault</span>
            </button>
          </div>
        </header>

        {/* Main Viewport Container — Fluid across mobile, tablet, desktop & 4K displays */}
        <main className="flex-1 w-full max-w-[1600px] 2xl:max-w-[1840px] mx-auto px-3 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-8 pb-20 md:pb-8">
          <Suspense fallback={<SectionLoadingFallback />}>
            {section === 'dashboard' && (
              <DashboardView
                state={cmsState}
                onNavigate={handleNavigate}
                onExportZip={() => api.downloadProtectedFile('/api/export/zip', 'verselio-static-site.zip')}
              />
            )}
            {section === 'posts' && (
              <PostsView
                state={cmsState}
                initialOpenId={openItemId}
                onOpenPreview={openPreview}
                registerLeaveGuard={registerLeaveGuard}
                onStateChange={(next) => {
                  setCmsState(next);
                  setOpenItemId(undefined);
                }}
              />
            )}
            {section === 'pages' && (
              <PagesView
                state={cmsState}
                initialOpenId={openItemId}
                onOpenPreview={openPreview}
                registerLeaveGuard={registerLeaveGuard}
                onStateChange={(next) => {
                  setCmsState(next);
                  setOpenItemId(undefined);
                }}
              />
            )}
            {section === 'media' && (
              <MediaView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'taxonomies' && (
              <TaxonomiesView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'structure' && (
              <SiteStructureView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'store' && (
              <StoreView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'themes' && (
              <ThemeDesignerView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'animator' && (
              <AnimatorView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'tools' && (
              <ToolsAndExportView
                state={cmsState}
                onStateChange={setCmsState}
                onOpenPreview={() => openPreview('index.html')}
              />
            )}
            {section === 'system' && (
              <SystemAdminView state={cmsState} onStateChange={setCmsState} />
            )}
            {section === 'audit' && <SystemAuditLogView />}
          </Suspense>
        </main>
      </div>

      {/* Mobile Thumb-Zone Bottom Bar (44px+ hitboxes, solid surface for zero GPU blur) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 pb-safe bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-4"
      >
        {(
          [
            { id: 'dashboard' as SectionId, label: 'Home', icon: LayoutDashboard },
            { id: 'posts' as SectionId, label: 'Posts', icon: FileText },
            { id: 'media' as SectionId, label: 'Media', icon: ImageIcon },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            state={cmsState}
            onNavigate={handleNavigate}
          />
        </Suspense>
      )}

      {previewOpen && (
        <Suspense fallback={null}>
          <LivePreviewModal
            open={previewOpen}
            initialRoute={previewRoute}
            state={cmsState}
            onClose={() => {
              setPreviewOpen(false);
              api.fetchState().then(setCmsState).catch(() => {});
            }}
          />
        </Suspense>
      )}
      <OfflineIndicator />
    </div>
  );
}
