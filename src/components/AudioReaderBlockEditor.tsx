import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  Music,
  Palette,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import type {
  AudioReaderAvatarGender,
  AudioReaderButtonShape,
  AudioReaderButtonSize,
  AudioReaderButtonStyle,
  AudioReaderConfig,
  AudioReaderShadowPreset,
  AudioReaderSpectrumStyle,
  AudioReaderWidthPreset,
  MediaItem,
} from '../types/cms';
import {
  AUDIO_READER_BUTTON_SHAPES,
  AUDIO_READER_BUTTON_SIZES,
  AUDIO_READER_BUTTON_STYLES,
  AUDIO_READER_SHADOW_PRESETS,
  AUDIO_READER_SPECTRUM_PRESETS,
  AUDIO_READER_SPECTRUM_STYLES,
  AUDIO_READER_TALKING_AVATARS,
  AUDIO_READER_WIDTH_PRESETS,
  drawAudioReaderMatrixSpectrum,
  formatAudioReaderTime,
  normalizeAudioReaderConfig,
  resolveAudioReaderShadowCss,
  resolveAudioReaderTalkingVideoUrl,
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
    id: 'signal-paper',
    label: 'Signal Paper',
    patch: {
      backgroundColor: '#f8fafc',
      borderColor: '#e2e8f0',
      showBorder: true,
      textColor: '#0f172a',
      buttonBgColor: '#15803d',
      buttonIconColor: '#ffffff',
      spectrumBaseColor: '#14532d',
      spectrumMidColor: '#2ea86f',
      spectrumPeakColor: '#6ee7b7',
      spectrumGridColor: '#cbd5e1',
      cursorColor: '#14532d',
      shadowPreset: 'subtle',
      shadowColor: '#0f172a',
    },
  },
  {
    id: 'midnight',
    label: 'Midnight Emerald',
    patch: {
      backgroundColor: '#0f172a',
      borderColor: '#334155',
      showBorder: true,
      textColor: '#f8fafc',
      buttonBgColor: '#2ea86f',
      buttonIconColor: '#ffffff',
      spectrumBaseColor: '#14532d',
      spectrumMidColor: '#2ea86f',
      spectrumPeakColor: '#6ee7b7',
      spectrumGridColor: '#64748b',
      cursorColor: '#6ee7b7',
      shadowPreset: 'medium',
      shadowColor: '#0f172a',
    },
  },
  {
    id: 'ocean',
    label: 'Ocean Studio',
    patch: {
      backgroundColor: '#082f49',
      borderColor: '#0c4a6e',
      showBorder: true,
      textColor: '#f0f9ff',
      buttonBgColor: '#0ea5e9',
      buttonIconColor: '#082f49',
      spectrumBaseColor: '#1e3a8a',
      spectrumMidColor: '#0284c7',
      spectrumPeakColor: '#7dd3fc',
      spectrumGridColor: '#38bdf8',
      cursorColor: '#bae6fd',
      shadowPreset: 'colored-glow',
      shadowColor: '#0ea5e9',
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
      buttonBgColor: '#ea580c',
      buttonIconColor: '#ffffff',
      spectrumBaseColor: '#78350f',
      spectrumMidColor: '#f59e0b',
      spectrumPeakColor: '#fde68a',
      spectrumGridColor: '#d6d3d1',
      cursorColor: '#18181b',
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

function isVideoMediaItem(item: MediaItem): boolean {
  return (
    item.kind === 'video' ||
    /\.(mp4|webm|ogv|mov|m4v)(\?|$)/i.test(item.url) ||
    /talking-avatar-(woman|man)\.mp4/i.test(item.url)
  );
}

function hexAlpha(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace(/^#/, '');
  let r = 46;
  let g = 168;
  let b = 111;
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

function buildSeededMatrixLevels(seedText: string, cols: number): number[] {
  let h = 2166136261;
  const str = String(seedText || 'verselio-signal');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const out: number[] = [];
  for (let k = 0; k < cols; k++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const rnd = ((h >>> 0) % 1000) / 1000;
    const burst = k % 5 === 1 || k % 7 === 2 ? 0.42 : 0.14;
    out.push(Math.max(0.18, Math.min(0.98, 0.24 + burst + 0.34 * rnd)));
  }
  return out;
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
  const [videoPickerOpen, setVideoPickerOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBtnHovered, setIsBtnHovered] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const freqBinsRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const levelsRef = useRef<number[]>([]);
  const capsRef = useRef<number[]>([]);
  const draggingRef = useRef(false);

  const audioItems = useMemo(() => media.filter(isAudioMediaItem), [media]);
  const videoItems = useMemo(() => media.filter(isVideoMediaItem), [media]);
  const selectedMedia = useMemo(
    () => audioItems.find((m) => m.url === cfg.audioUrl) || null,
    [audioItems, cfg.audioUrl]
  );

  const cols = cfg.spectrumColumns || 28;
  const baseLevels = useMemo(
    () => buildSeededMatrixLevels(`${cfg.audioUrl}|${cfg.title}`, cols),
    [cfg.audioUrl, cfg.title, cols]
  );

  const talkingAvatarActive = cfg.talkingAvatarEnabled !== false;
  const talkingVideoUrl = useMemo(() => resolveAudioReaderTalkingVideoUrl(cfg), [cfg]);
  const selectedVideoMedia = useMemo(
    () => videoItems.find((m) => m.url === talkingVideoUrl) || null,
    [videoItems, talkingVideoUrl]
  );

  const patch = (partial: Partial<AudioReaderConfig>) => {
    onChange(normalizeAudioReaderConfig({ ...cfg, ...partial }));
  };

  // Reset audio state when source URL changes
  useEffect(() => {
    const audioEl = audioElRef.current;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
        if (cfg.audioUrl && audioEl.getAttribute('src') !== cfg.audioUrl) {
          audioEl.src = cfg.audioUrl;
          audioEl.load();
        }
      } catch {
        // Ignore reset errors
      }
    }
  }, [cfg.audioUrl]);

  // Keep talking presenter video synced with audio playing state
  useEffect(() => {
    const videoEl = videoElRef.current;
    if (!videoEl) return;
    if (isPlaying && talkingAvatarActive) {
      videoEl.muted = true;
      videoEl.loop = true;
      videoEl.play().catch(() => {});
    } else {
      try {
        videoEl.pause();
        videoEl.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }, [isPlaying, talkingAvatarActive, talkingVideoUrl]);

  // Listen to native <audio> metadata, timeupdate, play, pause, ended
  useEffect(() => {
    const audioEl = audioElRef.current;
    if (!audioEl) return;
    const onMeta = () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        setDuration(audioEl.duration);
      }
    };
    const onTime = () => setCurrentTime(audioEl.currentTime || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnd = () => {
      audioEl.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
    };
    audioEl.addEventListener('loadedmetadata', onMeta);
    audioEl.addEventListener('timeupdate', onTime);
    audioEl.addEventListener('play', onPlay);
    audioEl.addEventListener('pause', onPause);
    audioEl.addEventListener('ended', onEnd);
    return () => {
      audioEl.removeEventListener('loadedmetadata', onMeta);
      audioEl.removeEventListener('timeupdate', onTime);
      audioEl.removeEventListener('play', onPlay);
      audioEl.removeEventListener('pause', onPause);
      audioEl.removeEventListener('ended', onEnd);
    };
  }, []);

  // Animate & render customizable LED Matrix Spectrum on <canvas>
  useEffect(() => {
    levelsRef.current = baseLevels.slice();
    capsRef.current = baseLevels.slice();
  }, [baseLevels]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;

    const drawFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(140, Math.round(rect.width || 380));
      const cssH = Math.max(32, cfg.waveformHeightPx || 68);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const audioEl = audioElRef.current;
      const cur = audioEl ? audioEl.currentTime || 0 : currentTime;
      const dur =
        audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0
          ? audioEl.duration
          : duration;
      const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
      const nowSec = performance.now() * 0.006;

      let hasRealEnergy = false;
      let avgEnergy = 0;
      const analyser = analyserRef.current;
      const bins = freqBinsRef.current;
      if (isPlaying && analyser && bins) {
        try {
          analyser.getByteFrequencyData(bins);
          const activeSpan = Math.max(8, Math.floor(bins.length * 0.42));
          let sum = 0;
          for (let i = 0; i < activeSpan; i++) {
            sum += bins[i];
            if (bins[i] > 3) hasRealEnergy = true;
          }
          avgEnergy = sum / (activeSpan * 255);
        } catch {
          // fallback modulation
        }
      }

      if (levelsRef.current.length !== cols) {
        levelsRef.current = baseLevels.slice();
        capsRef.current = baseLevels.slice();
      }

      for (let c = 0; c < cols; c++) {
        let target = baseLevels[c] ?? 0.35;
        if (isPlaying) {
          const b1 = 0.5 + 0.5 * Math.sin(nowSec * 2.1 + c * 0.62);
          const b2 = 0.5 + 0.5 * Math.cos(nowSec * 3.4 - c * 0.38);
          if (hasRealEnergy && bins) {
            const maxBin = Math.max(8, Math.floor(bins.length * 0.38));
            const frac = c / Math.max(1, cols - 1);
            const logBin = Math.min(maxBin - 1, Math.floor(Math.pow(maxBin, frac) - 1));
            const neighbor = Math.min(maxBin - 1, logBin + 1);
            const rawBand = ((bins[logBin] + bins[neighbor]) * 0.5) / 255;
            const energyPulse = Math.min(1, avgEnergy * 2.6);
            const musicalFloor = energyPulse * (0.22 + 0.46 * (baseLevels[c] ?? 0.35) + 0.34 * b1 * b2);
            target = Math.max(0.18, Math.min(0.99, Math.max(rawBand * 1.28, musicalFloor)));
          } else {
            target = Math.max(0.18, Math.min(0.99, (baseLevels[c] ?? 0.3) * 0.48 + b1 * 0.34 + b2 * 0.24));
          }
        }
        levelsRef.current[c] = isPlaying
          ? levelsRef.current[c] * 0.52 + target * 0.48
          : baseLevels[c] ?? 0.35;
        if (levelsRef.current[c] >= capsRef.current[c]) {
          capsRef.current[c] = levelsRef.current[c];
        } else {
          capsRef.current[c] = Math.max(
            levelsRef.current[c],
            capsRef.current[c] - (isPlaying ? 0.018 : 0.04)
          );
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      drawAudioReaderMatrixSpectrum(
        ctx,
        cssW,
        cssH,
        cfg,
        levelsRef.current,
        capsRef.current,
        ratio,
        isPlaying
      );
      ctx.restore();
    };

    const loop = () => {
      drawFrame();
      if (isPlaying) {
        raf = requestAnimationFrame(loop);
      }
    };

    drawFrame();
    if (isPlaying) {
      raf = requestAnimationFrame(loop);
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => drawFrame());
      ro.observe(canvas);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [cfg, baseLevels, cols, isPlaying, currentTime, duration]);

  const ensureAnalyser = () => {
    if (analyserRef.current || !audioElRef.current) return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const src = ctx.createMediaElementSource(audioElRef.current);
      const an = ctx.createAnalyser();
      an.fftSize = 128;
      an.smoothingTimeConstant = 0.72;
      src.connect(an);
      an.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = an;
      freqBinsRef.current = new Uint8Array(new ArrayBuffer(an.frequencyBinCount));
    } catch {
      // Graceful fallback
    }
  };

  const handleTogglePlayStop = () => {
    if (!cfg.audioUrl) return;
    const audioEl = audioElRef.current;
    if (!audioEl) return;
    if (isPlaying) {
      audioEl.pause();
      audioEl.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }
    ensureAnalyser();
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    audioEl.play().then(
      () => setIsPlaying(true),
      () => setIsPlaying(false)
    );
  };

  const seekFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    const audioEl = audioElRef.current;
    if (!canvas || !audioEl) return;
    const rect = canvas.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : duration;
    if (dur > 0) {
      audioEl.currentTime = pct * dur;
      setCurrentTime(audioEl.currentTime);
    }
  };

  // Compute live preview button styles (exact same dimensions & shape whether idle or playing)
  const btnPx = cfg.buttonSize === 'sm' ? 48 : cfg.buttonSize === 'lg' ? 68 : 56;
  const pillMinW = cfg.buttonSize === 'sm' ? 96 : cfg.buttonSize === 'lg' ? 124 : 108;
  const iconPx = cfg.buttonSize === 'sm' ? 18 : cfg.buttonSize === 'lg' ? 26 : 22;
  const btnRadius =
    cfg.buttonShape === 'circle' || cfg.buttonShape === 'pill'
      ? '9999px'
      : cfg.buttonShape === 'rounded'
        ? '14px'
        : '6px';
  const glowRingRadius =
    cfg.buttonShape === 'circle' || cfg.buttonShape === 'pill'
      ? '9999px'
      : cfg.buttonShape === 'rounded'
        ? '17px'
        : '9px';
  const glowHaloRadius =
    cfg.buttonShape === 'circle' || cfg.buttonShape === 'pill'
      ? '9999px'
      : cfg.buttonShape === 'rounded'
        ? '20px'
        : '12px';
  const glowAccent = cfg.buttonBgColor || '#2ea86f';
  const glowPeak = cfg.spectrumPeakColor || cfg.progressColor || '#6ee7b7';
  const glowConic = `conic-gradient(from 0deg, transparent 0deg, transparent 115deg, ${glowAccent} 210deg, ${glowPeak} 302deg, #ffffff 346deg, transparent 360deg)`;

  const buttonInlineStyle: React.CSSProperties = {
    minWidth: cfg.buttonShape === 'pill' ? pillMinW : btnPx,
    minHeight: btnPx,
    width: cfg.buttonShape === 'pill' ? 'auto' : btnPx,
    height: btnPx,
    padding: cfg.buttonShape === 'pill' ? '0 18px' : 0,
    borderRadius: btnRadius,
    isolation: 'isolate',
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: isPlaying
      ? 'rgba(255,255,255,0.22)'
      : cfg.buttonStyle === 'outline'
        ? cfg.buttonBgColor
        : 'transparent',
    background:
      cfg.buttonStyle === 'outline'
        ? 'transparent'
        : cfg.buttonStyle === 'soft'
          ? hexAlpha(cfg.buttonBgColor, 0.16)
          : cfg.buttonStyle === 'gradient'
            ? `linear-gradient(135deg, ${cfg.buttonBgColor}, ${cfg.spectrumPeakColor || cfg.progressColor})`
            : cfg.buttonBgColor,
    color:
      cfg.buttonStyle === 'outline' || cfg.buttonStyle === 'soft'
        ? cfg.buttonBgColor
        : cfg.buttonIconColor,
    boxShadow: isPlaying
      ? '0 6px 18px -6px rgba(15,23,42,0.5)'
      : cfg.buttonStyle === 'solid' || cfg.buttonStyle === 'gradient'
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
      <audio
        ref={audioElRef}
        src={cfg.audioUrl || undefined}
        preload="metadata"
        className="hidden"
      />

      {/* Live Interactive Matrix Spectrum + Talking Presenter Preview */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Music className="w-3.5 h-3.5 text-emerald-500" />
            <span>Reader Live Preview (Talking Presenter &amp; Signal Matrix)</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isPlaying && talkingAvatarActive
              ? 'Hover the talking presenter to see the stop square · click to stop'
              : 'Press Play to launch the talking presenter & animated signal spectrum'}
          </span>
        </div>

        <div className="p-5 rounded-xl bg-slate-100/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div
            data-testid="audio-reader-preview-card"
            data-state={isPlaying ? 'playing' : 'idle'}
            data-spectrum-style={cfg.spectrumStyle || 'squares'}
            data-avatar-gender={cfg.talkingAvatarGender || 'woman'}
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
              <div
                data-testid="audio-reader-btn-wrap"
                className="relative inline-flex shrink-0 transition-transform duration-150 hover:scale-105 active:scale-95"
                style={{ borderRadius: btnRadius, isolation: 'isolate' }}
              >
                {/* Rotating soft outer glow halo while playing */}
                <span
                  data-testid="audio-reader-glow-halo"
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-[6px] z-0 overflow-hidden transition-opacity duration-300 ${
                    isPlaying ? 'opacity-85' : 'opacity-0'
                  }`}
                  style={{ borderRadius: glowHaloRadius, filter: 'blur(9px)' }}
                >
                  <span
                    className="vsl-ar-glow-spinner"
                    style={{
                      background: glowConic,
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  />
                </span>

                {/* Rotating crisp luminous glow border track while playing */}
                <span
                  data-testid="audio-reader-glow-ring"
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-[3px] z-[1] overflow-hidden transition-opacity duration-200 ${
                    isPlaying ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{
                    borderRadius: glowRingRadius,
                    background: hexAlpha(glowAccent, 0.24),
                  }}
                >
                  <span
                    className="vsl-ar-glow-spinner"
                    style={{
                      background: glowConic,
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  />
                </span>

                <button
                  type="button"
                  data-testid="audio-reader-preview-toggle"
                  onClick={handleTogglePlayStop}
                  onMouseEnter={() => setIsBtnHovered(true)}
                  onMouseLeave={() => setIsBtnHovered(false)}
                  onFocus={() => setIsBtnHovered(true)}
                  onBlur={() => setIsBtnHovered(false)}
                  disabled={!cfg.audioUrl}
                  aria-label={
                    isPlaying ? `Stop ${cfg.title || 'audio'}` : `Play ${cfg.title || 'audio'}`
                  }
                  aria-pressed={isPlaying}
                  style={buttonInlineStyle}
                  className="relative z-[2] overflow-hidden shrink-0 inline-flex items-center justify-center gap-1.5 font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {talkingAvatarActive && (
                    <video
                      ref={videoElRef}
                      data-testid="audio-reader-talking-video"
                      src={talkingVideoUrl}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-hidden="true"
                      className={`absolute inset-0 z-0 w-full h-full rounded-[inherit] object-cover object-[center_36%] pointer-events-none transition-opacity duration-200 ${
                        isPlaying ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  )}

                  {(!isPlaying || talkingAvatarActive) && (
                    <span
                      className={`relative z-10 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150 ${
                        isPlaying && talkingAvatarActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
                      }`}
                    >
                      <Play
                        style={{ width: iconPx, height: iconPx, transform: 'translateX(1px)' }}
                        className="fill-current"
                      />
                      {cfg.buttonShape === 'pill' && <span className="text-xs">Play</span>}
                    </span>
                  )}

                  {isPlaying && !talkingAvatarActive && (
                    <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                      <Square style={{ width: iconPx, height: iconPx }} className="fill-current" />
                      {cfg.buttonShape === 'pill' && <span className="text-xs">Stop</span>}
                    </span>
                  )}

                  {talkingAvatarActive && isPlaying && (
                    <span
                      data-testid="audio-reader-hover-square"
                      aria-hidden="true"
                      className={`absolute inset-0 z-20 rounded-[inherit] flex items-center justify-center pointer-events-none transition-opacity duration-150 ${
                        isBtnHovered ? 'opacity-100' : 'opacity-0'
                      }`}
                      style={{
                        background: 'rgba(15, 23, 42, 0.26)',
                        backdropFilter: 'blur(1.5px)',
                      }}
                    >
                      <span
                        className="block rounded-[4px] transition-transform duration-150"
                        style={{
                          height: '44%',
                          aspectRatio: '1 / 1',
                          maxWidth: '44%',
                          background: 'rgba(255, 255, 255, 0.44)',
                          border: '2px solid rgba(255, 255, 255, 0.88)',
                          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
                          transform: isBtnHovered ? 'scale(1)' : 'scale(0.86)',
                        }}
                      />
                    </span>
                  )}
                </button>
              </div>

              <div className="flex-1 min-w-0">
                <canvas
                  ref={canvasRef}
                  data-testid="audio-reader-preview-waveform"
                  role="slider"
                  tabIndex={0}
                  aria-label="Audio signal spectrum scrubber"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration || 100)}
                  aria-valuenow={Math.round(currentTime)}
                  onPointerDown={(e) => {
                    draggingRef.current = true;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    seekFromClientX(e.clientX);
                  }}
                  onPointerMove={(e) => {
                    if (draggingRef.current) seekFromClientX(e.clientX);
                  }}
                  onPointerUp={() => {
                    draggingRef.current = false;
                  }}
                  onPointerCancel={() => {
                    draggingRef.current = false;
                  }}
                  className="block w-full cursor-pointer select-none touch-none"
                  style={{ height: cfg.waveformHeightPx }}
                />
                {!cfg.audioUrl && (
                  <div className="text-xs opacity-70 pt-1">
                    Select an audio file from your Media Library below to play &amp; animate.
                  </div>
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

      {/* 2. Talking Presenter Play Button (Woman / Man) */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <UserRound className="w-3.5 h-3.5 text-emerald-500" />
            <span>Talking Presenter Video Button</span>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              data-testid="audio-reader-avatar-toggle"
              checked={talkingAvatarActive}
              onChange={(e) => patch({ talkingAvatarEnabled: e.target.checked })}
              className="rounded accent-emerald-600"
            />
            <span>Switch Play button to talking person video while playing</span>
          </label>
        </div>

        {talkingAvatarActive && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AUDIO_READER_TALKING_AVATARS.map((av) => {
                const selected =
                  !cfg.talkingAvatarCustomVideoUrl &&
                  (cfg.talkingAvatarGender || 'woman') === av.gender;
                const defaultFilename =
                  av.gender === 'man' ? 'talking-avatar-man.mp4' : 'talking-avatar-woman.mp4';
                return (
                  <button
                    key={av.gender}
                    type="button"
                    data-testid={`audio-reader-avatar-${av.gender}`}
                    aria-pressed={selected}
                    onClick={() =>
                      patch({
                        talkingAvatarGender: av.gender as AudioReaderAvatarGender,
                        talkingAvatarCustomVideoUrl: '',
                      })
                    }
                    className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 ring-1 ring-emerald-500/40'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 hover:border-emerald-400'
                    }`}
                  >
                    <img
                      src={av.posterUrl}
                      alt={av.label}
                      className="w-11 h-11 rounded-lg object-cover object-top shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {av.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug truncate">
                        Library default: <span className="font-mono">{defaultFilename}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <Video className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Presenter Video from Media Library</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="audio-reader-open-video-library"
                    onClick={() => setVideoPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    <FolderOpen className="w-3 h-3" />
                    <span>Choose Video from Library</span>
                  </button>
                  {cfg.talkingAvatarCustomVideoUrl && (
                    <button
                      type="button"
                      data-testid="audio-reader-reset-video"
                      onClick={() => patch({ talkingAvatarCustomVideoUrl: '' })}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400 transition-colors cursor-pointer"
                      title="Reset to default talking presenter video"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Default</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                Active button video:{' '}
                <span
                  data-testid="audio-reader-active-video-name"
                  className="font-medium font-mono text-slate-900 dark:text-slate-100"
                >
                  {selectedVideoMedia
                    ? selectedVideoMedia.filename
                    : talkingVideoUrl.split('/').pop() || talkingVideoUrl}
                </span>
                {' · '}resized cleanly inside the button background while keeping its exact shape.
              </div>

              {videoItems.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {videoItems.slice(0, 6).map((item) => {
                    const active = talkingVideoUrl === item.url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.url === '/api/media/talking-avatar-woman.mp4') {
                            patch({ talkingAvatarGender: 'woman', talkingAvatarCustomVideoUrl: '' });
                          } else if (item.url === '/api/media/talking-avatar-man.mp4') {
                            patch({ talkingAvatarGender: 'man', talkingAvatarCustomVideoUrl: '' });
                          } else {
                            patch({ talkingAvatarCustomVideoUrl: item.url });
                          }
                        }}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors truncate max-w-[200px] cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        {item.filename}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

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

      {/* 3. Customizable Animated Signal Spectrum (Squares & 6 Additional Shapes) */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Sliders className="w-3.5 h-3.5 text-emerald-500" />
            <span>Animated Signal Spectrum (Shape &amp; Matrix)</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {AUDIO_READER_SPECTRUM_PRESETS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                data-testid={`audio-reader-sp-preset-${sp.id}`}
                onClick={() =>
                  patch({
                    spectrumPreset: sp.id,
                    spectrumBaseColor: sp.baseColor,
                    spectrumMidColor: sp.midColor,
                    spectrumPeakColor: sp.peakColor,
                    spectrumGridColor: sp.gridColor,
                    progressColor: sp.midColor,
                    cursorColor: sp.peakColor,
                  })
                }
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                  cfg.spectrumPreset === sp.id
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-[2px]"
                  style={{ background: sp.midColor }}
                />
                <span>{sp.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 7 Shape Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {AUDIO_READER_SPECTRUM_STYLES.map((st) => {
            const active = (cfg.spectrumStyle || 'squares') === st.id;
            return (
              <button
                key={st.id}
                type="button"
                data-testid={`audio-reader-shape-${st.id}`}
                aria-pressed={active}
                onClick={() => patch({ spectrumStyle: st.id as AudioReaderSpectrumStyle })}
                title={st.description}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <label className={labelCls}>
            Columns (<span className="tabular-nums">{cfg.spectrumColumns || 28}</span>)
            <input
              type="range"
              min={12}
              max={48}
              value={cfg.spectrumColumns || 28}
              onChange={(e) => patch({ spectrumColumns: Number(e.target.value) })}
              className="w-full mt-2 accent-emerald-600"
            />
          </label>

          <label className={labelCls}>
            Rows (<span className="tabular-nums">{cfg.spectrumRows || 4}</span>)
            <input
              type="range"
              min={3}
              max={10}
              value={cfg.spectrumRows || 4}
              onChange={(e) => patch({ spectrumRows: Number(e.target.value) })}
              className="w-full mt-2 accent-emerald-600"
            />
          </label>

          <label className={labelCls}>
            Cell Gap (<span className="tabular-nums">{cfg.spectrumCellGap ?? 3}px</span>)
            <input
              type="range"
              min={1}
              max={8}
              value={cfg.spectrumCellGap ?? 3}
              onChange={(e) => patch({ spectrumCellGap: Number(e.target.value) })}
              className="w-full mt-2 accent-emerald-600"
            />
          </label>

          <label className={labelCls}>
            Cell Radius (<span className="tabular-nums">{cfg.spectrumCellRadius ?? 3}px</span>)
            <input
              type="range"
              min={0}
              max={12}
              value={cfg.spectrumCellRadius ?? 3}
              onChange={(e) => patch({ spectrumCellRadius: Number(e.target.value) })}
              className="w-full mt-2 accent-emerald-600"
            />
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
              className="w-full mt-2 accent-emerald-600"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(
            [
              ['spectrumBaseColor', 'Deep Base Cells'],
              ['spectrumMidColor', 'Active Mid Cells'],
              ['spectrumPeakColor', 'Top Peak Cells'],
              ['spectrumGridColor', 'Inactive Grid'],
            ] as Array<[keyof AudioReaderConfig, string]>
          ).map(([key, label]) => (
            <label key={key} className={labelCls}>
              {label}
              <input
                type="color"
                value={String(cfg[key] || '#2ea86f')}
                onChange={(e) => patch({ [key]: e.target.value } as Partial<AudioReaderConfig>)}
                className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-200">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.spectrumShowGrid !== false}
              onChange={(e) => patch({ spectrumShowGrid: e.target.checked })}
              className="rounded accent-emerald-600"
            />
            <span>Show Background Grid</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.spectrumPeakHold !== false}
              onChange={(e) => patch({ spectrumPeakHold: e.target.checked })}
              className="rounded accent-emerald-600"
            />
            <span>Peak-Hold Caps</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(cfg.spectrumMirror)}
              onChange={(e) => patch({ spectrumMirror: e.target.checked })}
              className="rounded accent-emerald-600"
            />
            <span>Symmetric Mirror Mode</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(cfg.spectrumGlow)}
              onChange={(e) => patch({ spectrumGlow: e.target.checked })}
              className="rounded accent-emerald-600"
            />
            <span>Soft LED Glow</span>
          </label>
        </div>
      </div>

      {/* 4. Card Layout, Colors & Shadow */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Palette className="w-3.5 h-3.5 text-indigo-500" />
            <span>Card Width, Colors &amp; Shadow</span>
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
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {(
            [
              ['backgroundColor', 'Card BG'],
              ['textColor', 'Text'],
              ['buttonBgColor', 'Button Accent'],
              ['buttonIconColor', 'Button Icon'],
              ['borderColor', 'Border'],
              ['shadowColor', 'Shadow'],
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

      <MediaLibraryPickerModal
        open={videoPickerOpen}
        media={media}
        accept="video"
        title="Select Presenter Video from Media Library"
        subtitle="Choose talking-avatar-woman.mp4, talking-avatar-man.mp4, or any video in your Media Library."
        selectedUrls={talkingVideoUrl ? [talkingVideoUrl] : []}
        onClose={() => setVideoPickerOpen(false)}
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            if (picked.url === '/api/media/talking-avatar-woman.mp4') {
              patch({ talkingAvatarGender: 'woman', talkingAvatarCustomVideoUrl: '' });
            } else if (picked.url === '/api/media/talking-avatar-man.mp4') {
              patch({ talkingAvatarGender: 'man', talkingAvatarCustomVideoUrl: '' });
            } else {
              patch({ talkingAvatarCustomVideoUrl: picked.url });
            }
          }
          setVideoPickerOpen(false);
        }}
      />
    </div>
  );
};
