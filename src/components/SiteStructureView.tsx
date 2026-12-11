import React, { useState } from 'react';
import { Plus, Trash2, MapPin, Save, ArrowUp, ArrowDown } from 'lucide-react';
import { api } from '../api/client';
import type { AuthorItem, CmsStateBundle, MenuItemNode } from '../types/cms';
import { slugify } from '../utils/blueprints';

interface SiteStructureViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const SiteStructureView: React.FC<SiteStructureViewProps> = ({ state, onStateChange }) => {
  const [tab, setTab] = useState<'menus' | 'authors' | 'footer' | 'fonts'>('menus');

  // Menu form
  const [selectedMenuId, setSelectedMenuId] = useState(state.menus[0]?.id || '');
  const [menuLabel, setMenuLabel] = useState('');
  const [menuTarget, setMenuTarget] = useState('/');
  const [menuType, setMenuType] = useState<MenuItemNode['linkType']>('page');

  // Author form
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [authorBio, setAuthorBio] = useState('');

  // Globals/Footer local draft
  const [globalsDraft, setGlobalsDraft] = useState(state.globals);
  const [fontsDraft, setFontsDraft] = useState(state.fonts);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeMenu = state.menus.find((m) => m.id === selectedMenuId) || state.menus[0];

  const notify = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const addMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMenu || !menuLabel.trim()) return;
    const node: MenuItemNode = {
      id: `mi-${Date.now()}`,
      label: menuLabel.trim(),
      linkType: menuType,
      target: menuTarget.trim() || '/',
      openInNewTab: false,
      order: activeMenu.items.length,
    };
    const nextMenus = state.menus.map((m) =>
      m.id === activeMenu.id ? { ...m, items: [...m.items, node] } : m
    );
    const res = await api.saveCollection('menus', nextMenus);
    onStateChange(res.state);
    setMenuLabel('');
    setMenuTarget('/');
    notify('Menu item added.');
  };

  const reorderMenuItem = async (idx: number, delta: number) => {
    if (!activeMenu) return;
    const target = idx + delta;
    if (target < 0 || target >= activeMenu.items.length) return;
    const items = [...activeMenu.items];
    const [moved] = items.splice(idx, 1);
    items.splice(target, 0, moved);
    const nextMenus = state.menus.map((m) =>
      m.id === activeMenu.id ? { ...m, items: items.map((it, i) => ({ ...it, order: i })) } : m
    );
    const res = await api.saveCollection('menus', nextMenus);
    onStateChange(res.state);
  };

  const addAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim()) return;
    const author: AuthorItem = {
      id: `auth-${Date.now()}`,
      name: authorName.trim(),
      slug: slugify(authorName),
      email: authorEmail.trim() || 'author@verselio.studio',
      roleTitle: authorRole.trim() || 'Contributor',
      bio: authorBio.trim(),
      avatar: state.media.find((m) => m.kind === 'image')?.url || '',
      website: state.siteSettings.siteUrl,
      twitter: '',
      seoDescription: authorBio.trim(),
    };
    const res = await api.saveCollection('authors', [...state.authors, author]);
    onStateChange(res.state);
    setAuthorName('');
    setAuthorRole('');
    setAuthorEmail('');
    setAuthorBio('');
    notify('Author profile saved.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Menus, Authors, Footer &amp; Fonts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Navigation menus, Publii author archives, Statamic global footer with map &amp; socials, and privacy-local fonts
        </p>
      </div>

      {savedNotice && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          {savedNotice}
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
        {[
          { id: 'menus', label: 'Menus' },
          { id: 'authors', label: `Authors (${state.authors.length})` },
          { id: 'footer', label: 'Footer & Map Globals' },
          { id: 'fonts', label: 'Fonts' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* MENUS */}
      {tab === 'menus' && activeMenu && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={addMenuItem}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Navigation Link
            </h2>
            <select
              value={activeMenu.id}
              onChange={(e) => setSelectedMenuId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {state.menus.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.position})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={menuLabel}
              onChange={(e) => setMenuLabel(e.target.value)}
              placeholder="Link label (e.g. Journal)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <select
              value={menuType}
              onChange={(e) => setMenuType(e.target.value as MenuItemNode['linkType'])}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="page">Page</option>
              <option value="post">Post</option>
              <option value="tag">Tag Archive</option>
              <option value="store">Store</option>
              <option value="custom">Custom URL</option>
            </select>
            <input
              type="text"
              value={menuTarget}
              onChange={(e) => setMenuTarget(e.target.value)}
              placeholder="/about or https://..."
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Menu Item
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-5 py-3.5 text-xs font-medium text-slate-500 flex justify-between">
              <span>{activeMenu.name}</span>
              <span className="font-mono">{activeMenu.position}</span>
            </div>
            {activeMenu.items.map((item, idx) => (
              <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</div>
                  <div className="text-xs font-mono text-slate-500">
                    {item.linkType} · {item.target}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${item.label} up`}
                    onClick={() => reorderMenuItem(idx, -1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.label} down`}
                    onClick={() => reorderMenuItem(idx, 1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${item.label}`}
                    onClick={async () => {
                      const nextMenus = state.menus.map((m) =>
                        m.id === activeMenu.id
                          ? { ...m, items: m.items.filter((x) => x.id !== item.id) }
                          : m
                      );
                      const res = await api.saveCollection('menus', nextMenus);
                      onStateChange(res.state);
                    }}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AUTHORS */}
      {tab === 'authors' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={addAuthor}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Author Profile
            </h2>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <input
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Editorial role (e.g. Architecture Critic)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="email"
              value={authorEmail}
              onChange={(e) => setAuthorEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <textarea
              rows={3}
              value={authorBio}
              onChange={(e) => setAuthorBio(e.target.value)}
              placeholder="Short biography"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              Create Author
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
            {state.authors.map((a) => {
              const postCount = state.posts.filter((p) => p.authorId === a.id).length;
              return (
                <div
                  key={a.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    {a.avatar && (
                      <img
                        src={a.avatar}
                        alt={a.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{a.name}</div>
                      <div className="text-xs text-slate-500">
                        {a.roleTitle} · {postCount} post{postCount === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{a.bio}</p>
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                    <span>/authors/{a.slug}</span>
                    {state.authors.length > 1 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.saveCollection(
                            'authors',
                            state.authors.filter((x) => x.id !== a.id)
                          );
                          onStateChange(res.state);
                        }}
                        className="text-red-500 hover:underline font-sans cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* GLOBALS & FOOTER + MAP + SOCIAL */}
      {tab === 'footer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Global Footer &amp; Social Links
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Copyright Notice
              </label>
              <input
                type="text"
                value={globalsDraft.copyrightText}
                onChange={(e) => setGlobalsDraft((g) => ({ ...g, copyrightText: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">Social Media Links</div>
              {globalsDraft.socialLinks.map((soc, idx) => (
                <div key={soc.id} className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={soc.label}
                    onChange={(e) => {
                      const next = [...globalsDraft.socialLinks];
                      next[idx] = { ...soc, label: e.target.value };
                      setGlobalsDraft((g) => ({ ...g, socialLinks: next }));
                    }}
                    className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={soc.url}
                    onChange={(e) => {
                      const next = [...globalsDraft.socialLinks];
                      next[idx] = { ...soc, url: e.target.value };
                      setGlobalsDraft((g) => ({ ...g, socialLinks: next }));
                    }}
                    className="col-span-2 px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={async () => {
                const res = await api.saveCollection('globals', globalsDraft);
                onStateChange(res.state);
                notify('Footer globals & map saved.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Footer Globals
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-600" />
                Footer Location Map (Zero-Tracker SVG)
              </h2>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={globalsDraft.map.enabled}
                  onChange={(e) =>
                    setGlobalsDraft((g) => ({ ...g, map: { ...g.map, enabled: e.target.checked } }))
                  }
                />
                <span>Show in footer</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={globalsDraft.map.label}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, label: e.target.value } }))
                }
                placeholder="Studio label"
                className="col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={globalsDraft.map.address}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, address: e.target.value } }))
                }
                placeholder="Street address"
                className="col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.0001"
                value={globalsDraft.map.lat}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, lat: Number(e.target.value) } }))
                }
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.0001"
                value={globalsDraft.map.lng}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, lng: Number(e.target.value) } }))
                }
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            {/* Clean GDPR-safe vector coordinate map preview */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-4 relative overflow-hidden">
              <svg viewBox="0 0 400 130" className="w-full h-28 opacity-40">
                <g stroke="#334155" strokeWidth="1">
                  {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => (
                    <line key={x} x1={x} y1={0} x2={x} y2={130} />
                  ))}
                  {[25, 65, 105].map((y) => (
                    <line key={y} x1={0} y1={y} x2={400} y2={y} />
                  ))}
                </g>
                <path d="M0 95 Q110 70 205 62 T400 45" fill="none" stroke="#3b82f6" strokeWidth="3" />
                <circle cx="205" cy="62" r="7" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
              </svg>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="font-medium">{globalsDraft.map.label}</span>
                <span className="font-mono text-slate-400">
                  {globalsDraft.map.lat.toFixed(4)}° N, {globalsDraft.map.lng.toFixed(4)}° E
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FONTS (Publii-style Privacy Local Fonts) */}
      {tab === 'fonts' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Typography &amp; GDPR Local Font Hosting
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Zero external font CDN tracking requests when Privacy Local Mode is enabled
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={fontsDraft.privacyLocalOnly}
                onChange={(e) => setFontsDraft((f) => ({ ...f, privacyLocalOnly: e.target.checked }))}
              />
              <span>Self-host / System stack only (GDPR)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Display / Heading Font
              </label>
              <select
                value={fontsDraft.displayFontId}
                onChange={(e) => setFontsDraft((f) => ({ ...f, displayFontId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {fontsDraft.presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.source})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Body Prose Font
              </label>
              <select
                value={fontsDraft.bodyFontId}
                onChange={(e) => setFontsDraft((f) => ({ ...f, bodyFontId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {fontsDraft.presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.source})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Base Size ({fontsDraft.baseSizePx}px) / Line Height ({fontsDraft.lineHeight})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={14}
                  max={20}
                  value={fontsDraft.baseSizePx}
                  onChange={(e) => setFontsDraft((f) => ({ ...f, baseSizePx: Number(e.target.value) }))}
                  className="verselio-range flex-1"
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <h3
              style={{
                fontFamily: fontsDraft.presets.find((p) => p.id === fontsDraft.displayFontId)?.stack,
              }}
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Quiet Architecture &amp; Fast Flat-File Typography
            </h3>
            <p
              style={{
                fontFamily: fontsDraft.presets.find((p) => p.id === fontsDraft.bodyFontId)?.stack,
                fontSize: `${fontsDraft.baseSizePx}px`,
                lineHeight: fontsDraft.lineHeight,
              }}
              className="text-slate-600 dark:text-slate-300"
            >
              Verselio compiles clean semantic HTML5 and CSS variables directly into your static ZIP export.
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              const res = await api.saveCollection('fonts', fontsDraft);
              onStateChange(res.state);
              notify('Font configuration updated.');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Font Settings
          </button>
        </div>
      )}
    </div>
  );
};
