import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  Image as ImageIcon,
  Layers,
  Link2,
  Music,
  Newspaper,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CmsStateBundle,
  PluginItem,
  PopupAnimationType,
  PopupContentFormat,
  PopupHorizontalAlignment,
  PopupItemConfig,
  PopupLinkType,
  PopupMediaKind,
  PopupMediaPosition,
  PopupPluginConfig,
  PopupTargetType,
  PopupVerticalPosition,
  TickerItemConfig,
  TickerPluginConfig,
  TopToPagePluginConfig,
} from '../types/cms';
import {
  createDefaultPopupItem,
  normalizePopupPluginConfig,
  normalizeTickerConfig,
  normalizeTopToPageConfig,
  POPUP_ANIMATION_OPTIONS,
  POPUP_PLUGIN_ID,
  TICKER_FONT_PRESETS,
  TICKER_PLUGIN_ID,
  TOP_TO_PAGE_PLUGIN_ID,
} from '../utils/sitePlugins';

interface SitePluginsConfigPanelProps {
  plugin: PluginItem;
  state: CmsStateBundle;
  onSaveConfig: (pluginId: string, config: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

export const CONFIGURABLE_SITE_PLUGIN_IDS = new Set<string>([
  POPUP_PLUGIN_ID,
  TOP_TO_PAGE_PLUGIN_ID,
  TICKER_PLUGIN_ID,
]);

function inferMediaKind(url: string, mimeType?: string): PopupMediaKind {
  const lower = (url || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('svg') || /\.svg(?:[?#].*)?$/.test(lower)) return 'vector';
  if (mime.startsWith('video/') || /\.(?:mp4|webm|ogg|mov|m4v)(?:[?#].*)?$/.test(lower) || lower.includes('demo-video')) {
    return 'video';
  }
  if (mime.startsWith('audio/') || /\.(?:mp3|wav|ogg|m4a|flac|aac)(?:[?#].*)?$/.test(lower)) {
    return 'audio';
  }
  return 'image';
}

export const SitePluginsConfigPanel: React.FC<SitePluginsConfigPanelProps> = ({
  plugin,
  state,
  onSaveConfig,
  onClose,
}) => {
  if (plugin.id === POPUP_PLUGIN_ID) {
    return (
      <PopupPluginEditor
        plugin={plugin}
        state={state}
        onSaveConfig={onSaveConfig}
        onClose={onClose}
      />
    );
  }
  if (plugin.id === TOP_TO_PAGE_PLUGIN_ID) {
    return (
      <TopToPagePluginEditor
        plugin={plugin}
        state={state}
        onSaveConfig={onSaveConfig}
        onClose={onClose}
      />
    );
  }
  if (plugin.id === TICKER_PLUGIN_ID) {
    return (
      <TickerPluginEditor
        plugin={plugin}
        state={state}
        onSaveConfig={onSaveConfig}
        onClose={onClose}
      />
    );
  }
  return null;
};

/* ============================================================================
 * 1. MAGNIFIC POPUP MANAGER CONFIGURATOR
 * ==========================================================================*/
const PopupPluginEditor: React.FC<SitePluginsConfigPanelProps> = ({
  plugin,
  state,
  onSaveConfig,
  onClose,
}) => {
  const [draft, setDraft] = useState<PopupPluginConfig>(() =>
    normalizePopupPluginConfig(plugin.config)
  );
  const [activeId, setActiveId] = useState<string>(
    () => normalizePopupPluginConfig(plugin.config).popups[0]?.id || ''
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [previewPopups, setPreviewPopups] = useState<PopupItemConfig[] | null>(null);

  useEffect(() => {
    const norm = normalizePopupPluginConfig(plugin.config);
    setDraft(norm);
    setActiveId((prev) =>
      norm.popups.some((p) => p.id === prev) ? prev : norm.popups[0]?.id || ''
    );
  }, [plugin.id, plugin.config]);

  const activePopup = useMemo(
    () => draft.popups.find((p) => p.id === activeId) || draft.popups[0] || null,
    [draft.popups, activeId]
  );

  const selectedCount = draft.popups.filter((p) => p.selected).length;

  const updatePopup = (id: string, patch: Partial<PopupItemConfig>) => {
    setDraft((prev) => ({
      popups: prev.popups.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    setSaved(false);
  };

  const updatePopupMedia = (id: string, patch: Partial<PopupItemConfig['media']>) => {
    setDraft((prev) => ({
      popups: prev.popups.map((p) =>
        p.id === id ? { ...p, media: { ...p.media, ...patch } } : p
      ),
    }));
    setSaved(false);
  };

  const addPopup = () => {
    const next = createDefaultPopupItem({
      name: `Popup #${draft.popups.length + 1}`,
      selected: true,
    });
    setDraft((prev) => ({ popups: [...prev.popups, next] }));
    setActiveId(next.id);
    setSaved(false);
  };

  const duplicatePopup = (source: PopupItemConfig) => {
    const copy = createDefaultPopupItem({
      ...source,
      id: `pop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${source.name} (Copy)`,
      media: { ...source.media },
    });
    setDraft((prev) => ({ popups: [...prev.popups, copy] }));
    setActiveId(copy.id);
    setSaved(false);
  };

  const deletePopup = (id: string) => {
    setDraft((prev) => {
      const nextList = prev.popups.filter((p) => p.id !== id);
      if (activeId === id) {
        setActiveId(nextList[0]?.id || '');
      }
      return { popups: nextList };
    });
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveConfig(plugin.id, draft as unknown as Record<string, unknown>);
      setSaved(true);
      setTimeout(() => setSaved(false), 2400);
    } finally {
      setSaving(false);
    }
  };

  const launchPreview = () => {
    const toShow = draft.popups.filter((p) => p.selected);
    if (toShow.length > 0) {
      setPreviewPopups(toShow);
    } else if (activePopup) {
      setPreviewPopups([activePopup]);
    }
  };

  // Auto-dismiss timed popups inside live modal preview
  useEffect(() => {
    if (!previewPopups || previewPopups.length === 0) return;
    const timers: number[] = [];
    previewPopups.forEach((p) => {
      if (p.displayBehavior === 'auto-duration') {
        const t = window.setTimeout(() => {
          setPreviewPopups((curr) => {
            if (!curr) return null;
            const remaining = curr.filter((x) => x.id !== p.id);
            return remaining.length > 0 ? remaining : null;
          });
        }, Math.max(1, p.durationSec) * 1000);
        timers.push(t);
      }
    });
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [previewPopups]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 rounded-xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-blue-600" />
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Magnific Popup Manager Configuration
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Select multiple popups to display all selected items simultaneously on matching pages or posts.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={launchPreview}
            disabled={draft.popups.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview ({selectedCount > 0 ? `${selectedCount} selected` : 'active'})</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : saved ? 'Saved' : 'Save Popups'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup configuration"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body: List (left) + Editor (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        {/* Popup List with multi-select */}
        <div className="lg:col-span-4 p-4 space-y-3 bg-slate-50/40 dark:bg-slate-950/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Popups ({selectedCount}/{draft.popups.length} selected)
            </span>
            <button
              type="button"
              onClick={addPopup}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 dark:bg-blue-600 text-white text-[11px] font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Popup</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[620px] overflow-y-auto pr-0.5">
            {draft.popups.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                No popups yet. Click &ldquo;Add Popup&rdquo; to create one.
              </div>
            ) : (
              draft.popups.map((item) => {
                const isActive = activePopup?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setActiveId(item.id)}
                    className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label
                        className="flex items-start gap-2 cursor-pointer flex-1 min-w-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={item.selected}
                          aria-label={`Select popup ${item.name} to display`}
                          onChange={(e) => updatePopup(item.id, { selected: e.target.checked })}
                          className="accent-blue-600 mt-0.5 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {item.name || 'Untitled Popup'}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            {item.position}/{item.alignment} · {item.widthPx}×{item.heightPx}px · {item.animation}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Target:{' '}
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {item.targetType === 'all'
                                ? 'All pages'
                                : item.targetType === 'homepage'
                                  ? 'Homepage'
                                  : `${item.targetType}: ${item.targetSlug || '(select)'}`}
                            </span>
                          </div>
                        </div>
                      </label>

                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="Duplicate popup"
                          aria-label={`Duplicate ${item.name}`}
                          onClick={() => duplicatePopup(item)}
                          className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete popup"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => deletePopup(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Active Popup Inspector */}
        <div className="lg:col-span-8 p-5 space-y-5">
          {!activePopup ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Select or add a popup to configure its position, dimensions, content, media, behavior, and animation.
            </div>
          ) : (
            <>
              {/* Identity & Target */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Popup Name
                  </label>
                  <input
                    type="text"
                    value={activePopup.name}
                    onChange={(e) => updatePopup(activePopup.id, { name: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activePopup.selected}
                      onChange={(e) => updatePopup(activePopup.id, { selected: e.target.checked })}
                      className="accent-blue-600 w-4 h-4"
                    />
                    <span>Selected for Display (multi-select supported)</span>
                  </label>
                </div>
              </div>

              {/* Target Page or Post */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Where Popup Appears
                  </label>
                  <select
                    value={activePopup.targetType}
                    onChange={(e) => {
                      const nextType = e.target.value as PopupTargetType;
                      const defaultSlug =
                        nextType === 'page'
                          ? state.pages[0]?.slug || ''
                          : nextType === 'post'
                            ? state.posts[0]?.slug || ''
                            : '';
                      updatePopup(activePopup.id, { targetType: nextType, targetSlug: defaultSlug });
                    }}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="homepage">Homepage (index.html)</option>
                    <option value="all">All Pages &amp; Posts</option>
                    <option value="page">Specific Page</option>
                    <option value="post">Specific Post</option>
                  </select>
                </div>

                {activePopup.targetType === 'page' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Select Page
                    </label>
                    <select
                      value={activePopup.targetSlug}
                      onChange={(e) => updatePopup(activePopup.id, { targetSlug: e.target.value })}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {state.pages.map((pg) => (
                        <option key={pg.id} value={pg.slug}>
                          {pg.title} (/{pg.slug})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activePopup.targetType === 'post' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Select Post
                    </label>
                    <select
                      value={activePopup.targetSlug}
                      onChange={(e) => updatePopup(activePopup.id, { targetSlug: e.target.value })}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {state.posts.map((pt) => (
                        <option key={pt.id} value={pt.slug}>
                          {pt.title} (/posts/{pt.slug})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Position, Alignment, Dimensions */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Window Position
                  </label>
                  <select
                    value={activePopup.position}
                    onChange={(e) =>
                      updatePopup(activePopup.id, { position: e.target.value as PopupVerticalPosition })
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Alignment
                  </label>
                  <select
                    value={activePopup.alignment}
                    onChange={(e) =>
                      updatePopup(activePopup.id, { alignment: e.target.value as PopupHorizontalAlignment })
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Width (px)
                  </label>
                  <input
                    type="number"
                    min={240}
                    max={1200}
                    value={activePopup.widthPx}
                    onChange={(e) =>
                      updatePopup(activePopup.id, { widthPx: Number(e.target.value) || 520 })
                    }
                    className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Height (px)
                  </label>
                  <input
                    type="number"
                    min={140}
                    max={900}
                    value={activePopup.heightPx}
                    onChange={(e) =>
                      updatePopup(activePopup.id, { heightPx: Number(e.target.value) || 340 })
                    }
                    className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              {/* Content Format & Body */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Popup Content
                  </label>
                  <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                    {(['text', 'markdown', 'html'] as PopupContentFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => updatePopup(activePopup.id, { contentFormat: fmt })}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded uppercase cursor-pointer ${
                          activePopup.contentFormat === fmt
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={activePopup.content}
                  onChange={(e) => updatePopup(activePopup.id, { content: e.target.value })}
                  placeholder={
                    activePopup.contentFormat === 'html'
                      ? '<h3>Announcement</h3><p>Safe sanitized HTML content...</p>'
                      : activePopup.contentFormat === 'markdown'
                        ? '### Heading\n\nWrite **Markdown** with [links](store.html)...'
                        : 'Plain text message displayed inside the popup...'
                  }
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              {/* Optional Media Attachment from CMS Media Library */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                  <span className="inline-flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    Optional Media (Image, Vector SVG, Video, or Audio)
                  </span>
                  <input
                    type="checkbox"
                    checked={activePopup.media.enabled}
                    onChange={(e) => updatePopupMedia(activePopup.id, { enabled: e.target.checked })}
                    className="accent-blue-600 w-4 h-4"
                  />
                </label>

                {activePopup.media.enabled && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Pick from CMS Media Library
                        </label>
                        <select
                          value={activePopup.media.mediaId || ''}
                          onChange={(e) => {
                            const found = state.media.find((m) => m.id === e.target.value);
                            if (found) {
                              updatePopupMedia(activePopup.id, {
                                mediaId: found.id,
                                url: found.url,
                                kind: inferMediaKind(found.url, found.mimeType),
                                alt: found.alt || found.title,
                              });
                            } else {
                              updatePopupMedia(activePopup.id, { mediaId: undefined });
                            }
                          }}
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="">-- Choose from Media Library --</option>
                          {state.media.map((m) => (
                            <option key={m.id} value={m.id}>
                              [{m.kind || 'image'}] {m.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Media Type
                        </label>
                        <select
                          value={activePopup.media.kind}
                          onChange={(e) =>
                            updatePopupMedia(activePopup.id, { kind: e.target.value as PopupMediaKind })
                          }
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="image">Image (JPG / PNG / WebP)</option>
                          <option value="vector">Vector Graphic (SVG)</option>
                          <option value="video">Video Track (MP4 / WebM)</option>
                          <option value="audio">Audio Track (MP3 / WAV / OGG)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Media URL
                        </label>
                        <input
                          type="text"
                          value={activePopup.media.url}
                          onChange={(e) =>
                            updatePopupMedia(activePopup.id, {
                              url: e.target.value,
                              kind: inferMediaKind(e.target.value),
                            })
                          }
                          placeholder="/api/media/file/... or https://..."
                          className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Media Position
                        </label>
                        <select
                          value={activePopup.media.position}
                          onChange={(e) =>
                            updatePopupMedia(activePopup.id, {
                              position: e.target.value as PopupMediaPosition,
                            })
                          }
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="top">Top (above text)</option>
                          <option value="bottom">Bottom (below text)</option>
                          <option value="left">Left of content</option>
                          <option value="right">Right of content</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Sizing Mode
                        </label>
                        <select
                          value={activePopup.media.sizeMode}
                          onChange={(e) =>
                            updatePopupMedia(activePopup.id, {
                              sizeMode: e.target.value === 'custom' ? 'custom' : 'auto',
                            })
                          }
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="auto">Automatic Resize</option>
                          <option value="custom">Custom Dimensions (px)</option>
                        </select>
                      </div>
                      {activePopup.media.sizeMode === 'custom' && (
                        <>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">
                              Media Width (px)
                            </label>
                            <input
                              type="number"
                              min={48}
                              max={960}
                              value={activePopup.media.widthPx}
                              onChange={(e) =>
                                updatePopupMedia(activePopup.id, {
                                  widthPx: Number(e.target.value) || 220,
                                })
                              }
                              className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">
                              Media Height (px)
                            </label>
                            <input
                              type="number"
                              min={48}
                              max={720}
                              value={activePopup.media.heightPx}
                              onChange={(e) =>
                                updatePopupMedia(activePopup.id, {
                                  heightPx: Number(e.target.value) || 180,
                                })
                              }
                              className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Display Behavior & Action Button / Redirect */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Display Behavior &amp; Action Redirect
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updatePopup(activePopup.id, { displayBehavior: 'until-click' })}
                    className={`p-2.5 text-left rounded-lg border text-xs cursor-pointer ${
                      activePopup.displayBehavior === 'until-click'
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 font-semibold text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Remain visible until button clicked
                    <div className="text-[10px] font-normal text-slate-500 mt-0.5">
                      Custom button label (default &ldquo;Cancel&rdquo;) + optional redirect
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePopup(activePopup.id, { displayBehavior: 'auto-duration' })}
                    className={`p-2.5 text-left rounded-lg border text-xs cursor-pointer ${
                      activePopup.displayBehavior === 'auto-duration'
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 font-semibold text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Auto-display for specified duration
                    <div className="text-[10px] font-normal text-slate-500 mt-0.5">
                      Automatically closes after timer expires (seconds)
                    </div>
                  </button>
                </div>

                {activePopup.displayBehavior === 'auto-duration' ? (
                  <div className="max-w-xs">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Display Duration (seconds)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      step={1}
                      value={activePopup.durationSec}
                      onChange={(e) =>
                        updatePopup(activePopup.id, { durationSec: Number(e.target.value) || 8 })
                      }
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Button Text (default &ldquo;Cancel&rdquo;)
                      </label>
                      <input
                        type="text"
                        value={activePopup.buttonText}
                        placeholder="Cancel"
                        onChange={(e) =>
                          updatePopup(activePopup.id, { buttonText: e.target.value })
                        }
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Optional Redirect on Click
                      </label>
                      <select
                        value={activePopup.linkType}
                        onChange={(e) => {
                          const lt = e.target.value as PopupLinkType;
                          const defTarget =
                            lt === 'post'
                              ? state.posts[0]?.slug || ''
                              : lt === 'page'
                                ? state.pages[0]?.slug || ''
                                : '';
                          updatePopup(activePopup.id, { linkType: lt, linkTarget: defTarget });
                        }}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="none">Dismiss Only (No Redirect)</option>
                        <option value="url">Specific URL</option>
                        <option value="post">CMS Post</option>
                        <option value="page">CMS Page</option>
                      </select>
                    </div>
                    {activePopup.linkType === 'url' && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Destination URL
                        </label>
                        <input
                          type="text"
                          value={activePopup.linkTarget}
                          placeholder="https://... or store.html"
                          onChange={(e) =>
                            updatePopup(activePopup.id, { linkTarget: e.target.value })
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    )}
                    {activePopup.linkType === 'post' && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Destination Post
                        </label>
                        <select
                          value={activePopup.linkTarget}
                          onChange={(e) =>
                            updatePopup(activePopup.id, { linkTarget: e.target.value })
                          }
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {state.posts.map((pt) => (
                            <option key={pt.id} value={pt.slug}>
                              {pt.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {activePopup.linkType === 'page' && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Destination Page
                        </label>
                        <select
                          value={activePopup.linkTarget}
                          onChange={(e) =>
                            updatePopup(activePopup.id, { linkTarget: e.target.value })
                          }
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {state.pages.map((pg) => (
                            <option key={pg.id} value={pg.slug}>
                              {pg.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Animation Picker (10 Magnific-Popup animations + Blink controls) */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Magnific-Popup Entrance Animation</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {POPUP_ANIMATION_OPTIONS.map((anim) => (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() =>
                        updatePopup(activePopup.id, { animation: anim.id as PopupAnimationType })
                      }
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border text-left truncate cursor-pointer ${
                        activePopup.animation === anim.id
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {anim.label}
                    </button>
                  ))}
                </div>

                {activePopup.animation === 'blink' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Blink Frequency (Hz: {activePopup.blinkFrequencyHz} blinks/sec)
                      </label>
                      <input
                        type="range"
                        min={0.5}
                        max={6}
                        step={0.5}
                        value={activePopup.blinkFrequencyHz}
                        onChange={(e) =>
                          updatePopup(activePopup.id, { blinkFrequencyHz: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Blink Duration ({activePopup.blinkDurationSec} seconds)
                      </label>
                      <input
                        type="range"
                        min={1}
                        max={20}
                        step={1}
                        value={activePopup.blinkDurationSec}
                        onChange={(e) =>
                          updatePopup(activePopup.id, { blinkDurationSec: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* In-CMS Interactive Magnific Popup Live Preview */}
      {previewPopups && previewPopups.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex flex-col gap-4 p-6 overflow-y-auto"
          onClick={() => setPreviewPopups(null)}
        >
          {previewPopups.map((p) => {
            const justify =
              p.position === 'top'
                ? 'items-start'
                : p.position === 'bottom'
                  ? 'items-end'
                  : 'items-center';
            const align =
              p.alignment === 'left'
                ? 'justify-start'
                : p.alignment === 'right'
                  ? 'justify-end'
                  : 'justify-center';
            const mediaFlex =
              p.media.position === 'left'
                ? 'flex-row'
                : p.media.position === 'right'
                  ? 'flex-row-reverse'
                  : p.media.position === 'bottom'
                    ? 'flex-col-reverse'
                    : 'flex-col';

            return (
              <div key={p.id} className={`flex flex-1 ${justify} ${align} pointer-events-none`}>
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{ width: `min(${p.widthPx}px, 92vw)`, minHeight: `${Math.min(p.heightPx, 520)}px` }}
                  className="pointer-events-auto relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <button
                    type="button"
                    aria-label="Close popup preview"
                    onClick={() =>
                      setPreviewPopups((curr) => {
                        if (!curr) return null;
                        const rest = curr.filter((x) => x.id !== p.id);
                        return rest.length > 0 ? rest : null;
                      })
                    }
                    className="absolute top-3 right-3 w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>

                  <div className="text-[10px] font-mono uppercase tracking-wider text-blue-600">
                    {p.name} · {p.position}/{p.alignment} · {p.animation}
                  </div>

                  <div className={`flex gap-4 flex-1 ${mediaFlex}`}>
                    {p.media.enabled && p.media.url && (
                      <div className="shrink-0 flex items-center justify-center">
                        {p.media.kind === 'video' ? (
                          <video
                            src={p.media.url}
                            controls
                            style={
                              p.media.sizeMode === 'custom'
                                ? { width: p.media.widthPx, height: p.media.heightPx }
                                : undefined
                            }
                            className="rounded-lg max-w-full max-h-56 object-cover"
                          />
                        ) : p.media.kind === 'audio' ? (
                          <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                            <Music className="w-4 h-4 text-blue-600" />
                            <audio src={p.media.url} controls />
                          </div>
                        ) : (
                          <img
                            src={p.media.url}
                            alt={p.media.alt}
                            referrerPolicy="no-referrer"
                            style={
                              p.media.sizeMode === 'custom'
                                ? { width: p.media.widthPx, height: p.media.heightPx }
                                : undefined
                            }
                            className="rounded-lg max-w-full max-h-56 object-cover"
                          />
                        )}
                      </div>
                    )}

                    <div className="flex-1 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {p.content}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400">
                      {p.displayBehavior === 'auto-duration'
                        ? `Auto-closes in ${p.durationSec}s`
                        : p.linkType !== 'none'
                          ? `Redirects to ${p.linkType}: ${p.linkTarget}`
                          : 'Dismisses on click'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPopups((curr) => {
                          if (!curr) return null;
                          const rest = curr.filter((x) => x.id !== p.id);
                          return rest.length > 0 ? rest : null;
                        })
                      }
                      className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {p.buttonText || 'Cancel'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. "TOP TO THE PAGE" PLUGIN CONFIGURATOR
 * ==========================================================================*/
const TopToPagePluginEditor: React.FC<SitePluginsConfigPanelProps> = ({
  plugin,
  state,
  onSaveConfig,
  onClose,
}) => {
  const [draft, setDraft] = useState<TopToPagePluginConfig>(() =>
    normalizeTopToPageConfig(plugin.config)
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(normalizeTopToPageConfig(plugin.config));
  }, [plugin.id, plugin.config]);

  const imageMedia = useMemo(
    () => state.media.filter((m) => m.kind !== 'video'),
    [state.media]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveConfig(plugin.id, draft as unknown as Record<string, unknown>);
      setSaved(true);
      setTimeout(() => setSaved(false), 2400);
    } finally {
      setSaving(false);
    }
  };

  const radiusClass =
    draft.shape === 'circle' ? 'rounded-full' : draft.shape === 'rounded' ? 'rounded-xl' : 'rounded-none';

  return (
    <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 rounded-xl overflow-hidden shadow-xs">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-2.5">
          <ArrowUp className="w-4 h-4 text-blue-600" />
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              &ldquo;Top to the Page&rdquo; Plugin Configuration
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Shows your chosen picture button only when the visitor reaches the bottom of a page. Clicking it brings them to the top — nothing else.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : saved ? 'Saved' : 'Save Settings'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close top to the page configuration"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Select Button Picture from CMS Media Library
              </label>
              <select
                value={draft.mediaId || ''}
                onChange={(e) => {
                  const found = imageMedia.find((m) => m.id === e.target.value);
                  setDraft((prev) => ({
                    ...prev,
                    mediaId: found?.id,
                    imageUrl: found ? found.url : '',
                  }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Default Upward Arrow Icon</option>
                {imageMedia.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Or Custom Picture URL
              </label>
              <input
                type="text"
                value={draft.imageUrl}
                placeholder="/api/media/file/... or https://..."
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, imageUrl: e.target.value, mediaId: undefined }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Button Size (px)
              </label>
              <input
                type="number"
                min={36}
                max={128}
                value={draft.sizePx}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, sizePx: Number(e.target.value) || 54 }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Shape
              </label>
              <select
                value={draft.shape}
                onChange={(e) => {
                  setDraft((prev) => ({
                    ...prev,
                    shape: e.target.value as TopToPagePluginConfig['shape'],
                  }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="circle">Circle</option>
                <option value="rounded">Rounded Square</option>
                <option value="square">Sharp Square</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Bottom Corner
              </label>
              <select
                value={draft.position}
                onChange={(e) => {
                  setDraft((prev) => ({
                    ...prev,
                    position: e.target.value === 'bottom-left' ? 'bottom-left' : 'bottom-right',
                  }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Bottom Margin (px)
              </label>
              <input
                type="number"
                min={40}
                max={800}
                value={draft.bottomThresholdPx}
                onChange={(e) => {
                  setDraft((prev) => ({
                    ...prev,
                    bottomThresholdPx: Number(e.target.value) || 220,
                  }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        {/* Live Button Preview */}
        <div className="lg:col-span-4 p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center gap-3 min-h-[160px]">
          <span className="text-[11px] font-medium text-slate-500">Live Button Appearance</span>
          <div
            style={{ width: `${draft.sizePx}px`, height: `${draft.sizePx}px` }}
            className={`${radiusClass} border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden flex items-center justify-center`}
          >
            {draft.imageUrl ? (
              <img
                src={draft.imageUrl}
                alt="Top to the page button preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <ArrowUp className="w-5 h-5 text-slate-800 dark:text-slate-100" />
            )}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            Reveals within {draft.bottomThresholdPx}px of page bottom
          </span>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. "TICKER" SCROLLING NEWS BANNER CONFIGURATOR
 * ==========================================================================*/
const TickerPluginEditor: React.FC<SitePluginsConfigPanelProps> = ({
  plugin,
  state,
  onSaveConfig,
  onClose,
}) => {
  const [draft, setDraft] = useState<TickerPluginConfig>(() =>
    normalizeTickerConfig(plugin.config)
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(normalizeTickerConfig(plugin.config));
  }, [plugin.id, plugin.config]);

  const fontOptions = useMemo(() => {
    const seen = new Set(TICKER_FONT_PRESETS.map((p) => p.stack));
    const cmsPresets = (state.fonts?.presets || [])
      .filter((f) => f.stack && !seen.has(f.stack))
      .map((f) => {
        seen.add(f.stack);
        return {
          label: `CMS Font: ${f.name}`,
          stack: f.stack,
        };
      });
    return [...TICKER_FONT_PRESETS, ...cmsPresets];
  }, [state.fonts]);

  const updateItem = (id: string, patch: Partial<TickerItemConfig>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
    setSaved(false);
  };

  const addItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `tkr-${Date.now().toString(36)}`,
          text: 'Breaking editorial announcement or release note',
          linkUrl: '',
          openInNewTab: false,
        },
      ],
    }));
    setSaved(false);
  };

  const removeItem = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
    setSaved(false);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.items.length) return prev;
      const next = [...prev.items];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveConfig(plugin.id, draft as unknown as Record<string, unknown>);
      setSaved(true);
      setTimeout(() => setSaved(false), 2400);
    } finally {
      setSaving(false);
    }
  };

  const previewDurationSec = Math.max(8, Math.round(900 / Math.max(15, draft.speedPxPerSec)));

  return (
    <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 rounded-xl overflow-hidden shadow-xs">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-2.5">
          <Newspaper className="w-4 h-4 text-blue-600" />
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              &ldquo;Ticker&rdquo; Scrolling News Banner Configuration
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Configure scrolling ticker headlines, clickable links, typography, banner size, and scroll speed.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : saved ? 'Saved' : 'Save Ticker'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticker configuration"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Inline Ticker Preview */}
      <div className="px-5 pt-4">
        <div className="text-[11px] font-medium text-slate-500 mb-1.5">
          Live Banner Preview ({draft.fontSizePx}px · {draft.bannerHeightPx}px high · {draft.speedPxPerSec} px/s)
        </div>
        <div
          style={{
            height: `${draft.bannerHeightPx}px`,
            backgroundColor: draft.backgroundColor,
            color: draft.textColor,
            fontFamily: draft.fontFamily,
            fontSize: `${draft.fontSizePx}px`,
          }}
          className="rounded-lg overflow-hidden flex items-center border border-slate-200 dark:border-slate-700"
        >
          {draft.label && (
            <span
              style={{ backgroundColor: draft.accentColor }}
              className="h-full px-3 inline-flex items-center text-[0.78em] font-bold uppercase tracking-wider text-white shrink-0"
            >
              {draft.label}
            </span>
          )}
          <div className="flex-1 overflow-hidden px-3 whitespace-nowrap">
            <div
              className="inline-flex items-center gap-6"
              style={{
                animation: `vsl-cms-ticker-preview ${previewDurationSec}s linear infinite`,
              }}
            >
              {[...draft.items, ...draft.items].map((it, idx) => (
                <span key={`${it.id}-${idx}`} className="inline-flex items-center gap-2">
                  <span
                    className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
                    style={{ backgroundColor: draft.accentColor }}
                  />
                  <span className={it.linkUrl ? 'underline underline-offset-2 font-semibold' : ''}>
                    {it.text || 'Untitled headline'}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <style>{`@keyframes vsl-cms-ticker-preview{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}`}</style>
      </div>

      <div className="p-5 space-y-5">
        {/* Typography, Size, Speed & Colors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Font Family
            </label>
            <select
              value={draft.fontFamily}
              onChange={(e) => {
                setDraft((p) => ({ ...p, fontFamily: e.target.value }));
                setSaved(false);
              }}
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {fontOptions.map((opt) => (
                <option key={opt.stack} value={opt.stack}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Font Size (px)
              </label>
              <input
                type="number"
                min={11}
                max={32}
                value={draft.fontSizePx}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, fontSizePx: Number(e.target.value) || 14 }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Height (px)
              </label>
              <input
                type="number"
                min={28}
                max={84}
                value={draft.bannerHeightPx}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, bannerHeightPx: Number(e.target.value) || 40 }));
                  setSaved(false);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Scroll Speed ({draft.speedPxPerSec} px/s)
              </label>
              <div className="inline-flex gap-1">
                {[
                  { label: 'Slow', val: 38 },
                  { label: 'Med', val: 70 },
                  { label: 'Fast', val: 135 },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setDraft((p) => ({ ...p, speedPxPerSec: s.val }));
                      setSaved(false);
                    }}
                    className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="range"
              min={15}
              max={240}
              step={5}
              value={draft.speedPxPerSec}
              onChange={(e) => {
                setDraft((p) => ({ ...p, speedPxPerSec: Number(e.target.value) }));
                setSaved(false);
              }}
              className="w-full accent-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
          <div className="col-span-2 md:col-span-1">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Badge Label
            </label>
            <input
              type="text"
              value={draft.label}
              placeholder="LATEST"
              onChange={(e) => {
                setDraft((p) => ({ ...p, label: e.target.value }));
                setSaved(false);
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Position
            </label>
            <select
              value={draft.position}
              onChange={(e) => {
                setDraft((p) => ({ ...p, position: e.target.value === 'bottom' ? 'bottom' : 'top' }));
                setSaved(false);
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="top">Top of Page</option>
              <option value="bottom">Fixed Bottom</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Background
            </label>
            <input
              type="color"
              value={draft.backgroundColor}
              onChange={(e) => {
                setDraft((p) => ({ ...p, backgroundColor: e.target.value }));
                setSaved(false);
              }}
              className="w-full h-8 rounded cursor-pointer border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Text Color
            </label>
            <input
              type="color"
              value={draft.textColor}
              onChange={(e) => {
                setDraft((p) => ({ ...p, textColor: e.target.value }));
                setSaved(false);
              }}
              className="w-full h-8 rounded cursor-pointer border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Accent
            </label>
            <input
              type="color"
              value={draft.accentColor}
              onChange={(e) => {
                setDraft((p) => ({ ...p, accentColor: e.target.value }));
                setSaved(false);
              }}
              className="w-full h-8 rounded cursor-pointer border border-slate-200 dark:border-slate-700"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pb-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.pauseOnHover}
              onChange={(e) => {
                setDraft((p) => ({ ...p, pauseOnHover: e.target.checked }));
                setSaved(false);
              }}
              className="accent-blue-600"
            />
            <span>Pause on hover</span>
          </label>
        </div>

        {/* Auto-Hide & Dismiss Behavior */}
        <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 space-y-2.5">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Auto-Hide &amp; Dismiss Behavior
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.autoHideEnabled)}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, autoHideEnabled: e.target.checked }));
                  setSaved(false);
                }}
                className="accent-blue-600"
              />
              <span>Auto-hide after timer</span>
            </label>
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <label htmlFor="ticker-autohide-sec" className="text-[11px] text-slate-500 whitespace-nowrap">
                Delay (sec):
              </label>
              <input
                id="ticker-autohide-sec"
                type="number"
                min={3}
                max={120}
                disabled={!draft.autoHideEnabled}
                value={draft.autoHideAfterSec ?? 12}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, autoHideAfterSec: Number(e.target.value) }));
                  setSaved(false);
                }}
                className="w-20 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.autoHideOnScroll)}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, autoHideOnScroll: e.target.checked }));
                  setSaved(false);
                }}
                className="accent-blue-600"
              />
              <span>Auto-hide on scroll down</span>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.allowDismiss !== false}
              onChange={(e) => {
                setDraft((p) => ({ ...p, allowDismiss: e.target.checked }));
                setSaved(false);
              }}
              className="accent-blue-600"
            />
            <span>Show manual close (×) button on the ticker banner</span>
          </label>
        </div>

        {/* Ticker Items (Text + Optional Links) */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Ticker Headlines &amp; Links ({draft.items.length})
            </span>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 dark:bg-blue-600 text-white text-[11px] font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Ticker Item</span>
            </button>
          </div>

          <div className="space-y-2">
            {draft.items.map((item, idx) => (
              <div
                key={item.id}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-400 w-5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <input
                    type="text"
                    value={item.text}
                    placeholder="Headline text..."
                    onChange={(e) => updateItem(item.id, { text: e.target.value })}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    aria-label="Move ticker item up"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move ticker item down"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === draft.items.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove ticker item"
                    onClick={() => removeItem(item.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="pl-7 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="md:col-span-5 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={item.linkUrl}
                      placeholder="Optional link (https://..., store.html, posts/...)"
                      onChange={(e) => updateItem(item.id, { linkUrl: e.target.value })}
                      className="w-full px-2 py-1 text-[11px] font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) updateItem(item.id, { linkUrl: e.target.value });
                      }}
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-500"
                    >
                      <option value="">Quick-link CMS content...</option>
                      <option value="index.html">Homepage</option>
                      <option value="store.html">Storefront</option>
                      {state.pages.map((pg) => (
                        <option key={pg.id} value={`${pg.slug}.html`}>
                          Page: {pg.title}
                        </option>
                      ))}
                      {state.posts.map((pt) => (
                        <option key={pt.id} value={`posts/${pt.slug}.html`}>
                          Post: {pt.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="md:col-span-3 inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.openInNewTab}
                      onChange={(e) => updateItem(item.id, { openInNewTab: e.target.checked })}
                      className="accent-blue-600"
                    />
                    <span>New tab</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
