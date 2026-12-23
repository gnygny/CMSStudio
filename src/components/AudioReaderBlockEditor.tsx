import React, { useEffect, useMemo, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import {
  FolderOpen,
  Music,
  Palette,
  Play,
  Sliders,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type {
  AudioReaderButtonShape,
  AudioReaderButtonSize,
  AudioReaderButtonStyle,
  AudioReaderConfig,
  AudioReaderShadowPreset,
  AudioReaderWidthPreset,
  MediaItem,
} from '../types/cms';
import {
  AUDIO_READER_BUTTON_SHAPES,
  AUDIO_READER_BUTTON_SIZES,
  AUDIO_READER_BUTTON_STYLES,
  AUDIO_READER_SHADOW_PRESETS,
  AUDIO_READER_WIDTH_PRESETS,
  formatAudioReaderTime,
  normalizeAudioReaderConfig,
  resolveAudioReaderShadowCss,
} from '../utils/audioReader';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

const cardCls =
  'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4';
const sectionCls =
  'pt-3.5 border-t border-slate-200/80 dark:border-slate-800 space-y-3';
const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-300';

const STYLE_PRESETS: Array<{
  id: string;
  label: string;
  patch: Partial<AudioReaderConfig>;
}> = [
  {
    id: 'midnight',
    label: 'Midnight Cyan',
    patch: {
      backgroundColor: '#0f172a',
      borderColor: '#334155',
      showBorder: true,
      textColor: '#f8fafc',
      waveColor: '#64748b',
      progressColor: '#38bdf8',
      cursorColor: '#f8fafc',
      buttonBgColor: '#38bdf8',
      buttonIconColor: '#0f172a',
      shadowPreset: 'medium',
      shadowColor: '#0f172a',
    },
  },
  {
    id: 'paper',
    label: 'Editorial Paper',
    patch: {
      backgroundColor: '#ffffff',
      borderColor: '#e2e8f0',
      showBorder: true,
      textColor: '#0f172a',
      waveColor: '#cbd5e1',
      progressColor: '#4f46e5',
      cursorColor: '#1e1b4b',
      buttonBgColor: '#4f46e5',
      buttonIconColor: '#ffffff',
      shadowPreset: 'subtle',
      shadowColor: '#0f172a',
    },
  },
  {
    id: 'emerald',
    label: 'Studio Emerald',
    patch: {
      backgroundColor: '#052e2b',
      borderColor: '#115e59',
      showBorder: true,
      textColor: '#ecfdf5',
      waveColor: '#2dd4bf',
      progressColor: '#34d399',
      cursorColor: '#ffffff',
      buttonBgColor: '#10b981',
      buttonIconColor: '#022c22',
      shadowPreset: 'colored-glow',
      shadowColor: '#10b981',
    },
  },
  {
    id: 'poster',
    label: 'Warm Offset',
    patch: {
      backgroundColor: '#fffbeb',
      borderColor: '#18181b',
      showBorder: true,
      textColor: '#18181b',
      waveColor: '#d6d3d1',
      progressColor: '#ea580c',
      cursorColor: '#18181b',
      buttonBgColor: '#ea580c',
      buttonIconColor: '#ffffff',
      shadowPreset: 'hard-offset',
      shadowColor: '#18181b',
    },
  },
];

function isAudioMediaItem(item: MediaItem): boolean {
  return (
    item.kind === 'audio' ||
    /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i.test(item.url) ||
    /demo-audio/i.test(item.url)
  );
}

function hexAlpha(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace(/^#/, '');
  let r = 56;
  let g = 189;
  let b = 248;
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface AudioReaderBlockEditorProps {
  value?: Partial<AudioReaderConfig>;
  media: MediaItem[];
  onChange: (next: AudioReaderConfig) => void;
}

export const AudioReaderBlockEditor: React.FC<AudioReaderBlockEditorProps> = ({
  value,
  media,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeAudioReaderConfig(value), [value]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);
  const waveContainerRef = useRef<HTMLDivElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const wsRef = useRef<WaveSurfer | null>(null);

  const audioItems = useMemo(() => media.filter(isAudioMediaItem), [media]);

  const selectedMedia = useMemo(
    () => audioItems.find((m) => m.url === cfg.audioUrl) || null,
    [audioItems, cfg.audioUrl]
  );

  const patch = (partial: Partial<AudioReaderConfig>) => {
    onChange(normalizeAudioReaderConfig({ ...cfg, ...partial }));
  };

  // Mount WaveSurfer instance when audioUrl changes
  useEffect(() => {
    const container = waveContainerRef.current;
    if (!container) return;

    if (wsRef.current) {
      try {
        wsRef.current.destroy();
      } catch {
        // Ignore teardown errors
      }
      wsRef.current = null;
    }

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setLoadError(null);
    setFallbackActive(false);

    if (!cfg.audioUrl) {
      return;
    }

    let disposed = false;
    const mediaEl = audioElRef.current || undefined;
    if (mediaEl) {
      try {
        mediaEl.pause();
        mediaEl.currentTime = 0;
        if (mediaEl.getAttribute('src') !== cfg.audioUrl) {
          mediaEl.src = cfg.audioUrl;
        }
        mediaEl.load();
      } catch {
        // Ignore audio reset errors
      }
    }

    const ws = WaveSurfer.create({
      container,
      url: cfg.audioUrl,
      media: mediaEl,
      height: cfg.waveformHeightPx,
      waveColor: cfg.waveColor,
      progressColor: cfg.progressColor,
      cursorColor: cfg.cursorColor,
      cursorWidth: cfg.cursorWidth,
      barWidth: cfg.barWidth,
      barGap: cfg.barGap,
      barRadius: cfg.barRadius,
      normalize: cfg.normalize,
      interact: true,
      dragToSeek: true,
      fillParent: true,
    });

    wsRef.current = ws;

    ws.on('ready', (dur) => {
      if (disposed) return;
      const d = Number.isFinite(dur) && dur > 0 ? dur : ws.getDuration() || mediaEl?.duration || 0;
      setDuration(Number.isFinite(d) ? d : 0);
      setLoadError(null);
      setFallbackActive(false);
    });
    ws.on('play', () => {
      if (!disposed) setIsPlaying(true);
    });
    ws.on('pause', () => {
      if (!disposed) setIsPlaying(false);
    });
    ws.on('finish', () => {
      if (disposed) return;
      try {
        ws.setTime(0);
      } catch {
        // Ignore
      }
      setIsPlaying(false);
      setCurrentTime(0);
    });
    ws.on('timeupdate', (cur) => {
      if (!disposed) setCurrentTime(cur);
    });
    ws.on('seeking', (cur) => {
      if (!disposed) setCurrentTime(cur);
    });
    ws.on('interaction', (newTime) => {
      if (!disposed) setCurrentTime(newTime);
    });
    ws.on('error', () => {
      if (disposed) return;
      setIsPlaying(false);
      setFallbackActive(true);
      setLoadError(null);
    });

    return () => {
      disposed = true;
      wsRef.current = null;
      try {
        ws.destroy();
      } catch {
        // Ignore AbortError on destroy during load
      }
    };
    // Only recreate WaveSurfer when audio source URL changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.audioUrl]);

  // Apply live visual customization updates to WaveSurfer without reloading audio
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    try {
      ws.setOptions({
        height: cfg.waveformHeightPx,
        waveColor: cfg.waveColor,
        progressColor: cfg.progressColor,
        cursorColor: cfg.cursorColor,
        cursorWidth: cfg.cursorWidth,
        barWidth: cfg.barWidth,
        barGap: cfg.barGap,
        barRadius: cfg.barRadius,
        normalize: cfg.normalize,
      });
    } catch {
      // Ignore if instance is mid-teardown
    }
  }, [
    cfg.waveformHeightPx,
    cfg.waveColor,
    cfg.progressColor,
    cfg.cursorColor,
    cfg.cursorWidth,
    cfg.barWidth,
    cfg.barGap,
    cfg.barRadius,
    cfg.normalize,
  ]);

  const handleTogglePlayStop = () => {
    if (!cfg.audioUrl) return;
    const ws = wsRef.current;
    const audioEl = audioElRef.current;
    if (fallbackActive && audioEl) {
      if (!audioEl.paused) {
        audioEl.pause();
        audioEl.currentTime = 0;
        setIsPlaying(false);
        setCurrentTime(0);
      } else {
        audioEl.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false)
        );
      }
      return;
    }
    if (!ws) return;
    if (ws.isPlaying()) {
      ws.stop();
      setIsPlaying(false);
      setCurrentTime(0);
    } else {
      ws.play().catch(() => {
        if (audioEl) {
          audioEl.play().then(
            () => {
              setFallbackActive(true);
              setIsPlaying(true);
            },
            () => setIsPlaying(false)
          );
        } else {
          setIsPlaying(false);
        }
      });
    }
  };

  // Sync time/ended events from fallback <audio> element when fallbackActive is true
  useEffect(() => {
    const audioEl = audioElRef.current;
    if (!audioEl || !fallbackActive) return;
    const onTime = () => setCurrentTime(audioEl.currentTime || 0);
    const onMeta = () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        setDuration(audioEl.duration);
      }
    };
    const onEnd = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    audioEl.addEventListener('timeupdate', onTime);
    audioEl.addEventListener('loadedmetadata', onMeta);
    audioEl.addEventListener('ended', onEnd);
    return () => {
      audioEl.removeEventListener('timeupdate', onTime);
      audioEl.removeEventListener('loadedmetadata', onMeta);
      audioEl.removeEventListener('ended', onEnd);
    };
  }, [fallbackActive]);

  const fallbackBars = useMemo(() => {
    let seed = 17;
    const key = cfg.audioUrl || 'audio';
    for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 9973;
    return Array.from({ length: 64 }, (_, i) => {
      const v = Math.sin(i * 0.43 + seed) * 0.35 + Math.cos(i * 0.19 + seed * 0.5) * 0.25 + 0.52;
      return Math.max(0.14, Math.min(0.96, v));
    });
  }, [cfg.audioUrl]);

  // Compute live preview button styles
  const btnPx = cfg.buttonSize === 'sm' ? 44 : cfg.buttonSize === 'lg' ? 62 : 52;
  const iconPx = cfg.buttonSize === 'sm' ? 18 : cfg.buttonSize === 'lg' ? 26 : 22;
  const btnRadius =
    cfg.buttonShape === 'circle' || cfg.buttonShape === 'pill'
      ? '9999px'
      : cfg.buttonShape === 'rounded'
        ? '14px'
        : '4px';

  const buttonInlineStyle: React.CSSProperties = {
    minWidth: btnPx,
    minHeight: btnPx,
    width: cfg.buttonShape === 'pill' ? 'auto' : btnPx,
    height: btnPx,
    padding: cfg.buttonShape === 'pill' ? '0 18px' : 0,
    borderRadius: btnRadius,
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: cfg.buttonStyle === 'outline' ? cfg.buttonBgColor : 'transparent',
    background:
      cfg.buttonStyle === 'outline'
        ? 'transparent'
        : cfg.buttonStyle === 'soft'
          ? hexAlpha(cfg.buttonBgColor, 0.16)
          : cfg.buttonStyle === 'gradient'
            ? `linear-gradient(135deg, ${cfg.buttonBgColor}, ${cfg.progressColor})`
            : cfg.buttonBgColor,
    color:
      cfg.buttonStyle === 'outline' || cfg.buttonStyle === 'soft'
        ? cfg.buttonBgColor
        : cfg.buttonIconColor,
    boxShadow:
      cfg.buttonStyle === 'solid' || cfg.buttonStyle === 'gradient'
        ? `0 6px 16px -4px ${hexAlpha(cfg.buttonBgColor, 0.35)}`
        : 'none',
  };

  const previewMaxWidth =
    cfg.widthPreset === 'compact'
      ? 420
      : cfg.widthPreset === 'medium'
        ? 580
        : cfg.widthPreset === 'wide'
          ? 740
          : '100%';

  return (
    <div className={cardCls} data-testid="audio-reader-editor">
      <audio ref={audioElRef} src={cfg.audioUrl || undefined} preload="metadata" className="hidden" />
      {/* Live Interactive WaveSurfer.js Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Music className="w-3.5 h-3.5 text-indigo-500" />
            <span>Reader Live Preview (wavesurfer.js)</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Click anywhere on the spectrum to seek
          </span>
        </div>

        <div className="p-5 rounded-xl bg-slate-100/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div
            data-testid="audio-reader-preview-card"
            data-state={isPlaying ? 'playing' : 'idle'}
            style={{
              maxWidth: previewMaxWidth,
              margin: '0 auto',
              background: cfg.backgroundColor,
              color: cfg.textColor,
              border: cfg.showBorder ? `1px solid ${cfg.borderColor}` : '1px solid transparent',
              borderRadius: cfg.widthPreset === 'full-bleed' ? 0 : cfg.borderRadiusPx,
              padding: cfg.paddingPx,
              boxShadow: resolveAudioReaderShadowCss(cfg.shadowPreset, cfg.shadowColor),
            }}
          >
            {(cfg.title.trim() || cfg.subtitle.trim() || cfg.showTime) && (
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <div className="min-w-0 flex-1">
                  {cfg.title.trim() && (
                    <div className="text-sm font-semibold truncate">{cfg.title.trim()}</div>
                  )}
                  {cfg.subtitle.trim() && (
                    <div className="text-xs opacity-70 truncate mt-0.5">{cfg.subtitle.trim()}</div>
                  )}
                </div>
                {cfg.showTime && (
                  <div
                    data-testid="audio-reader-preview-time"
                    className="text-xs font-medium tabular-nums opacity-80 shrink-0"
                  >
                    {formatAudioReaderTime(currentTime)} / {formatAudioReaderTime(duration)}
                  </div>
                )}
              </div>
            )}

            <div
              className={`flex items-center gap-4 ${
                cfg.buttonPosition === 'right' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <button
                type="button"
                data-testid="audio-reader-preview-toggle"
                onClick={handleTogglePlayStop}
                disabled={!cfg.audioUrl}
                aria-label={isPlaying ? `Stop ${cfg.title || 'audio'}` : `Play ${cfg.title || 'audio'}`}
                aria-pressed={isPlaying}
                style={buttonInlineStyle}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 font-semibold transition-transform hover:scale-105 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {isPlaying ? (
                  <Square style={{ width: iconPx, height: iconPx }} className="fill-current" />
                ) : (
                  <Play
                    style={{ width: iconPx, height: iconPx, transform: 'translateX(1px)' }}
                    className="fill-current"
                  />
                )}
                {cfg.buttonShape === 'pill' && (
                  <span className="text-xs">{isPlaying ? 'Stop' : 'Play'}</span>
                )}
              </button>

              <div className="flex-1 min-w-0">
                <div
                  ref={waveContainerRef}
                  data-testid="audio-reader-preview-waveform"
                  className={`w-full cursor-pointer ${fallbackActive ? 'hidden' : ''}`}
                  style={{ minHeight: cfg.waveformHeightPx }}
                />
                {fallbackActive && cfg.audioUrl && (
                  <div
                    role="slider"
                    aria-label="Audio spectrum seek bar"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(duration || 100)}
                    aria-valuenow={Math.round(currentTime)}
                    tabIndex={0}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                      const audioEl = audioElRef.current;
                      if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
                        audioEl.currentTime = ratio * audioEl.duration;
                        setCurrentTime(audioEl.currentTime);
                      }
                    }}
                    className="w-full flex items-center cursor-pointer select-none"
                    style={{ height: cfg.waveformHeightPx, gap: `${Math.max(1, cfg.barGap)}px` }}
                  >
                    {fallbackBars.map((h, i) => {
                      const ratio = duration > 0 ? currentTime / duration : 0;
                      const played = i / fallbackBars.length <= ratio;
                      return (
                        <span
                          key={i}
                          className="flex-1"
                          style={{
                            height: `${Math.round(h * 100)}%`,
                            backgroundColor: played ? cfg.progressColor : cfg.waveColor,
                            borderRadius: `${cfg.barRadius}px`,
                          }}
                        />
                      );
                    })}
                  </div>
                )}
                {!cfg.audioUrl && (
                  <div className="text-xs opacity-70 py-2">
                    Select an audio file from your Media Library below to render its waveform.
                  </div>
                )}
                {loadError && (
                  <div className="text-xs text-rose-400 mt-1">{loadError}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Audio Source & Track Info */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            Audio Source (Media Library)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="audio-reader-open-library"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Choose from Library</span>
            </button>
            <button
              type="button"
              onClick={() =>
                patch({
                  audioUrl: '/api/media/demo-audio',
                  title: cfg.title || 'Verselio Demo Track',
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Demo Audio</span>
            </button>
            {cfg.audioUrl && (
              <button
                type="button"
                onClick={() => patch({ audioUrl: '' })}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                title="Clear selected audio"
                aria-label="Clear selected audio"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
          Selected:{' '}
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {selectedMedia
              ? selectedMedia.filename
              : cfg.audioUrl === '/api/media/demo-audio'
                ? 'Built-in Demo Audio (/api/media/demo-audio)'
                : cfg.audioUrl || 'None selected'}
          </span>
        </div>

        {audioItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {audioItems.slice(0, 6).map((item) => {
              const active = cfg.audioUrl === item.url;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    patch({
                      audioUrl: item.url,
                      title: cfg.title || item.filename.replace(/\.[^.]+$/, ''),
                    })
                  }
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors truncate max-w-[180px] cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {item.filename}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className={labelCls}>
            Track Title
            <input
              type="text"
              value={cfg.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="Episode 01 — Field Recording"
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className={labelCls}>
            Subtitle (Optional)
            <input
              type="text"
              value={cfg.subtitle}
              onChange={(e) => patch({ subtitle: e.target.value })}
              placeholder="Artist, chapter, or notes"
              className={`${inputCls} mt-1`}
            />
          </label>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showTime}
                onChange={(e) => patch({ showTime: e.target.checked })}
                className="rounded accent-indigo-600"
              />
              <span>Show Time Progress (0:00)</span>
            </label>
          </div>
        </div>
      </div>

      {/* 2. Size & Spectrum Geometry */}
      <div className={sectionCls}>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
          <Sliders className="w-3.5 h-3.5 text-indigo-500" />
          <span>Size & Audio Spectrum</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className={labelCls}>
            Block Width
            <select
              value={cfg.widthPreset}
              onChange={(e) => patch({ widthPreset: e.target.value as AudioReaderWidthPreset })}
              className={`${inputCls} mt-1`}
            >
              {AUDIO_READER_WIDTH_PRESETS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            Spectrum Height (<span className="tabular-nums">{cfg.waveformHeightPx}px</span>)
            <input
              type="range"
              min={32}
              max={180}
              step={4}
              value={cfg.waveformHeightPx}
              onChange={(e) => patch({ waveformHeightPx: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className={labelCls}>
            Inner Padding (<span className="tabular-nums">{cfg.paddingPx}px</span>)
            <input
              type="range"
              min={10}
              max={44}
              step={2}
              value={cfg.paddingPx}
              onChange={(e) => patch({ paddingPx: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className={labelCls}>
            Corner Radius (<span className="tabular-nums">{cfg.borderRadiusPx}px</span>)
            <input
              type="range"
              min={0}
              max={36}
              step={2}
              value={cfg.borderRadiusPx}
              disabled={cfg.widthPreset === 'full-bleed'}
              onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600 disabled:opacity-40"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-center">
          <label className={labelCls}>
            Bar Width (<span className="tabular-nums">{cfg.barWidth}px</span>)
            <input
              type="range"
              min={1}
              max={10}
              value={cfg.barWidth}
              onChange={(e) => patch({ barWidth: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className={labelCls}>
            Bar Gap (<span className="tabular-nums">{cfg.barGap}px</span>)
            <input
              type="range"
              min={0}
              max={8}
              value={cfg.barGap}
              onChange={(e) => patch({ barGap: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className={labelCls}>
            Bar Roundness (<span className="tabular-nums">{cfg.barRadius}px</span>)
            <input
              type="range"
              min={0}
              max={10}
              value={cfg.barRadius}
              onChange={(e) => patch({ barRadius: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className={labelCls}>
            Cursor Width (<span className="tabular-nums">{cfg.cursorWidth}px</span>)
            <input
              type="range"
              min={0}
              max={6}
              value={cfg.cursorWidth}
              onChange={(e) => patch({ cursorWidth: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 pt-3 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.normalize}
              onChange={(e) => patch({ normalize: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            <span>Normalize Peaks</span>
          </label>
        </div>
      </div>

      {/* 3. Play / Stop Button Customization */}
      <div className={sectionCls}>
        <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          Play / Stop Button
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className={labelCls}>
            Button Shape
            <select
              value={cfg.buttonShape}
              onChange={(e) => patch({ buttonShape: e.target.value as AudioReaderButtonShape })}
              className={`${inputCls} mt-1`}
            >
              {AUDIO_READER_BUTTON_SHAPES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            Button Size
            <select
              value={cfg.buttonSize}
              onChange={(e) => patch({ buttonSize: e.target.value as AudioReaderButtonSize })}
              className={`${inputCls} mt-1`}
            >
              {AUDIO_READER_BUTTON_SIZES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            Button Style
            <select
              value={cfg.buttonStyle}
              onChange={(e) => patch({ buttonStyle: e.target.value as AudioReaderButtonStyle })}
              className={`${inputCls} mt-1`}
            >
              {AUDIO_READER_BUTTON_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            Button Position
            <select
              value={cfg.buttonPosition}
              onChange={(e) => patch({ buttonPosition: e.target.value as 'left' | 'right' })}
              className={`${inputCls} mt-1`}
            >
              <option value="left">Left of Spectrum</option>
              <option value="right">Right of Spectrum</option>
            </select>
          </label>
        </div>
      </div>

      {/* 4. Colors & Shadow */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Palette className="w-3.5 h-3.5 text-indigo-500" />
            <span>Colors, Border & Shadow</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {STYLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => patch(preset.patch)}
                className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {(
            [
              ['backgroundColor', 'Card BG'],
              ['textColor', 'Text'],
              ['waveColor', 'Spectrum'],
              ['progressColor', 'Progress'],
              ['cursorColor', 'Cursor'],
              ['buttonBgColor', 'Button Accent'],
              ['buttonIconColor', 'Button Icon'],
              ['borderColor', 'Border'],
              ['shadowColor', 'Shadow Color'],
            ] as Array<[keyof AudioReaderConfig, string]>
          ).map(([key, label]) => (
            <label key={key} className={labelCls}>
              {label}
              <input
                type="color"
                value={String(cfg[key])}
                onChange={(e) => patch({ [key]: e.target.value } as Partial<AudioReaderConfig>)}
                className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <label className={labelCls}>
            Drop Shadow
            <select
              value={cfg.shadowPreset}
              onChange={(e) => patch({ shadowPreset: e.target.value as AudioReaderShadowPreset })}
              className={`${inputCls} mt-1`}
            >
              {AUDIO_READER_SHADOW_PRESETS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 pb-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showBorder}
              onChange={(e) => patch({ showBorder: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            <span>Show Outer Border</span>
          </label>
        </div>
      </div>

      <MediaLibraryPickerModal
        open={pickerOpen}
        media={media}
        accept="audio"
        title="Select Audio for Reader"
        subtitle="Pick an audio track from your Verselio Media Library."
        selectedUrls={cfg.audioUrl ? [cfg.audioUrl] : []}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            patch({
              audioUrl: picked.url,
              title:
                cfg.title && cfg.title !== 'Audio Track'
                  ? cfg.title
                  : picked.filename.replace(/\.[^.]+$/, ''),
            });
          }
          setPickerOpen(false);
        }}
      />
    </div>
  );
};
