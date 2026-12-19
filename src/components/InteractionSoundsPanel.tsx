import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FolderOpen,
  GitBranch,
  Link2,
  Loader2,
  MousePointerClick,
  Play,
  RotateCcw,
  Save,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../api/client';
import type {
  CmsStateBundle,
  InteractionSoundsConfig,
  InteractionSoundTarget,
  MediaItem,
} from '../types/cms';
import {
  DEFAULT_INTERACTION_SOUNDS_CONFIG,
  INTERACTION_SOUND_TARGETS,
  normalizeInteractionSoundsConfig,
  playInteractionSound,
} from '../utils/interactionSounds';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

interface InteractionSoundsPanelProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

const TARGET_STYLE_MAP: Record<
  InteractionSoundTarget,
  { icon: React.ComponentType<{ className?: string }>; badge: string }
> = {
  menu: {
    icon: Compass,
    badge: 'bg-indigo-100/90 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  submenu: {
    icon: GitBranch,
    badge: 'bg-sky-100/90 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
  },
  link: {
    icon: Link2,
    badge: 'bg-emerald-100/90 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  button: {
    icon: MousePointerClick,
    badge: 'bg-violet-100/90 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300',
  },
  search: {
    icon: Search,
    badge: 'bg-amber-100/90 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
  },
};

export const InteractionSoundsPanel: React.FC<InteractionSoundsPanelProps> = ({
  state,
  onStateChange,
}) => {
  const [draft, setDraft] = useState<InteractionSoundsConfig>(() =>
    normalizeInteractionSoundsConfig(state.siteSettings.interactionSounds)
  );
  const [pickerTarget, setPickerTarget] = useState<InteractionSoundTarget | null>(null);
  const [playingTarget, setPlayingTarget] = useState<InteractionSoundTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const triggerPreview = (target: InteractionSoundTarget) => {
    const fx = draft[target];
    if (!fx.audioUrl) return;
    if (fx.volume <= 0) {
      setNotice({
        kind: 'error',
        text: `${
          INTERACTION_SOUND_TARGETS.find((t) => t.key === target)?.label || 'Effect'
        } volume is 0% — raise its volume slider to hear it.`,
      });
      return;
    }
    setNotice((prev) => (prev?.kind === 'error' ? null : prev));
    setPlayingTarget(target);
    playInteractionSound(fx.audioUrl, fx.volume);
    window.setTimeout(() => {
      setPlayingTarget((cur) => (cur === target ? null : cur));
    }, 280);
  };

  useEffect(() => {
    setDraft(normalizeInteractionSoundsConfig(state.siteSettings.interactionSounds));
  }, [state.siteSettings.interactionSounds]);

  const audioMediaCount = state.media.filter(
    (m) => m.kind === 'audio' || /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i.test(m.url)
  ).length;

  const updateEffect = (
    target: InteractionSoundTarget,
    patch: Partial<InteractionSoundsConfig[InteractionSoundTarget]>
  ) => {
    setDraft((prev) => ({
      ...prev,
      [target]: {
        ...prev[target],
        ...patch,
      },
    }));
  };

  const handleSelectAudio = (items: MediaItem[]) => {
    if (!pickerTarget || items.length === 0) {
      setPickerTarget(null);
      return;
    }
    const chosen = items[0];
    updateEffect(pickerTarget, {
      audioUrl: chosen.url,
      audioTitle: chosen.title || chosen.filename,
      enabled: true,
    });
    playInteractionSound(chosen.url, draft[pickerTarget].volume);
    setPickerTarget(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const normalized = normalizeInteractionSoundsConfig(draft);
      const res = await api.saveCollection('siteSettings', {
        ...state.siteSettings,
        interactionSounds: normalized,
      });
      onStateChange(res.state);
      setNotice({
        kind: 'success',
        text: normalized.enabled
          ? 'Click sound effects saved and rebuilt into your static CMS.'
          : 'Click sound effects disabled and stripped from static CMS output.',
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save click sound settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setDraft({
      ...DEFAULT_INTERACTION_SOUNDS_CONFIG,
      enabled: draft.enabled,
      applyInAdmin: draft.applyInAdmin,
    });
    setNotice(null);
  };

  return (
    <div className="space-y-6" data-testid="interaction-sounds-panel">
      {/* Master Control Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-indigo-100/90 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300 inline-flex items-center justify-center shrink-0">
              {draft.enabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Interaction Click Sounds
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Optional audio feedback for menus, sub-menus, links, buttons, and search. Choose any audio file from the Media Library ({audioMediaCount} audio clips available) and tune individual volumes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              data-vsl-sound="none"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Distinct Defaults</span>
            </button>
            <button
              type="button"
              data-vsl-sound="none"
              data-testid="sounds-save-btn"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Saving...' : 'Save & Rebuild CMS'}</span>
            </button>
          </div>
        </div>

        {/* Master Optional Enable/Disable + Studio Scope Switches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                Enable Interaction Click Sounds
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {draft.enabled
                  ? 'Active on generated static site (and Preview Site).'
                  : 'Disabled — zero audio files or sound JS emitted in export.'}
              </div>
            </div>
            <input
              type="checkbox"
              data-testid="sounds-master-toggle"
              data-vsl-sound="none"
              checked={draft.enabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-4 h-4 rounded accent-indigo-600 cursor-pointer shrink-0"
            />
          </label>

          <label
            className={`flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer transition-opacity ${
              draft.enabled ? 'opacity-100' : 'opacity-55'
            }`}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                Also Play Inside Verselio Studio
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Hear configured click sounds while navigating menus, links, and buttons in the CMS.
              </div>
            </div>
            <input
              type="checkbox"
              data-testid="sounds-admin-toggle"
              data-vsl-sound="none"
              disabled={!draft.enabled}
              checked={Boolean(draft.applyInAdmin)}
              onChange={(e) => setDraft((prev) => ({ ...prev, applyInAdmin: e.target.checked }))}
              className="w-4 h-4 rounded accent-indigo-600 cursor-pointer shrink-0 disabled:cursor-not-allowed"
            />
          </label>
        </div>

        {notice && (
          <div
            role="status"
            data-testid="sounds-status-banner"
            className={`px-4 py-2.5 rounded-xl border text-xs flex items-center gap-2 ${
              notice.kind === 'success'
                ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
        )}
      </div>

      {/* 4 Distinct Interaction Sound Effect Cards */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity ${
          draft.enabled ? 'opacity-100' : 'opacity-60'
        }`}
      >
        {INTERACTION_SOUND_TARGETS.map(({ key, label, description }) => {
          const fx = draft[key];
          const tone = TARGET_STYLE_MAP[key];
          const Icon = tone.icon;
          const active = draft.enabled && fx.enabled;

          return (
            <div
              key={key}
              data-testid={`sound-card-${key}`}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-4"
            >
              {/* Card Header & Per-Effect Toggle */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${tone.badge}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{label}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {description}
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                  <span>{fx.enabled ? 'On' : 'Off'}</span>
                  <input
                    type="checkbox"
                    data-testid={`sound-toggle-${key}`}
                    data-vsl-sound="none"
                    checked={fx.enabled}
                    onChange={(e) => updateEffect(key, { enabled: e.target.checked })}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                  />
                </label>
              </div>

              {/* Media Library Audio Selector Row */}
              <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Selected Media Library Sound
                  </div>
                  <div
                    data-testid={`sound-selected-title-${key}`}
                    className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-0.5"
                  >
                    {fx.audioTitle || (fx.audioUrl ? fx.audioUrl.split('/').pop() : 'No audio selected')}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid={`sound-test-${key}`}
                    data-vsl-sound="none"
                    disabled={!fx.audioUrl}
                    onClick={() => triggerPreview(key)}
                    title={`Preview ${label} sound at ${fx.volume}% volume`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 transition-colors ${
                      playingTarget === key
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Play className={`w-3 h-3 ${playingTarget === key ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
                    <span>Test</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`sound-pick-${key}`}
                    data-vsl-sound="none"
                    onClick={() => setPickerTarget(key)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Media Library</span>
                  </button>
                </div>
              </div>

              {/* Per-Effect Volume Control */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    data-vsl-sound="none"
                    onClick={() => updateEffect(key, { volume: fx.volume > 0 ? 0 : 65 })}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {fx.volume === 0 || !active ? (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    )}
                    <span>Effect Volume</span>
                  </button>
                  <span
                    data-testid={`sound-volume-label-${key}`}
                    className="font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200"
                  >
                    {fx.volume}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  aria-label={`${label} volume`}
                  data-testid={`sound-volume-${key}`}
                  value={fx.volume}
                  onChange={(e) => updateEffect(key, { volume: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-lg accent-indigo-600 cursor-pointer bg-slate-200 dark:bg-slate-800"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Comparison Sandbox */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
            Compare All 5 Click Sounds Live
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Click each sample element to audition your distinct audio selections at their configured volumes.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {INTERACTION_SOUND_TARGETS.map(({ key, shortLabel }) => {
            const fx = draft[key];
            const isPlaying = playingTarget === key;
            return (
              <button
                key={key}
                type="button"
                data-testid={`sound-compare-${key}`}
                data-vsl-sound="none"
                disabled={!fx.audioUrl}
                onClick={() => triggerPreview(key)}
                title={`Play ${shortLabel} sound (${fx.volume}% volume)`}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 transition-all ${
                  isPlaying
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs scale-[0.98]'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/40'
                }`}
              >
                <Play className={`w-3 h-3 ${isPlaying ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
                <span>{shortLabel}</span>
                <span className={`font-mono text-[10px] tabular-nums ${isPlaying ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500'}`}>
                  {fx.volume}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Media Library Audio Picker Modal */}
      <MediaLibraryPickerModal
        open={pickerTarget !== null}
        media={state.media}
        accept="audio"
        multiple={false}
        title={
          pickerTarget
            ? `Choose Audio for ${
                INTERACTION_SOUND_TARGETS.find((t) => t.key === pickerTarget)?.label || 'Click'
              }`
            : 'Choose Audio from Media Library'
        }
        subtitle="Select any built-in click sound effect or uploaded audio file from your Media Library."
        selectedUrls={pickerTarget && draft[pickerTarget].audioUrl ? [draft[pickerTarget].audioUrl] : []}
        onClose={() => setPickerTarget(null)}
        onSelect={handleSelectAudio}
      />
    </div>
  );
};
