import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Disc3,
  FolderOpen,
  Image as ImageIcon,
  ListMusic,
  Maximize2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {
  MediaItem,
  VinylDeckMode,
  VinylHighlightStyle,
  VinylLabelStyle,
  VinylPlayerConfig,
  VinylSideMode,
  VinylThemePreset,
  VinylTonearmFinish,
  VinylTrackItem,
  VinylTransitionStyle,
  VinylTurntableFinish,
} from '../types/cms';
import {
  VINYL_DECK_MODES,
  VINYL_HIGHLIGHT_STYLES,
  VINYL_LABEL_STYLES,
  VINYL_SERIF_FONTS,
  VINYL_SIDE_MODES,
  VINYL_THEME_PRESETS,
  VINYL_TONEARM_FINISHES,
  VINYL_TRANSITION_STYLES,
  VINYL_TURNTABLE_FINISHES,
  buildVinylPlayerStaticCss,
  formatVinylTime,
  generateVinylWaveformBars,
  normalizeVinylPlayerConfig,
  renderTurntableDeckSvg,
  renderVinylCenterLabelSvg,
} from '../utils/vinylMusicPlayer';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

interface VinylMusicPlayerEditorProps {
  value?: Partial<VinylPlayerConfig>;
  media: MediaItem[];
  onChange: (next: VinylPlayerConfig) => void;
}

const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-300';

export const VinylMusicPlayerEditor: React.FC<VinylMusicPlayerEditorProps> = ({
  value,
  media,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeVinylPlayerConfig(value), [value]);
  const staticCss = useMemo(() => buildVinylPlayerStaticCss(), []);

  const [settingsTab, setSettingsTab] = useState<'appearance' | 'motion' | 'tracks'>('appearance');
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [useSimClock, setUseSimClock] = useState(false);
  const [sideTab, setSideTab] = useState<'covers' | 'playlist'>(cfg.defaultSideTab);
  const [expandedCoverIdx, setExpandedCoverIdx] = useState<number | null>(null);
  const [ghostTrack, setGhostTrack] = useState<VinylTrackItem | null>(null);
  const [swapDir, setSwapDir] = useState<'next' | 'prev' | null>(null);
  const [swapTick, setSwapTick] = useState(0);
  const [editingTrackIdx, setEditingTrackIdx] = useState(0);
  const [railThumbStyle, setRailThumbStyle] = useState<{ y: number; h: number }>({ y: 0, h: 42 });
  const [ttPitchPct, setTtPitchPct] = useState(0);
  const [ttPowerOn, setTtPowerOn] = useState(true);

  const [mediaPicker, setMediaPicker] = useState<{
    open: boolean;
    accept: 'image' | 'audio';
    trackIdx: number;
  }>({ open: false, accept: 'image', trackIdx: 0 });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const plViewportRef = useRef<HTMLDivElement | null>(null);
  const railTrackRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLButtonElement | null>(null);
  const coverTileRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const swapTimerRef = useRef<number>(0);

  const tracks = cfg.tracks;
  const safeActiveIdx = Math.min(activeIdx, Math.max(0, tracks.length - 1));
  const activeTrack = tracks[safeActiveIdx] || tracks[0];
  const safeEditIdx = Math.min(editingTrackIdx, Math.max(0, tracks.length - 1));
  const editTrack = tracks[safeEditIdx] || tracks[0];

  const activeBars = useMemo(
    () => generateVinylWaveformBars(`${activeTrack.id}:${activeTrack.title}`, 110),
    [activeTrack.id, activeTrack.title]
  );

  const activeLabelSvg = useMemo(() => renderVinylCenterLabelSvg(activeTrack), [activeTrack]);
  const ghostLabelSvg = useMemo(
    () => (ghostTrack ? renderVinylCenterLabelSvg(ghostTrack) : ''),
    [ghostTrack]
  );
  const turntableSvgs = useMemo(
    () =>
      renderTurntableDeckSvg(
        cfg,
        `ed_${cfg.turntableFinish}_${cfg.turntableTonearmFinish}`.replace(/[^a-zA-Z0-9_]/g, '')
      ),
    [cfg]
  );

  useEffect(() => {
    setSideTab(cfg.defaultSideTab);
  }, [cfg.defaultSideTab]);

  // Simulated fallback clock if audio file cannot play or is empty
  useEffect(() => {
    if (!isPlaying || !useSimClock) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
      last = now;
      setCurrentTime((prev) => {
        const dur = activeTrack.durationSec || 60;
        const next = prev + dt;
        if (next >= dur) {
          handleSelectTrack((safeActiveIdx + 1) % tracks.length, 1, true);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, useSimClock, safeActiveIdx, tracks.length]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    };
  }, []);

  const syncRail = () => {
    const vp = plViewportRef.current;
    const rt = railTrackRef.current;
    if (!vp || !rt) return;
    const maxScroll = Math.max(0, vp.scrollHeight - vp.clientHeight);
    const trackH = rt.clientHeight || 260;
    const thumbH = Math.max(28, Math.min(68, trackH * (vp.clientHeight / Math.max(1, vp.scrollHeight))));
    const ratio = maxScroll > 0 ? vp.scrollTop / maxScroll : 0;
    setRailThumbStyle({ y: ratio * Math.max(0, trackH - thumbH), h: thumbH });
  };

  useEffect(() => {
    requestAnimationFrame(syncRail);
  }, [sideTab, cfg.sideMode, tracks.length]);

  const patch = (partial: Partial<VinylPlayerConfig>) => {
    onChange(normalizeVinylPlayerConfig({ ...cfg, ...partial }));
  };

  const applyThemePreset = (presetId: VinylThemePreset) => {
    const found = VINYL_THEME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    patch({
      themePreset: found.id,
      surfaceColor: found.surfaceColor,
      inkColor: found.inkColor,
      mutedColor: found.mutedColor,
      accentColor: found.accentColor,
      waveformPlayedColor: found.waveformPlayedColor,
      waveformIdleColor: found.waveformIdleColor,
      playButtonBg: found.playButtonBg,
      playButtonInk: found.playButtonInk,
    });
  };

  const playAudio = (track: VinylTrackItem) => {
    const el = audioRef.current;
    if (el && track.audioUrl) {
      setUseSimClock(false);
      if (el.getAttribute('src') !== track.audioUrl) {
        el.src = track.audioUrl;
        el.load();
      }
      el.play().then(
        () => setIsPlaying(true),
        () => {
          setUseSimClock(true);
          setIsPlaying(true);
        }
      );
    } else {
      setUseSimClock(true);
      setIsPlaying(true);
    }
  };

  const togglePlay = () => {
    if (!ttPowerOn && cfg.deckMode === 'turntable') {
      setTtPowerOn(true);
    }
    if (isPlaying) {
      try {
        audioRef.current?.pause();
      } catch {
        // ignore
      }
      setIsPlaying(false);
    } else {
      playAudio(activeTrack);
    }
  };

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const rate = Math.max(0.75, Math.min(1.35, 1 + ttPitchPct / 100));
    try {
      el.playbackRate = rate;
    } catch {
      // ignore
    }
  }, [ttPitchPct]);

  const handleSelectTrack = (nextIdx: number, direction: number, autoPlay = false) => {
    const wrapped = ((nextIdx % tracks.length) + tracks.length) % tracks.length;
    if (wrapped === safeActiveIdx && !autoPlay) return;
    if (wrapped !== safeActiveIdx) {
      setGhostTrack(activeTrack);
      setSwapDir(direction >= 0 ? 'next' : 'prev');
      setSwapTick((t) => t + 1);
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = window.setTimeout(() => {
        setSwapDir(null);
      }, cfg.transitionDurationMs + 80);
    }
    setActiveIdx(wrapped);
    setEditingTrackIdx(wrapped);
    setCurrentTime(0);
    setAudioDuration(0);
    const nextTrack = tracks[wrapped];
    if (expandedCoverIdx !== null) {
      setExpandedCoverIdx(wrapped);
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      if (nextTrack.audioUrl) {
        audioRef.current.src = nextTrack.audioUrl;
        audioRef.current.load();
      }
    }
    if (autoPlay || isPlaying) {
      playAudio(nextTrack);
    }
  };

  const handleOpenCoverShowcase = (idx: number) => {
    const dir = idx >= safeActiveIdx ? 1 : -1;
    handleSelectTrack(idx, dir, false);
    const tile = coverTileRefs.current[idx];
    const fromRect = tile ? tile.getBoundingClientRect() : null;
    setExpandedCoverIdx(idx);
    requestAnimationFrame(() => {
      const btn = showcaseRef.current;
      if (fromRect && btn && typeof btn.animate === 'function') {
        const toRect = btn.getBoundingClientRect();
        const dx = fromRect.left - toRect.left + (fromRect.width - toRect.width) / 2;
        const dy = fromRect.top - toRect.top + (fromRect.height - toRect.height) / 2;
        const sx = Math.max(0.22, fromRect.width / Math.max(1, toRect.width));
        btn.animate(
          [
            { transform: `translate3d(${dx}px,${dy + 26}px,0) scale(${sx})`, opacity: 0.45 },
            { transform: 'translate3d(0,-6px,0) scale(1.02)', opacity: 1, offset: 0.72 },
            { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 },
          ],
          { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    });
  };

  const handleCloseCoverShowcase = () => {
    if (expandedCoverIdx === null) return;
    const btn = showcaseRef.current;
    const tile = coverTileRefs.current[expandedCoverIdx];
    if (btn && tile && typeof btn.animate === 'function') {
      const fromRect = btn.getBoundingClientRect();
      const toRect = tile.getBoundingClientRect();
      const dx = toRect.left - fromRect.left + (toRect.width - fromRect.width) / 2;
      const dy = toRect.top - fromRect.top + (toRect.height - fromRect.height) / 2;
      const sx = Math.max(0.22, toRect.width / Math.max(1, fromRect.width));
      const anim = btn.animate(
        [
          { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 },
          { transform: `translate3d(${dx}px,${dy}px,0) scale(${sx})`, opacity: 0.15 },
        ],
        { duration: 360, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
      );
      anim.onfinish = () => setExpandedCoverIdx(null);
    } else {
      setExpandedCoverIdx(null);
    }
  };

  const updateTrack = (idx: number, partial: Partial<VinylTrackItem>) => {
    const next = tracks.map((t, i) => (i === idx ? { ...t, ...partial } : t));
    patch({ tracks: next });
  };

  const addTrack = () => {
    const labelCycle: VinylLabelStyle[] = [
      'wave-s',
      'sunburst',
      'concentric',
      'monogram',
      'diamond',
      'editorial-ring',
    ];
    const paletteCycle = [
      ['#133a6b', '#f4f0e4'],
      ['#8f1d1d', '#f7d694'],
      ['#3b2457', '#fb923c'],
      ['#0f4c5c', '#99e2b4'],
      ['#9a3412', '#fed7aa'],
    ];
    const pal = paletteCycle[tracks.length % paletteCycle.length];
    const num = tracks.length + 1;
    const fallbackImg = media.find((m) => m.kind === 'image')?.url || tracks[0].coverUrl;
    const fallbackAudio = media.find((m) => m.kind === 'audio')?.url || '/api/media/demo-audio';
    const nextTrack: VinylTrackItem = {
      id: `vp-t-${Date.now()}`,
      title: `Untitled Side ${num}`,
      subtitle: `Take ${String(num).padStart(2, '0')}`,
      artist: 'Studio Session',
      bpm: 100 + ((num * 4) % 24),
      durationSec: 60,
      durationLabel: '1:00',
      coverUrl: fallbackImg,
      audioUrl: fallbackAudio,
      labelStyle: labelCycle[tracks.length % labelCycle.length],
      labelBgColor: pal[0],
      labelAccentColor: pal[1],
      labelInkColor: '#ffffff',
      vinylColor: '#111111',
      monogram: `S${num}`,
      caption: `Pressing #${num}`,
    };
    patch({ tracks: [...tracks, nextTrack] });
    setEditingTrackIdx(tracks.length);
  };

  const removeTrack = (idx: number) => {
    if (tracks.length <= 1) return;
    const next = tracks.filter((_, i) => i !== idx);
    patch({ tracks: next });
    setActiveIdx((prev) => Math.min(prev, next.length - 1));
    setEditingTrackIdx((prev) => Math.min(prev, next.length - 1));
  };

  const moveTrack = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= tracks.length) return;
    const next = [...tracks];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    patch({ tracks: next });
    setEditingTrackIdx(target);
    if (safeActiveIdx === idx) setActiveIdx(target);
  };

  const duration = !useSimClock && audioDuration > 0.5 ? audioDuration : activeTrack.durationSec || 60;
  const progressRatio = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const effectiveRpm = Math.max(12, (cfg.vinylSpinRpm || 33.3) * (1 + ttPitchPct / 100));
  const spinSec = (60 / effectiveRpm).toFixed(3);
  const deckMode: VinylDeckMode = cfg.deckMode === 'turntable' ? 'turntable' : 'sleeve-vinyl';
  const is45Rpm = (cfg.vinylSpinRpm || 33.3) >= 40;
  const showSide = cfg.sideMode !== 'none';
  const showTabs = cfg.sideMode === 'switchable';
  const showCovers = cfg.sideMode === 'switchable' || cfg.sideMode === 'covers' || cfg.sideMode === 'split';
  const showPlaylist = cfg.sideMode === 'switchable' || cfg.sideMode === 'playlist' || cfg.sideMode === 'split';
  const effectiveSideTab =
    cfg.sideMode === 'playlist' ? 'playlist' : cfg.sideMode === 'covers' ? 'covers' : sideTab;

  return (
    <div
      data-testid="vinyl-player-editor"
      className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
    >
      <style>{staticCss}</style>

      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400">
            <Disc3 className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Vinyl Atelier Music Player
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {deckMode === 'turntable'
                ? 'Direct-drive turntable deck · animated S-curved tonearm & spinning strobe platter'
                : 'Animated vinyl slide-out & specular light spin · 3-per-row rise-up covers · magnetic rail playlist'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5"
            role="group"
            aria-label="Player deck animation mode"
          >
            {VINYL_DECK_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                data-testid={`vinyl-deckmode-${m.id}`}
                aria-pressed={deckMode === m.id}
                onClick={() => patch({ deckMode: m.id })}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  deckMode === m.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              data-testid="vinyl-header-fullwidth-toggle"
              checked={cfg.fullWidth}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
            />
            <span>Full Width</span>
          </label>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {tracks.length} tracks
          </span>
        </div>
      </div>

      {/* LIVE INTERACTIVE VINYL MUSIC PLAYER STAGE */}
      <div
        ref={rootRef}
        data-testid="vinyl-player-live-preview"
        data-deck-mode={deckMode}
        className={`vsl-vp-root${cfg.fullWidth ? ' is-full-width' : ''}${cfg.transparentBackground ? ' is-transparent' : ''} vsl-vp-deckmode-${deckMode} vsl-vp-side-${cfg.sidePosition} vsl-vp-mode-${cfg.sideMode} vsl-vp-hl-${cfg.activeTrackHighlight} vsl-vp-tr-${cfg.transitionStyle}`}
        data-state={isPlaying && ttPowerOn ? 'playing' : 'paused'}
        data-active-idx={safeActiveIdx}
        style={
          {
            margin: 0,
            width: '100%',
            maxWidth: '100%',
            left: 'auto',
            right: 'auto',
            '--vsl-vp-bg': cfg.transparentBackground ? 'transparent' : cfg.surfaceColor,
            '--vsl-vp-ink': cfg.inkColor,
            '--vsl-vp-muted': cfg.mutedColor,
            '--vsl-vp-accent': cfg.accentColor,
            '--vsl-vp-wave-played': cfg.waveformPlayedColor,
            '--vsl-vp-wave-idle': cfg.waveformIdleColor,
            '--vsl-vp-play-bg': cfg.playButtonBg,
            '--vsl-vp-play-ink': cfg.playButtonInk,
            '--vsl-vp-serif': cfg.serifFont,
            '--vsl-vp-radius': `${cfg.fullWidth ? 0 : cfg.borderRadiusPx}px`,
            '--vsl-vp-trans-ms': `${cfg.transitionDurationMs}ms`,
            '--vsl-vp-spin-s': `${spinSec}s`,
            '--vsl-vp-sheen': cfg.vinylReflectionIntensity.toFixed(2),
            '--vsl-vp-vinyl-color': activeTrack.vinylColor || '#111111',
            '--vsl-vp-tt-strobe': cfg.turntableStrobeColor || '#ef4444',
            '--vsl-vp-tt-power': cfg.turntablePowerLedColor || '#22c55e',
            '--vsl-vp-arm-track': `${(progressRatio * 15).toFixed(2)}deg`,
            backgroundImage: cfg.transparentBackground
              ? 'linear-gradient(45deg, rgba(148,163,184,0.14) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.14) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.14) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.14) 75%)'
              : undefined,
            backgroundSize: cfg.transparentBackground ? '16px 16px' : undefined,
          } as React.CSSProperties
        }
      >
        <audio
          ref={audioRef}
          className="hidden"
          preload="metadata"
          src={activeTrack.audioUrl || undefined}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
              setAudioDuration(e.currentTarget.duration);
            }
          }}
          onEnded={() => handleSelectTrack((safeActiveIdx + 1) % tracks.length, 1, true)}
          onError={() => setUseSimClock(true)}
        />

        <div className="vsl-vp-layout">
          {/* Main Vinyl Deck + Waveform + Transport */}
          <div className="vsl-vp-main">
            {deckMode === 'turntable' ? (
              <div className="vsl-vp-stage vsl-vp-stage-turntable">
                <div
                  className={`vsl-vp-tt-unit vsl-vp-tt-finish-${cfg.turntableFinish || 'brushed-silver'}${!ttPowerOn ? ' is-power-off' : ''}`}
                  data-testid="vinyl-preview-turntable"
                  data-rpm={is45Rpm ? '45' : '33'}
                >
                  <div
                    className="contents"
                    dangerouslySetInnerHTML={{ __html: turntableSvgs.chassisSvg }}
                  />
                  <div className="vsl-vp-tt-platter-slot">
                    {ghostTrack && swapDir && (
                      <div
                        key={`tt-ghost-${swapTick}`}
                        className={`vsl-vp-tt-disc vsl-vp-deck-ghost is-exiting-${swapDir}`}
                        aria-hidden="true"
                      >
                        <div className="vsl-vp-vinyl">
                          <div className="vsl-vp-vinyl-grooves" />
                          <div className="vsl-vp-vinyl-sheen" />
                          <div
                            className="vsl-vp-label"
                            dangerouslySetInnerHTML={{ __html: ghostLabelSvg }}
                          />
                        </div>
                      </div>
                    )}
                    <div
                      key={`tt-live-${swapTick}`}
                      className={`vsl-vp-tt-disc vsl-vp-deck-live${swapDir ? ` is-entering-${swapDir}` : ''}`}
                    >
                      <div className="vsl-vp-vinyl">
                        <div className="vsl-vp-vinyl-grooves" />
                        <div className="vsl-vp-vinyl-sheen" />
                        <div
                          className="vsl-vp-label"
                          dangerouslySetInnerHTML={{ __html: activeLabelSvg }}
                        />
                      </div>
                    </div>
                  </div>
                  <div
                    className="contents"
                    dangerouslySetInnerHTML={{ __html: turntableSvgs.tonearmSvg }}
                  />
                  {cfg.turntableShowControls !== false && (
                    <>
                      <button
                        type="button"
                        className="vsl-vp-tt-startstop"
                        data-testid="vinyl-tt-startstop"
                        aria-label="Start or stop turntable platter"
                        title="Start / Stop"
                        onClick={togglePlay}
                      />
                      <div className="vsl-vp-tt-pitch-wrap" title={`Pitch: ${ttPitchPct > 0 ? '+' : ''}${ttPitchPct}%`}>
                        <input
                          type="range"
                          className="vsl-vp-tt-pitch"
                          min={-8}
                          max={8}
                          step={0.5}
                          value={ttPitchPct}
                          aria-label="Turntable pitch speed"
                          onChange={(e) => setTtPitchPct(Number(e.target.value))}
                        />
                      </div>
                      <button
                        type="button"
                        className={`vsl-vp-tt-rpm-knob${is45Rpm ? ' is-45' : ''}`}
                        aria-label="Toggle 33 or 45 RPM speed"
                        title="Toggle 33⅓ / 45 RPM"
                        onClick={() => patch({ vinylSpinRpm: is45Rpm ? 33.3 : 45 })}
                      >
                        <span className="vsl-vp-tt-rpm-labels">
                          <i>33</i>
                          <i>45</i>
                        </span>
                        <span className="vsl-vp-tt-rpm-dial" />
                      </button>
                      <button
                        type="button"
                        className={`vsl-vp-tt-power${!ttPowerOn ? ' is-off' : ''}`}
                        aria-label="Turntable power switch"
                        title="Power"
                        onClick={() => {
                          const next = !ttPowerOn;
                          setTtPowerOn(next);
                          if (!next && isPlaying) {
                            try {
                              audioRef.current?.pause();
                            } catch {
                              // ignore
                            }
                            setIsPlaying(false);
                          }
                        }}
                      >
                        <span className="vsl-vp-tt-power-led" />
                        <span className="vsl-vp-tt-power-lbl">POWER</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="vsl-vp-stage">
                <div className="vsl-vp-deck-host">
                  {ghostTrack && swapDir && (
                    <div
                      key={`ghost-${swapTick}`}
                      className={`vsl-vp-deck vsl-vp-deck-ghost is-exiting-${swapDir}`}
                      aria-hidden="true"
                    >
                      <div className="vsl-vp-vinyl-wrap">
                        <div className="vsl-vp-vinyl">
                          <div className="vsl-vp-vinyl-grooves" />
                          <div className="vsl-vp-vinyl-sheen" />
                          <div
                            className="vsl-vp-label"
                            dangerouslySetInnerHTML={{ __html: ghostLabelSvg }}
                          />
                        </div>
                      </div>
                      <div className="vsl-vp-sleeve">
                        <img src={ghostTrack.coverUrl} alt="" />
                      </div>
                    </div>
                  )}

                  <div
                    key={`live-${swapTick}`}
                    className={`vsl-vp-deck vsl-vp-deck-live${swapDir ? ` is-entering-${swapDir}` : ''}`}
                  >
                    <div className="vsl-vp-vinyl-wrap">
                      <div className="vsl-vp-vinyl">
                        <div className="vsl-vp-vinyl-grooves" />
                        <div className="vsl-vp-vinyl-sheen" />
                        <div
                          className="vsl-vp-label"
                          dangerouslySetInnerHTML={{ __html: activeLabelSvg }}
                        />
                      </div>
                    </div>
                    <div className="vsl-vp-sleeve">
                      <img src={activeTrack.coverUrl} alt={activeTrack.title} />
                      {cfg.showCoverExpandBadge && (
                        <button
                          type="button"
                          onClick={() => {
                            if (expandedCoverIdx !== null) handleCloseCoverShowcase();
                            else {
                              setSideTab('covers');
                              handleOpenCoverShowcase(safeActiveIdx);
                            }
                          }}
                          aria-label="Inspect full album cover"
                          className="vsl-vp-sleeve-badge"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Title + Fullscreen Only (NO Download Icon) */}
            <div className="vsl-vp-header-row">
              <div className="vsl-vp-titles">
                <h3 className="vsl-vp-title">{activeTrack.title}</h3>
                {activeTrack.subtitle && (
                  <span className="vsl-vp-subtitle">{activeTrack.subtitle}</span>
                )}
              </div>
              {cfg.showFullscreenButton && (
                <div className="vsl-vp-actions">
                  <button
                    type="button"
                    aria-label="Toggle fullscreen preview"
                    onClick={() => {
                      const el = rootRef.current;
                      if (!el) return;
                      if (document.fullscreenElement === el) void document.exitFullscreen?.();
                      else void el.requestFullscreen?.();
                    }}
                    className="vsl-vp-icon-btn"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Vertical-Bar Waveform Scrubber */}
            <div className="vsl-vp-wave-wrap">
              <div
                className="vsl-vp-waveform"
                role="slider"
                tabIndex={0}
                aria-label="Audio playback position"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progressRatio * 100)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const target = ratio * duration;
                  setCurrentTime(target);
                  if (audioRef.current && !useSimClock && Number.isFinite(audioRef.current.duration)) {
                    audioRef.current.currentTime = target;
                  }
                }}
              >
                {activeBars.map((h, i) => {
                  const played = currentTime > 0.02 && i / activeBars.length <= progressRatio;
                  return (
                    <span
                      key={i}
                      className={`vsl-vp-bar${played ? ' is-played' : ''}`}
                      style={{ height: `${Math.round(h * 100)}%` }}
                    />
                  );
                })}
              </div>
              <div className="vsl-vp-times">
                <span>
                  {formatVinylTime(currentTime)} / {formatVinylTime(duration)}
                </span>
                <span>-{formatVinylTime(Math.max(0, duration - currentTime))}</span>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="vsl-vp-controls">
              <button
                type="button"
                data-testid="vinyl-preview-prev"
                aria-label="Previous track"
                onClick={() => handleSelectTrack(safeActiveIdx - 1, -1, isPlaying)}
                className="vsl-vp-ctrl-btn"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                data-testid="vinyl-preview-play"
                aria-label={isPlaying ? 'Pause track' : 'Play track'}
                aria-pressed={isPlaying}
                onClick={togglePlay}
                className="vsl-vp-play-btn"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current translate-x-[1px]" />
                )}
              </button>
              <button
                type="button"
                data-testid="vinyl-preview-next"
                aria-label="Next track"
                onClick={() => handleSelectTrack(safeActiveIdx + 1, 1, isPlaying)}
                className="vsl-vp-ctrl-btn"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>

          {/* Side Collection: 3-per-Row Cover Group + Rise-Up Full Cover + Playlist with Magnetic Rail */}
          {showSide && (
            <aside className="vsl-vp-side">
              {showTabs && (
                <div className="vsl-vp-side-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveSideTab === 'covers'}
                    onClick={() => setSideTab('covers')}
                    className={`vsl-vp-side-tab${effectiveSideTab === 'covers' ? ' is-active' : ''}`}
                  >
                    {cfg.coverGridTitle || 'Covers'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveSideTab === 'playlist'}
                    onClick={() => setSideTab('playlist')}
                    className={`vsl-vp-side-tab${effectiveSideTab === 'playlist' ? ' is-active' : ''}`}
                  >
                    {cfg.playlistTitle || 'Playlist'}{' '}
                    <span className="vsl-vp-tab-count">{tracks.length}</span>
                  </button>
                </div>
              )}

              {showCovers && (
                <div
                  className={`vsl-vp-covers-pane${
                    cfg.sideMode === 'switchable' && effectiveSideTab !== 'covers' ? ' is-hidden' : ''
                  }`}
                >
                  <div
                    className={`vsl-vp-covers-stage${expandedCoverIdx !== null ? ' is-expanded' : ''}`}
                  >
                    <div className="vsl-vp-cover-grid">
                      {tracks.map((tr, idx) => (
                        <button
                          key={tr.id}
                          ref={(el) => {
                            coverTileRefs.current[idx] = el;
                          }}
                          type="button"
                          onClick={() => handleOpenCoverShowcase(idx)}
                          aria-label={`Inspect cover and play ${tr.title}`}
                          aria-pressed={idx === safeActiveIdx}
                          className={`vsl-vp-cover-tile${idx === safeActiveIdx ? ' is-active' : ''}`}
                        >
                          <span className="vsl-vp-cover-frame">
                            <img src={tr.coverUrl} alt={tr.title} />
                            <span className="vsl-vp-cover-tint" aria-hidden="true" />
                          </span>
                        </button>
                      ))}
                    </div>

                    {expandedCoverIdx !== null && tracks[expandedCoverIdx] && (
                      <button
                        ref={showcaseRef}
                        type="button"
                        data-testid="vinyl-preview-cover-showcase"
                        onClick={handleCloseCoverShowcase}
                        aria-label="Return cover to grid"
                        className="vsl-vp-cover-showcase"
                      >
                        <span className="vsl-vp-showcase-art">
                          <img
                            src={tracks[expandedCoverIdx].coverUrl}
                            alt={tracks[expandedCoverIdx].title}
                          />
                        </span>
                        <span className="vsl-vp-showcase-meta">
                          <strong className="vsl-vp-showcase-title">
                            {tracks[expandedCoverIdx].title}
                          </strong>
                          <small className="vsl-vp-showcase-cap">
                            {tracks[expandedCoverIdx].caption || 'Current cover'}
                          </small>
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showPlaylist && (
                <div
                  className={`vsl-vp-playlist-pane${
                    cfg.sideMode === 'switchable' && effectiveSideTab !== 'playlist' ? ' is-hidden' : ''
                  }`}
                >
                  <div className="vsl-vp-pl-shell">
                    <div
                      ref={plViewportRef}
                      onScroll={syncRail}
                      onWheel={(e) => {
                        const vp = plViewportRef.current;
                        if (!vp) return;
                        if (vp.scrollHeight - vp.clientHeight > 2) {
                          e.preventDefault();
                          vp.scrollTop += e.deltaY * 0.85;
                          syncRail();
                        }
                      }}
                      className="vsl-vp-pl-viewport"
                    >
                      {tracks.map((tr, idx) => {
                        const meta: string[] = [];
                        if (cfg.showBpm && tr.bpm) meta.push(`${tr.bpm} BPM`);
                        if (cfg.showDuration) meta.push(tr.durationLabel || formatVinylTime(tr.durationSec || 60));
                        return (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => handleSelectTrack(idx, idx >= safeActiveIdx ? 1 : -1, true)}
                            aria-pressed={idx === safeActiveIdx}
                            className={`vsl-vp-pl-item${idx === safeActiveIdx ? ' is-active' : ''}`}
                          >
                            <span className="vsl-vp-pl-thumb">
                              <img src={tr.coverUrl} alt={tr.title} />
                            </span>
                            <span className="vsl-vp-pl-meta">
                              <span className="vsl-vp-pl-title">{tr.title}</span>
                              {meta.length > 0 && (
                                <span className="vsl-vp-pl-sub">{meta.join(' · ')}</span>
                              )}
                            </span>
                            <span className="vsl-vp-pl-eq" aria-hidden="true">
                              <i />
                              <i />
                              <i />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="vsl-vp-rail" aria-label="Playlist magnetic scroll rail">
                      <div className="vsl-vp-rail-count">
                        {String(safeActiveIdx + 1).padStart(2, '0')}/
                        {String(tracks.length).padStart(2, '0')}
                      </div>
                      <div
                        ref={railTrackRef}
                        className="vsl-vp-rail-track"
                        onPointerDown={(e) => {
                          const target = e.target as HTMLElement;
                          if (target.closest('button')) return;
                          const rt = railTrackRef.current;
                          const vp = plViewportRef.current;
                          if (!rt || !vp) return;
                          const scrollFromY = (clientY: number) => {
                            const rect = rt.getBoundingClientRect();
                            const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
                            vp.scrollTop = ratio * Math.max(0, vp.scrollHeight - vp.clientHeight);
                            syncRail();
                          };
                          scrollFromY(e.clientY);
                          const onMove = (mv: PointerEvent) => scrollFromY(mv.clientY);
                          const onUp = () => {
                            window.removeEventListener('pointermove', onMove);
                            window.removeEventListener('pointerup', onUp);
                          };
                          window.addEventListener('pointermove', onMove);
                          window.addEventListener('pointerup', onUp);
                        }}
                      >
                        <div className="vsl-vp-rail-dots">
                          {tracks.map((tr, idx) => (
                            <button
                              key={tr.id}
                              type="button"
                              title={tr.title}
                              aria-label={`Jump to ${tr.title}`}
                              onClick={() => handleSelectTrack(idx, idx >= safeActiveIdx ? 1 : -1, false)}
                              className={`vsl-vp-rail-dot${idx === safeActiveIdx ? ' is-active' : ''}`}
                            />
                          ))}
                        </div>
                        <div
                          className="vsl-vp-rail-thumb"
                          style={{
                            height: `${railThumbStyle.h}px`,
                            transform: `translate3d(-50%, ${railThumbStyle.y.toFixed(1)}px, 0)`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* CUSTOMIZATION TABS */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-3">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setSettingsTab('appearance')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              settingsTab === 'appearance'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Palette className="w-3.5 h-3.5" /> Appearance &amp; Theme
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab('motion')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              settingsTab === 'motion'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" /> Animations &amp; Side Panel
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab('tracks')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              settingsTab === 'tracks'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" /> Tracks &amp; Vinyl Labels ({tracks.length})
          </button>
        </div>

        {/* TAB 1: APPEARANCE */}
        {settingsTab === 'appearance' && (
          <div className="space-y-3">
            {/* Deck Animation Style Picker: Record & Cover vs Turntable Deck */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {VINYL_DECK_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => patch({ deckMode: m.id })}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    deckMode === m.id
                      ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ${
                      deckMode === m.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <Disc3 className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">{m.label}</span>
                    <span className="block text-[10px] opacity-80 leading-snug">{m.description}</span>
                  </span>
                </button>
              ))}
            </div>

            {/* Turntable Deck Hardware Customization */}
            {deckMode === 'turntable' && (
              <div
                data-testid="vinyl-turntable-options"
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Turntable Hardware &amp; Finish
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.turntableShowControls !== false}
                      onChange={(e) => patch({ turntableShowControls: e.target.checked })}
                    />
                    <span>Show On-Deck Start/Stop, Pitch, RPM &amp; Power</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {VINYL_TURNTABLE_FINISHES.map((fin) => (
                    <button
                      key={fin.id}
                      type="button"
                      data-testid={`vinyl-tt-finish-${fin.id}`}
                      onClick={() => patch({ turntableFinish: fin.id as VinylTurntableFinish })}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                        cfg.turntableFinish === fin.id
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-400/50"
                        style={{
                          background: `linear-gradient(135deg, ${fin.deckLight}, ${fin.deckBg}, ${fin.deckDark})`,
                        }}
                      />
                      <span>{fin.label}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className={labelCls}>
                    Tonearm &amp; Headshell Finish
                    <select
                      value={cfg.turntableTonearmFinish}
                      onChange={(e) =>
                        patch({ turntableTonearmFinish: e.target.value as VinylTonearmFinish })
                      }
                      className={`${inputCls} mt-1`}
                    >
                      {VINYL_TONEARM_FINISHES.map((arm) => (
                        <option key={arm.id} value={arm.id}>
                          {arm.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelCls}>
                    Strobe Lamp Color
                    <input
                      type="color"
                      value={cfg.turntableStrobeColor || '#ef4444'}
                      onChange={(e) => patch({ turntableStrobeColor: e.target.value })}
                      className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                  </label>

                  <label className={labelCls}>
                    Power LED Color
                    <input
                      type="color"
                      value={cfg.turntablePowerLedColor || '#22c55e'}
                      onChange={(e) => patch({ turntablePowerLedColor: e.target.value })}
                      className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                  </label>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {VINYL_THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyThemePreset(preset.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                    cfg.themePreset === preset.id
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-slate-400/40"
                    style={{ backgroundColor: preset.surfaceColor }}
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className={labelCls}>
                Editorial Serif Font
                <select
                  value={cfg.serifFont}
                  onChange={(e) => patch({ serifFont: e.target.value })}
                  className={`${inputCls} mt-1`}
                >
                  {VINYL_SERIF_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                Corner Radius ({cfg.borderRadiusPx}px)
                <input
                  type="range"
                  min={0}
                  max={36}
                  disabled={cfg.fullWidth}
                  value={cfg.borderRadiusPx}
                  onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
                  className="w-full mt-2 accent-blue-600 disabled:opacity-40"
                />
              </label>

              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="vinyl-fullwidth-toggle"
                    checked={cfg.fullWidth}
                    onChange={(e) => patch({ fullWidth: e.target.checked })}
                  />
                  <span>Full Width (100vw)</span>
                </label>
              </div>

              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="vinyl-transparent-toggle"
                    checked={cfg.transparentBackground}
                    onChange={(e) => patch({ transparentBackground: e.target.checked })}
                  />
                  <span>Transparent Background</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {(
                [
                  ['surfaceColor', 'Surface'],
                  ['inkColor', 'Text Ink'],
                  ['accentColor', 'Active Accent'],
                  ['waveformPlayedColor', 'Wave Played'],
                  ['waveformIdleColor', 'Wave Idle'],
                  ['playButtonBg', 'Play Button'],
                ] as Array<[keyof VinylPlayerConfig, string]>
              ).map(([key, label]) => (
                <label key={key} className={labelCls}>
                  {label}
                  <input
                    type="color"
                    value={String(cfg[key])}
                    onChange={(e) => patch({ [key]: e.target.value } as Partial<VinylPlayerConfig>)}
                    className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: MOTION & SIDE PANEL */}
        {settingsTab === 'motion' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className={labelCls}>
                Track Switch Animation
                <select
                  data-testid="vinyl-transition-select"
                  value={cfg.transitionStyle}
                  onChange={(e) => patch({ transitionStyle: e.target.value as VinylTransitionStyle })}
                  className={`${inputCls} mt-1`}
                >
                  {VINYL_TRANSITION_STYLES.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                Selected Track Highlight
                <select
                  data-testid="vinyl-highlight-select"
                  value={cfg.activeTrackHighlight}
                  onChange={(e) =>
                    patch({ activeTrackHighlight: e.target.value as VinylHighlightStyle })
                  }
                  className={`${inputCls} mt-1`}
                >
                  {VINYL_HIGHLIGHT_STYLES.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                Side Collection Mode
                <select
                  data-testid="vinyl-sidemode-select"
                  value={cfg.sideMode}
                  onChange={(e) => patch({ sideMode: e.target.value as VinylSideMode })}
                  className={`${inputCls} mt-1`}
                >
                  {VINYL_SIDE_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                Side Panel Position
                <select
                  value={cfg.sidePosition}
                  onChange={(e) => patch({ sidePosition: e.target.value as 'right' | 'left' })}
                  className={`${inputCls} mt-1`}
                >
                  <option value="right">Right of Player</option>
                  <option value="left">Left of Player</option>
                </select>
              </label>

              <label className={labelCls}>
                Transition Speed ({cfg.transitionDurationMs}ms)
                <input
                  type="range"
                  min={280}
                  max={1150}
                  step={20}
                  value={cfg.transitionDurationMs}
                  onChange={(e) => patch({ transitionDurationMs: Number(e.target.value) })}
                  className="w-full mt-2 accent-blue-600"
                />
              </label>

              <label className={labelCls}>
                Vinyl Light Reflection ({Math.round(cfg.vinylReflectionIntensity * 100)}%)
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={cfg.vinylReflectionIntensity}
                  onChange={(e) => patch({ vinylReflectionIntensity: Number(e.target.value) })}
                  className="w-full mt-2 accent-blue-600"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.showFullscreenButton}
                  onChange={(e) => patch({ showFullscreenButton: e.target.checked })}
                />
                <span>Show Fullscreen Button</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.showCoverExpandBadge}
                  onChange={(e) => patch({ showCoverExpandBadge: e.target.checked })}
                />
                <span>Show Cover Inspect Badge</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.showBpm}
                  onChange={(e) => patch({ showBpm: e.target.checked })}
                />
                <span>Show Track BPM</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.showDuration}
                  onChange={(e) => patch({ showDuration: e.target.checked })}
                />
                <span>Show Track Duration</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Spin RPM:</span>
                <select
                  value={cfg.vinylSpinRpm}
                  onChange={(e) => patch({ vinylSpinRpm: Number(e.target.value) })}
                  className="px-2 py-0.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value={24}>24 RPM (Slow)</option>
                  <option value={33.3}>33⅓ RPM (LP)</option>
                  <option value={45}>45 RPM (Single)</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* TAB 3: TRACKS & DISTINCT VINYL CENTER LABELS */}
        {settingsTab === 'tracks' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Vinyl Pressings
                </span>
                <button
                  type="button"
                  onClick={addTrack}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Track
                </button>
              </div>
              {tracks.map((tr, idx) => (
                <div
                  key={tr.id}
                  onClick={() => {
                    setEditingTrackIdx(idx);
                    handleSelectTrack(idx, idx >= safeActiveIdx ? 1 : -1, false);
                  }}
                  className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                    idx === safeEditIdx
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400'
                  }`}
                >
                  <img
                    src={tr.coverUrl}
                    alt={tr.title}
                    className="w-9 h-9 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {idx + 1}. {tr.title}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {tr.subtitle} · {tr.labelStyle} · {tr.bpm || 100} BPM
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Move ${tr.title} up`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveTrack(idx, -1);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${tr.title} down`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveTrack(idx, 1);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${tr.title}`}
                      disabled={tracks.length <= 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeTrack(idx);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Selected Track Inspector */}
            {editTrack && (
              <div className="lg:col-span-7 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Track #{safeEditIdx + 1} Details &amp; Center Vinyl Label
                  </div>
                  <div
                    className="w-9 h-9 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0"
                    dangerouslySetInnerHTML={{ __html: renderVinylCenterLabelSvg(editTrack) }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className={labelCls}>
                    Track Title
                    <input
                      type="text"
                      value={editTrack.title}
                      onChange={(e) => updateTrack(safeEditIdx, { title: e.target.value })}
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                  <label className={labelCls}>
                    Subtitle / Take
                    <input
                      type="text"
                      value={editTrack.subtitle}
                      onChange={(e) => updateTrack(safeEditIdx, { subtitle: e.target.value })}
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                  <label className={labelCls}>
                    BPM
                    <input
                      type="number"
                      min={40}
                      max={220}
                      value={editTrack.bpm || 100}
                      onChange={(e) =>
                        updateTrack(safeEditIdx, { bpm: Number(e.target.value) || 100 })
                      }
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                  <label className={labelCls}>
                    Duration (seconds)
                    <input
                      type="number"
                      min={5}
                      max={3600}
                      value={editTrack.durationSec || 60}
                      onChange={(e) => {
                        const sec = Math.max(5, Number(e.target.value) || 60);
                        updateTrack(safeEditIdx, {
                          durationSec: sec,
                          durationLabel: formatVinylTime(sec),
                        });
                      }}
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className={labelCls}>Cover Artwork</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <input
                        type="text"
                        value={editTrack.coverUrl}
                        onChange={(e) => updateTrack(safeEditIdx, { coverUrl: e.target.value })}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPicker({ open: true, accept: 'image', trackIdx: safeEditIdx })
                        }
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <span className={labelCls}>Audio Source</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <input
                        type="text"
                        value={editTrack.audioUrl}
                        onChange={(e) => updateTrack(safeEditIdx, { audioUrl: e.target.value })}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPicker({ open: true, accept: 'audio', trackIdx: safeEditIdx })
                        }
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                      >
                        <Music className="w-3.5 h-3.5 text-blue-600" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Per-Track Center Vinyl Label Customization */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                  <label className={`${labelCls} col-span-2`}>
                    Center Label Design
                    <select
                      value={editTrack.labelStyle}
                      onChange={(e) =>
                        updateTrack(safeEditIdx, { labelStyle: e.target.value as VinylLabelStyle })
                      }
                      className={`${inputCls} mt-1`}
                    >
                      {VINYL_LABEL_STYLES.map((ls) => (
                        <option key={ls.id} value={ls.id}>
                          {ls.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={labelCls}>
                    Label BG
                    <input
                      type="color"
                      value={editTrack.labelBgColor}
                      onChange={(e) => updateTrack(safeEditIdx, { labelBgColor: e.target.value })}
                      className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                  </label>
                  <label className={labelCls}>
                    Emblem
                    <input
                      type="color"
                      value={editTrack.labelAccentColor}
                      onChange={(e) =>
                        updateTrack(safeEditIdx, { labelAccentColor: e.target.value })
                      }
                      className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                  </label>
                  <label className={labelCls}>
                    Monogram
                    <input
                      type="text"
                      maxLength={3}
                      value={editTrack.monogram || ''}
                      onChange={(e) => updateTrack(safeEditIdx, { monogram: e.target.value })}
                      className={`${inputCls} mt-1 uppercase`}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <MediaLibraryPickerModal
        open={mediaPicker.open}
        media={media}
        accept={mediaPicker.accept}
        title={
          mediaPicker.accept === 'image'
            ? 'Select Album Cover Artwork'
            : 'Select Audio Track'
        }
        subtitle="Pick an asset from your Verselio Media Library."
        selectedUrls={[]}
        onClose={() => setMediaPicker((prev) => ({ ...prev, open: false }))}
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            if (mediaPicker.accept === 'image') {
              updateTrack(mediaPicker.trackIdx, { coverUrl: picked.url });
            } else {
              updateTrack(mediaPicker.trackIdx, { audioUrl: picked.url });
            }
          }
          setMediaPicker((prev) => ({ ...prev, open: false }));
        }}
      />
    </div>
  );
};
