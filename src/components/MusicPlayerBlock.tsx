import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cast,
  Check,
  Copy,
  Disc3,
  FolderOpen,
  Heart,
  Info,
  ListMusic,
  Maximize2,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import type {
  MediaItem,
  MusicPlayerConfig,
  MusicPlayerLoopMode,
  MusicPlayerSizePreset,
  MusicPlayerTrack,
  RadioStreamProtocol,
} from '../types/cms';
import {
  MUSIC_PLAYER_BACKGROUNDS,
  RADIO_PROTOCOL_LABELS,
  SIZE_PRESET_WIDTHS,
  buildMusicPlayerBackgroundStyle,
  detectStreamProtocol,
  formatAudioTime,
  formatRemainingTime,
  normalizeMusicPlayerConfig,
  pickNextTrackIndex,
  sanitizeStreamUrl,
} from '../utils/musicPlayer';
import { MediaLibraryPickerModal, type MediaPickerKind } from './MediaLibraryPickerModal';

interface MusicPlayerLiveProps {
  config: MusicPlayerConfig;
  onWidthChange?: (nextWidthPx: number) => void;
  className?: string;
}

type PlayerTab = 'player' | 'tracks' | 'info';

/**
 * Reactive, resizable Music Player matching the reference mobile/studio deck design.
 * Works inside the CMS live preview and mirrors the static HTML5 export 1-to-1.
 */
export const MusicPlayerLive: React.FC<MusicPlayerLiveProps> = ({
  config,
  onWidthChange,
  className = '',
}) => {
  const normalized = useMemo(() => normalizeMusicPlayerConfig(config), [config]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<PlayerTab>(
    normalized.showTrackListByDefault && normalized.mode === 'playlist' ? 'tracks' : 'player'
  );
  const [sourceMode, setSourceMode] = useState<'library' | 'radio'>(
    normalized.radio.enabled && normalized.tracks.length === 0 ? 'radio' : 'library'
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(normalized.defaultShuffle);
  const [loopMode, setLoopMode] = useState<MusicPlayerLoopMode>(normalized.defaultLoopMode);
  const [volume, setVolume] = useState(normalized.defaultVolume);
  const [muted, setMuted] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [castOpen, setCastOpen] = useState(false);
  const [castMessage, setCastMessage] = useState<string>('');
  const [streamError, setStreamError] = useState<string | null>(null);
  const [playerWidth, setPlayerWidth] = useState<number>(normalized.widthPx);

  useEffect(() => {
    setPlayerWidth(normalized.widthPx);
  }, [normalized.widthPx]);

  useEffect(() => {
    setShuffle(normalized.defaultShuffle);
  }, [normalized.defaultShuffle]);

  useEffect(() => {
    setLoopMode(normalized.defaultLoopMode);
  }, [normalized.defaultLoopMode]);

  useEffect(() => {
    setVolume(normalized.defaultVolume);
  }, [normalized.defaultVolume]);

  useEffect(() => {
    if (!normalized.radio.enabled && sourceMode === 'radio') {
      setSourceMode('library');
    }
  }, [normalized.radio.enabled, sourceMode]);

  const visibleTracks = useMemo(() => {
    if (normalized.mode === 'single') {
      return normalized.tracks.slice(0, 1);
    }
    return normalized.tracks;
  }, [normalized.mode, normalized.tracks]);

  const safeIndex = visibleTracks.length > 0 ? Math.min(currentIndex, visibleTracks.length - 1) : 0;
  const currentTrack: MusicPlayerTrack | undefined = visibleTracks[safeIndex];

  const isRadioActive = sourceMode === 'radio' && normalized.radio.enabled;
  const activeStreamUrl = useMemo(() => {
    if (isRadioActive) {
      if (normalized.radio.protocol === 'rtmp' && normalized.radio.fallbackHttpUrl) {
        return normalized.radio.fallbackHttpUrl;
      }
      return normalized.radio.streamUrl;
    }
    return currentTrack?.audioUrl || '';
  }, [isRadioActive, normalized.radio, currentTrack]);

  const activeTitle = isRadioActive
    ? normalized.radio.stationName
    : currentTrack?.title || 'No Track Selected';
  const activeArtist = isRadioActive
    ? RADIO_PROTOCOL_LABELS[normalized.radio.protocol]
    : currentTrack?.artist || 'Unknown Musician';
  const activeAlbum = isRadioActive
    ? normalized.radio.genre || 'Live Broadcast'
    : currentTrack?.album || '';
  const activeCover = isRadioActive
    ? normalized.radio.coverUrl || currentTrack?.coverUrl || ''
    : currentTrack?.coverUrl || '';
  const activeFormat = isRadioActive
    ? normalized.radio.bitrateLabel || `${normalized.radio.protocol.toUpperCase()} LIVE`
    : currentTrack?.formatLabel || 'MP3 260 kbps';

  const bgStyle = useMemo(() => buildMusicPlayerBackgroundStyle(normalized), [normalized]);
  const isLight = bgStyle.tone === 'light';
  const isWideDeck = playerWidth >= 620 && normalized.mode === 'playlist' && visibleTracks.length > 1;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setStreamError(null);
    setCurrentTime(0);
    setDuration(isRadioActive ? 0 : currentTrack?.durationSec || 0);
    if (!activeStreamUrl) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    if (isRadioActive && normalized.radio.protocol === 'rtmp' && !normalized.radio.fallbackHttpUrl) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    if (audio.getAttribute('data-loaded-src') !== activeStreamUrl) {
      audio.src = activeStreamUrl;
      audio.setAttribute('data-loaded-src', activeStreamUrl);
      audio.load();
    }
    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, [activeStreamUrl, isRadioActive, normalized.radio.protocol, normalized.radio.fallbackHttpUrl]);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setStreamError(null);

    if (isRadioActive && normalized.radio.protocol === 'rtmp' && !normalized.radio.fallbackHttpUrl) {
      setStreamError(
        'Direct RTMP streams require an external player (VLC/OBS) or an HTTP/HLS fallback URL configured in Radio Settings.'
      );
      return;
    }
    if (!activeStreamUrl) {
      setStreamError(
        isRadioActive
          ? 'Enter a Radio Stream URL in the block settings to start live playback.'
          : 'Select an audio track from the Media Library first.'
      );
      return;
    }

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setStreamError('Unable to start audio playback for this stream or browser policy.');
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSeekRelative = (deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio || isRadioActive) return;
    const maxDur =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : currentTrack?.durationSec || 0;
    const nextTime = Math.max(
      0,
      Math.min(maxDur || Number.MAX_SAFE_INTEGER, audio.currentTime + deltaSec)
    );
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleScrub = (nextSec: number) => {
    const audio = audioRef.current;
    if (!audio || isRadioActive) return;
    audio.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

  const handleTrackStep = (direction: 1 | -1) => {
    if (isRadioActive || visibleTracks.length === 0) return;
    if (visibleTracks.length === 1) {
      handleScrub(0);
      return;
    }
    const nextIdx = pickNextTrackIndex(
      safeIndex,
      visibleTracks.length,
      shuffle,
      loopMode === 'track' ? 'playlist' : loopMode,
      direction
    );
    if (nextIdx >= 0) {
      setCurrentIndex(nextIdx);
      setCurrentTime(0);
    }
  };

  const handleTrackEnded = () => {
    if (isRadioActive) return;
    if (loopMode === 'track') {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    if (visibleTracks.length <= 1) {
      if (loopMode === 'playlist') {
        const audio = audioRef.current;
        if (audio) {
          audio.currentTime = 0;
          audio.play().catch(() => setIsPlaying(false));
        }
      } else {
        setIsPlaying(false);
      }
      return;
    }
    if (!shuffle && loopMode === 'off' && safeIndex >= visibleTracks.length - 1) {
      setIsPlaying(false);
      return;
    }
    const nextIdx = pickNextTrackIndex(safeIndex, visibleTracks.length, shuffle, loopMode, 1);
    if (nextIdx >= 0) {
      setCurrentIndex(nextIdx);
      setIsPlaying(true);
    }
  };

  const cycleLoopMode = () => {
    setLoopMode((prev) => (prev === 'off' ? 'playlist' : prev === 'playlist' ? 'track' : 'off'));
  };

  const handleShare = async () => {
    const shareText = `${activeTitle} — ${activeArtist}${activeStreamUrl ? ` (${activeStreamUrl})` : ''}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopiedNotice('Copied track info');
      setTimeout(() => setCopiedNotice(null), 1800);
    } catch {
      setCopiedNotice('Ready to share');
      setTimeout(() => setCopiedNotice(null), 1800);
    }
  };

  const handleCast = async () => {
    const audio = audioRef.current as
      | (HTMLAudioElement & {
          remote?: { prompt?: () => Promise<void>; state?: string };
        })
      | null;
    if (audio?.remote && typeof audio.remote.prompt === 'function') {
      try {
        await audio.remote.prompt();
        setCastMessage('Connected to remote playback device.');
        setCastOpen(true);
        return;
      } catch {
        setCastMessage(
          'No Chromecast/AirPlay receivers detected in this session. You can cast via Chrome menu or copy the stream URL below.'
        );
      }
    } else {
      setCastMessage(
        'Use your browser Cast / AirPlay menu or open the direct stream URL on a Chromecast/DLNA device.'
      );
    }
    setCastOpen(true);
  };

  const startResizeDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!normalized.resizable) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = shellRef.current?.getBoundingClientRect().width || playerWidth;

    const onMove = (ev: PointerEvent) => {
      const nextW = Math.max(300, Math.min(1040, Math.round(startW + (ev.clientX - startX))));
      setPlayerWidth(nextW);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (onWidthChange && shellRef.current) {
        const finalW = Math.max(
          300,
          Math.min(1040, Math.round(shellRef.current.getBoundingClientRect().width))
        );
        onWidthChange(finalW);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const effectiveDuration = duration > 0 ? duration : currentTrack?.durationSec || 0;
  const progressPct =
    !isRadioActive && effectiveDuration > 0
      ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100))
      : isRadioActive && isPlaying
        ? 100
        : 0;

  const favKey = isRadioActive ? 'radio' : currentTrack?.id || 'none';
  const isFavorited = Boolean(favorites[favKey]);

  const textPrimary = isLight ? 'text-slate-900' : 'text-white';
  const textSecondary = isLight ? 'text-slate-600' : 'text-zinc-300';
  const textMuted = isLight ? 'text-slate-500' : 'text-zinc-400';
  const surfaceBorder = isLight ? 'border-slate-300/80' : 'border-white/10';
  const pillBg = isLight ? 'bg-slate-900/10' : 'bg-white/15';
  const subtleBtnHover = isLight ? 'hover:bg-slate-900/10' : 'hover:bg-white/10';

  const renderTrackListPanel = () => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-1 pb-1.5">
        <span className={`text-sm font-semibold tracking-tight ${textPrimary}`}>
          {normalized.playlistTitle || 'Songs'}
        </span>
        <span className={`text-[11px] font-medium ${textMuted}`}>
          {visibleTracks.length} {visibleTracks.length === 1 ? 'track' : 'tracks'}
        </span>
      </div>
      <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
        {visibleTracks.map((trk, idx) => {
          const active = !isRadioActive && idx === safeIndex;
          return (
            <button
              key={trk.id}
              type="button"
              onClick={() => {
                setSourceMode('library');
                setCurrentIndex(idx);
                setIsPlaying(true);
                if (!isWideDeck) setActiveTab('player');
              }}
              aria-label={`Play track ${trk.title} by ${trk.artist}`}
              className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                active ? pillBg : subtleBtnHover
              }`}
            >
              <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-black/30 flex items-center justify-center border border-white/10">
                {trk.coverUrl ? (
                  <img
                    src={trk.coverUrl}
                    alt={trk.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Music className={`w-5 h-5 ${textMuted}`} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`text-sm font-semibold truncate ${textPrimary}`}
                  style={active ? { color: bgStyle.accent } : undefined}
                >
                  {trk.title}
                </div>
                <div className={`text-xs truncate ${textMuted}`}>{trk.artist}</div>
              </div>
              <div className={`text-xs tabular-nums shrink-0 ${textMuted}`}>
                {trk.durationSec > 0 ? formatAudioTime(trk.durationSec) : '--:--'}
              </div>
            </button>
          );
        })}
        {normalized.radio.enabled && normalized.radio.streamUrl && (
          <button
            type="button"
            onClick={() => {
              setSourceMode('radio');
              if (!isWideDeck) setActiveTab('player');
            }}
            aria-label={`Switch to live radio ${normalized.radio.stationName}`}
            className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors cursor-pointer border ${surfaceBorder} ${
              isRadioActive ? pillBg : subtleBtnHover
            }`}
          >
            <div
              className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center"
              style={{ backgroundColor: `${bgStyle.accent}24`, color: bgStyle.accent }}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-semibold truncate ${textPrimary}`}>
                {normalized.radio.stationName}
              </div>
              <div className={`text-xs truncate ${textMuted}`}>
                {RADIO_PROTOCOL_LABELS[normalized.radio.protocol]}
              </div>
            </div>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
              style={{ backgroundColor: `${bgStyle.accent}28`, color: bgStyle.accent }}
            >
              LIVE
            </span>
          </button>
        )}
      </div>
    </div>
  );

  const renderInfoPanel = () => (
    <div className="space-y-3 py-2">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-xl overflow-hidden bg-black/30 shrink-0 border border-white/10 flex items-center justify-center">
          {activeCover ? (
            <img src={activeCover} alt={activeTitle} className="w-full h-full object-cover" />
          ) : (
            <Disc3 className={`w-6 h-6 ${textMuted}`} />
          )}
        </div>
        <div className="min-w-0">
          <div className={`text-base font-bold truncate ${textPrimary}`}>{activeTitle}</div>
          <div className={`text-xs ${textSecondary}`}>{activeArtist}</div>
          {activeAlbum && <div className={`text-xs ${textMuted}`}>{activeAlbum}</div>}
        </div>
      </div>

      <dl className={`grid grid-cols-2 gap-2 text-xs p-3 rounded-xl border ${surfaceBorder} bg-black/15`}>
        <div>
          <dt className={`text-[10px] uppercase tracking-wider ${textMuted}`}>Source</dt>
          <dd className={`font-medium mt-0.5 ${textPrimary}`}>
            {isRadioActive ? RADIO_PROTOCOL_LABELS[normalized.radio.protocol] : 'Media Library'}
          </dd>
        </div>
        <div>
          <dt className={`text-[10px] uppercase tracking-wider ${textMuted}`}>Format / Bitrate</dt>
          <dd className={`font-medium mt-0.5 ${textPrimary}`}>{activeFormat}</dd>
        </div>
        <div>
          <dt className={`text-[10px] uppercase tracking-wider ${textMuted}`}>Genre</dt>
          <dd className={`font-medium mt-0.5 ${textPrimary}`}>
            {isRadioActive ? normalized.radio.genre || 'Live Radio' : currentTrack?.genre || '—'}
          </dd>
        </div>
        <div>
          <dt className={`text-[10px] uppercase tracking-wider ${textMuted}`}>
            {isRadioActive ? 'Protocol' : 'Year'}
          </dt>
          <dd className={`font-medium mt-0.5 ${textPrimary}`}>
            {isRadioActive ? normalized.radio.protocol.toUpperCase() : currentTrack?.year || '—'}
          </dd>
        </div>
      </dl>

      {(isRadioActive ? normalized.radio.description : currentTrack?.notes) && (
        <p className={`text-xs leading-relaxed ${textSecondary}`}>
          {isRadioActive ? normalized.radio.description : currentTrack?.notes}
        </p>
      )}
    </div>
  );

  return (
    <div
      ref={shellRef}
      data-testid="music-player-live"
      className={`relative mx-auto rounded-[28px] overflow-hidden shadow-2xl border ${surfaceBorder} select-none transition-[box-shadow] ${className}`}
      style={{
        width: '100%',
        maxWidth: `${playerWidth}px`,
        minHeight: `${Math.min(normalized.minHeightPx, 680)}px`,
        background: bgStyle.background,
      }}
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={handleTrackEnded}
        onError={() => {
          setIsPlaying(false);
          if (activeStreamUrl) {
            setStreamError(
              isRadioActive
                ? 'Could not connect to the radio stream URL. Verify CORS or stream availability.'
                : 'Audio track could not be loaded.'
            );
          }
        }}
      />

      <div
        className={`relative h-full p-5 sm:p-6 ${normalized.resizable ? 'pb-9 sm:pb-10' : ''} flex flex-col justify-between gap-4`}
        style={{
          backgroundColor: bgStyle.surfaceOverlay,
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="w-8" aria-hidden="true" />
          <div role="tablist" aria-label="Music player views" className="inline-flex items-center gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'player'}
              aria-label="Now Playing View"
              onClick={() => setActiveTab('player')}
              className={`w-11 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                activeTab === 'player' ? `${pillBg} ${textPrimary}` : `${textMuted} ${subtleBtnHover}`
              }`}
            >
              <Disc3 className="w-4 h-4" />
            </button>
            {normalized.mode === 'playlist' && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tracks'}
                aria-label="Tracks List View"
                onClick={() => setActiveTab('tracks')}
                className={`w-11 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  activeTab === 'tracks' ? `${pillBg} ${textPrimary}` : `${textMuted} ${subtleBtnHover}`
                }`}
              >
                <ListMusic className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'info'}
              aria-label="Music Information View"
              onClick={() => setActiveTab('info')}
              className={`w-11 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                activeTab === 'info' ? `${pillBg} ${textPrimary}` : `${textMuted} ${subtleBtnHover}`
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-end min-w-[32px]">
            {normalized.radio.enabled && (
              <button
                type="button"
                onClick={() => {
                  setSourceMode((prev) => (prev === 'radio' ? 'library' : 'radio'));
                  setActiveTab('player');
                }}
                aria-label={isRadioActive ? 'Switch to Media Library tracks' : 'Switch to Live Radio stream'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer border ${surfaceBorder}`}
                style={
                  isRadioActive
                    ? { backgroundColor: `${bgStyle.accent}28`, color: bgStyle.accent }
                    : undefined
                }
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{isRadioActive ? 'LIVE' : 'Radio'}</span>
              </button>
            )}
          </div>
        </div>

        <div className={isWideDeck ? 'grid grid-cols-[minmax(0,1fr)_250px] gap-6 items-start' : 'space-y-4'}>
          <div>
            {activeTab === 'tracks' && !isWideDeck ? (
              renderTrackListPanel()
            ) : activeTab === 'info' ? (
              renderInfoPanel()
            ) : (
              <div className="space-y-5">
                <div className="flex justify-center pt-1">
                  <div className="relative w-52 h-52 sm:w-56 sm:h-56 rounded-[20px] overflow-hidden shadow-[0_18px_38px_rgba(0,0,0,0.45)] border border-white/10 bg-black/30">
                    {activeCover ? (
                      <img
                        src={activeCover}
                        alt={`${activeTitle} cover artwork`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-white/10 to-black/40">
                        {isRadioActive ? (
                          <Radio className="w-12 h-12" style={{ color: bgStyle.accent }} />
                        ) : (
                          <Music className={`w-12 h-12 ${textMuted}`} />
                        )}
                        <span className={`text-[11px] font-medium ${textMuted}`}>
                          {isRadioActive ? 'LIVE STREAM' : 'AUDIO COVER'}
                        </span>
                      </div>
                    )}
                    <span
                      className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-lg bg-black/60 text-white flex items-center justify-center backdrop-blur-sm"
                      aria-hidden="true"
                    >
                      {isRadioActive ? <Wifi className="w-3.5 h-3.5" /> : <Disc3 className="w-3.5 h-3.5" />}
                    </span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className={`text-xl font-bold tracking-tight truncate ${textPrimary}`}>
                      {activeTitle}
                    </h4>
                    <p className={`text-sm font-medium truncate ${textSecondary}`}>{activeArtist}</p>
                    {activeAlbum && (
                      <p className={`text-xs truncate mt-0.5 ${textMuted}`}>{activeAlbum}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0 pt-1">
                    <button
                      type="button"
                      onClick={() => setFavorites((prev) => ({ ...prev, [favKey]: !prev[favKey] }))}
                      aria-label={isFavorited ? 'Remove from favorites' : 'Mark track as favorite'}
                      aria-pressed={isFavorited}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${subtleBtnHover}`}
                      style={isFavorited ? { color: bgStyle.accent } : undefined}
                    >
                      <Heart className={`w-4.5 h-4.5 ${isFavorited ? 'fill-current' : textSecondary}`} />
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      aria-label="Share track or stream link"
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${textSecondary} ${subtleBtnHover}`}
                    >
                      {copiedNotice ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Share2 className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('info')}
                      aria-label="Open track information"
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${textSecondary} ${subtleBtnHover}`}
                    >
                      <MoreHorizontal className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2">
              <div className="relative h-4 flex items-center">
                <div
                  className={`w-full h-1.5 rounded-full overflow-hidden ${
                    isLight ? 'bg-slate-900/15' : 'bg-white/20'
                  }`}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-100"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: isRadioActive ? bgStyle.accent : isLight ? '#0f172a' : '#ffffff',
                    }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={isRadioActive ? 100 : Math.max(1, effectiveDuration)}
                  step={0.1}
                  value={isRadioActive ? (isPlaying ? 100 : 0) : Math.min(effectiveDuration || 1, currentTime)}
                  disabled={isRadioActive}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  aria-label="Seek playback position"
                  className="absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-default"
                />
              </div>
              <div className={`flex items-center justify-between text-[11px] tabular-nums ${textMuted}`}>
                <span>{isRadioActive ? (isPlaying ? 'LIVE' : 'STANDBY') : formatAudioTime(currentTime)}</span>
                <span className="inline-flex items-center gap-1.5 font-medium truncate px-2">
                  {isRadioActive ? <Radio className="w-3 h-3" /> : <Disc3 className="w-3 h-3" />}
                  <span>{activeFormat}</span>
                </span>
                <span>
                  {isRadioActive
                    ? normalized.radio.protocol.toUpperCase()
                    : formatRemainingTime(currentTime, effectiveDuration)}
                </span>
              </div>
            </div>

            {(streamError || copiedNotice) && (
              <div
                className={`mt-2 px-3 py-1.5 rounded-lg text-[11px] ${
                  streamError
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                }`}
              >
                {streamError || copiedNotice}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => handleSeekRelative(-10)}
                disabled={isRadioActive}
                aria-label="Rewind 10 seconds"
                className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 ${textPrimary} ${subtleBtnHover}`}
              >
                <RotateCcw className="w-5 h-5" />
                <span className="absolute text-[8px] font-bold mt-0.5">10</span>
              </button>

              <button
                type="button"
                onClick={() => handleTrackStep(-1)}
                disabled={isRadioActive || visibleTracks.length === 0}
                aria-label="Previous track"
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 ${textPrimary} ${subtleBtnHover}`}
              >
                <SkipBack className="w-6 h-6 fill-current" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-lg ${
                  isLight ? 'bg-slate-900 text-white' : 'bg-white text-slate-950'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleTrackStep(1)}
                disabled={isRadioActive || visibleTracks.length === 0}
                aria-label="Next track"
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 ${textPrimary} ${subtleBtnHover}`}
              >
                <SkipForward className="w-6 h-6 fill-current" />
              </button>

              <button
                type="button"
                onClick={() => handleSeekRelative(10)}
                disabled={isRadioActive}
                aria-label="Forward 10 seconds"
                className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 ${textPrimary} ${subtleBtnHover}`}
              >
                <RotateCw className="w-5 h-5" />
                <span className="absolute text-[8px] font-bold mt-0.5">10</span>
              </button>
            </div>

            <div className="mt-4 pt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShuffle((prev) => !prev)}
                  disabled={normalized.mode === 'single' || isRadioActive}
                  aria-label="Toggle random shuffle playlist"
                  aria-pressed={shuffle}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 ${textSecondary} ${subtleBtnHover}`}
                  style={shuffle ? { color: bgStyle.accent } : undefined}
                >
                  <Shuffle className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={cycleLoopMode}
                  disabled={isRadioActive}
                  aria-label={`Loop mode: ${loopMode}`}
                  aria-pressed={loopMode !== 'off'}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 ${textSecondary} ${subtleBtnHover}`}
                  style={loopMode !== 'off' ? { color: bgStyle.accent } : undefined}
                >
                  {loopMode === 'track' ? (
                    <Repeat1 className="w-4 h-4" />
                  ) : (
                    <Repeat className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {normalized.enableChromecast && (
                  <button
                    type="button"
                    onClick={handleCast}
                    aria-label="Cast to Chromecast or AirPlay"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${textSecondary} ${subtleBtnHover}`}
                  >
                    <Cast className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  aria-pressed={muted}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${textSecondary} ${subtleBtnHover}`}
                  style={muted ? { color: bgStyle.accent } : undefined}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    if (v > 0 && muted) setMuted(false);
                  }}
                  aria-label="Volume level"
                  className="w-16 sm:w-20 accent-current cursor-pointer"
                  style={{ accentColor: bgStyle.accent }}
                />

                <button
                  type="button"
                  onClick={() => setActiveTab((prev) => (prev === 'info' ? 'player' : 'info'))}
                  aria-label="Toggle track details"
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${textSecondary} ${subtleBtnHover}`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {isWideDeck && (
            <div className={`border-l pl-5 ${surfaceBorder}`}>{renderTrackListPanel()}</div>
          )}
        </div>
      </div>

      {castOpen && (
        <div
          role="dialog"
          aria-label="Chromecast and streaming options"
          className="absolute inset-x-4 bottom-4 z-20 rounded-2xl bg-slate-950/95 text-white border border-white/15 p-4 shadow-2xl space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Cast className="w-4 h-4" style={{ color: bgStyle.accent }} />
              <span>Chromecast &amp; Streaming</span>
            </div>
            <button
              type="button"
              onClick={() => setCastOpen(false)}
              aria-label="Close cast dialog"
              className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">{castMessage}</p>
          {activeStreamUrl && (
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
              <span className="text-[11px] font-mono truncate flex-1 text-zinc-200">
                {activeStreamUrl}
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(activeStreamUrl);
                    setCopiedNotice('Stream URL copied');
                    setTimeout(() => setCopiedNotice(null), 1600);
                  } catch {
                    // ignore
                  }
                }}
                aria-label="Copy stream URL"
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {normalized.resizable && (
        <button
          type="button"
          onPointerDown={startResizeDrag}
          aria-label="Drag to resize music player width"
          title="Drag horizontally to resize player"
          className={`absolute bottom-2 right-2 w-6 h-6 rounded-full flex items-center justify-center cursor-ew-resize opacity-60 hover:opacity-100 transition-opacity ${
            isLight ? 'bg-slate-900/10 text-slate-700' : 'bg-white/10 text-white/80'
          }`}
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

interface MusicPlayerBlockEditorProps {
  config: MusicPlayerConfig;
  media: MediaItem[];
  onChange: (next: MusicPlayerConfig) => void;
}

export const MusicPlayerBlockEditor: React.FC<MusicPlayerBlockEditorProps> = ({
  config,
  media,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeMusicPlayerConfig(config, media), [config, media]);
  const [editorTab, setEditorTab] = useState<'tracks' | 'radio' | 'backgrounds' | 'layout'>('tracks');
  const [picker, setPicker] = useState<{
    open: boolean;
    title: string;
    accept: MediaPickerKind;
    multiple: boolean;
    selectedUrls: string[];
    onPicked: (items: MediaItem[]) => void;
  } | null>(null);

  const audioMedia = useMemo(() => media.filter((m) => m.kind === 'audio'), [media]);
  const imageMedia = useMemo(
    () => media.filter((m) => m.kind === 'image' || m.kind === 'animated' || m.kind === 'vector'),
    [media]
  );

  const patchConfig = (patch: Partial<MusicPlayerConfig>) => {
    onChange({ ...cfg, ...patch });
  };

  const buildTrackFromMedia = (chosen: MediaItem | undefined, indexOffset: number): MusicPlayerTrack => {
    const ext = chosen ? (chosen.filename.split('.').pop() || 'WAV').toUpperCase() : 'MP3';
    return {
      id: `trk-${Date.now()}-${indexOffset}-${Math.random().toString(36).slice(2, 5)}`,
      mediaId: chosen?.id,
      title: chosen?.title || `Track ${cfg.tracks.length + indexOffset + 1}`,
      artist: chosen?.tags?.find((t) => t.startsWith('artist:'))?.slice(7) || 'Artist Name',
      album: chosen?.caption || 'Studio Album',
      audioUrl: chosen?.url || '/api/media/demo-audio',
      coverUrl: imageMedia[(cfg.tracks.length + indexOffset) % Math.max(1, imageMedia.length)]?.url || '',
      durationSec: chosen?.url.includes('demo-audio-2')
        ? 20
        : chosen?.url.includes('demo-audio-3')
          ? 18
          : 16,
      formatLabel: `${ext} 260 kbps`,
      genre: chosen?.category || 'Ambient',
      year: '2026',
      notes: chosen?.alt || '',
    };
  };

  const addTracksFromMediaItems = (items: MediaItem[]) => {
    const added = items.map((m, idx) => buildTrackFromMedia(m, idx));
    patchConfig({ tracks: [...cfg.tracks, ...added] });
  };

  const updateTrack = (id: string, patch: Partial<MusicPlayerTrack>) => {
    patchConfig({
      tracks: cfg.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const moveTrack = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= cfg.tracks.length) return;
    const next = [...cfg.tracks];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    patchConfig({ tracks: next });
  };

  const removeTrack = (id: string) => {
    patchConfig({ tracks: cfg.tracks.filter((t) => t.id !== id) });
  };

  const applySizePreset = (preset: MusicPlayerSizePreset) => {
    patchConfig({
      sizePreset: preset,
      widthPx: SIZE_PRESET_WIDTHS[preset],
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Music className="w-3.5 h-3.5 text-rose-500" />
            <span>Live Interactive Music Player Preview</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {cfg.widthPx}px · {cfg.mode === 'playlist' ? `${cfg.tracks.length} tracks` : 'Single Track'}
            {cfg.radio.enabled ? ' · Radio Ready' : ''}
          </span>
        </div>
        <MusicPlayerLive
          config={cfg}
          onWidthChange={(nextWidthPx) => patchConfig({ widthPx: nextWidthPx })}
        />
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(
          [
            { id: 'tracks', label: 'Tracks & Media Library', icon: ListMusic },
            { id: 'radio', label: 'Optional Radio Stream', icon: Radio },
            { id: 'backgrounds', label: '20 Backgrounds', icon: Disc3 },
            { id: 'layout', label: 'Size & Controls', icon: Sliders },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = editorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEditorTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {editorTab === 'tracks' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Playback Mode
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => patchConfig({ mode: 'playlist' })}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                    cfg.mode === 'playlist'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  Tracks List (Playlist)
                </button>
                <button
                  type="button"
                  onClick={() => patchConfig({ mode: 'single' })}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                    cfg.mode === 'single'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  Single Track
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Playlist Heading
              </label>
              <input
                type="text"
                value={cfg.playlistTitle}
                onChange={(e) => patchConfig({ playlistTitle: e.target.value })}
                placeholder="Songs"
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {audioMedia.length} audio file{audioMedia.length === 1 ? '' : 's'} in Media Library
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPicker({
                    open: true,
                    title: 'Select Audio Tracks from Media Library',
                    accept: 'audio',
                    multiple: true,
                    selectedUrls: [],
                    onPicked: (items) => addTracksFromMediaItems(items),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Add Tracks from Media Library</span>
              </button>
              <button
                type="button"
                onClick={() => patchConfig({ tracks: [...cfg.tracks, buildTrackFromMedia(audioMedia[0], 0)] })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Blank Track
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {cfg.tracks.map((track, idx) => (
              <div
                key={track.id}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Track #{idx + 1}
                    {cfg.mode === 'single' && idx > 0 ? ' (Hidden in Single Track mode)' : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveTrack(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move track ${track.title} up`}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTrack(idx, 1)}
                      disabled={idx === cfg.tracks.length - 1}
                      aria-label={`Move track ${track.title} down`}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTrack(track.id)}
                      aria-label={`Delete track ${track.title}`}
                      className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={track.title}
                    onChange={(e) => updateTrack(track.id, { title: e.target.value })}
                    placeholder="Track Name"
                    aria-label={`Track ${idx + 1} name`}
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={track.artist}
                    onChange={(e) => updateTrack(track.id, { artist: e.target.value })}
                    placeholder="Musician / Artist"
                    aria-label={`Track ${idx + 1} musician`}
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={track.album || ''}
                    onChange={(e) => updateTrack(track.id, { album: e.target.value })}
                    placeholder="Album"
                    aria-label={`Track ${idx + 1} album`}
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={track.audioUrl}
                      onChange={(e) => updateTrack(track.id, { audioUrl: e.target.value })}
                      placeholder="Audio file URL"
                      aria-label={`Track ${idx + 1} audio URL`}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPicker({
                          open: true,
                          title: `Choose Audio File for Track #${idx + 1}`,
                          accept: 'audio',
                          multiple: false,
                          selectedUrls: track.audioUrl ? [track.audioUrl] : [],
                          onPicked: (items) => {
                            if (items[0]) {
                              updateTrack(track.id, {
                                audioUrl: items[0].url,
                                mediaId: items[0].id,
                              });
                            }
                          },
                        })
                      }
                      aria-label={`Choose Track ${idx + 1} audio from Media Library`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 whitespace-nowrap cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> Audio
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={track.coverUrl || ''}
                      onChange={(e) => updateTrack(track.id, { coverUrl: e.target.value })}
                      placeholder="Cover artwork URL (optional)"
                      aria-label={`Track ${idx + 1} cover art URL`}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPicker({
                          open: true,
                          title: `Choose Cover Image for Track #${idx + 1}`,
                          accept: 'image',
                          multiple: false,
                          selectedUrls: track.coverUrl ? [track.coverUrl] : [],
                          onPicked: (items) => {
                            if (items[0]) updateTrack(track.id, { coverUrl: items[0].url });
                          },
                        })
                      }
                      aria-label={`Choose Track ${idx + 1} cover from Media Library`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 whitespace-nowrap cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> Cover
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={track.formatLabel || ''}
                    onChange={(e) => updateTrack(track.id, { formatLabel: e.target.value })}
                    placeholder="MP3 260 kbps"
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={track.genre || ''}
                    onChange={(e) => updateTrack(track.id, { genre: e.target.value })}
                    placeholder="Genre"
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={track.year || ''}
                    onChange={(e) => updateTrack(track.id, { year: e.target.value })}
                    placeholder="Year"
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={track.notes || ''}
                    onChange={(e) => updateTrack(track.id, { notes: e.target.value })}
                    placeholder="Music info / credits"
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editorTab === 'radio' && (
        <div className="space-y-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h5 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Optional Live Radio / Streaming URL
              </h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Play Icecast, SHOUTcast, HLS (.m3u8), HTTP audio streams, or link an RTMP broadcast.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.radio.enabled}
                onChange={(e) =>
                  patchConfig({ radio: { ...cfg.radio, enabled: e.target.checked } })
                }
                className="rounded border-slate-300"
              />
              <span>Enable Radio</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Radio Station Name
              </label>
              <input
                type="text"
                value={cfg.radio.stationName}
                onChange={(e) =>
                  patchConfig({ radio: { ...cfg.radio, stationName: e.target.value } })
                }
                placeholder="Verselio Ambient FM"
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Stream Protocol
              </label>
              <select
                value={cfg.radio.protocol}
                onChange={(e) =>
                  patchConfig({
                    radio: {
                      ...cfg.radio,
                      protocol: e.target.value as RadioStreamProtocol,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="icecast">Icecast (HTTP/HTTPS MP3, OGG, AAC, Opus)</option>
                <option value="shoutcast">SHOUTcast (HTTP/HTTPS ;stream.mp3)</option>
                <option value="hls">HLS Live Audio (.m3u8)</option>
                <option value="http-stream">Direct HTTP Audio Stream</option>
                <option value="rtmp">RTMP / RTMPS Stream (with optional HTTP/HLS fallback)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Radio Stream URL (Icecast, SHOUTcast, HLS, RTMP)
            </label>
            <input
              type="url"
              value={cfg.radio.streamUrl}
              onChange={(e) => {
                const rawUrl = e.target.value;
                const detected = detectStreamProtocol(rawUrl);
                patchConfig({
                  radio: {
                    ...cfg.radio,
                    streamUrl: rawUrl,
                    protocol: rawUrl.trim() ? detected : cfg.radio.protocol,
                  },
                });
              }}
              onBlur={(e) => {
                const safe = sanitizeStreamUrl(e.target.value);
                if (safe !== e.target.value) {
                  patchConfig({ radio: { ...cfg.radio, streamUrl: safe } });
                }
              }}
              placeholder="https://stream.example.org/radio.mp3 or rtmp://live.example.org/app/stream"
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          {cfg.radio.protocol === 'rtmp' && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5">
              <p className="text-[11px] text-amber-800 dark:text-amber-200">
                Modern HTML5 browsers cannot decode raw <code>rtmp://</code> directly. Provide an optional HTTP/Icecast/HLS relay URL below for in-browser playback while exposing the RTMP link for external players &amp; Cast.
              </p>
              <input
                type="url"
                value={cfg.radio.fallbackHttpUrl || ''}
                onChange={(e) =>
                  patchConfig({
                    radio: { ...cfg.radio, fallbackHttpUrl: e.target.value },
                  })
                }
                placeholder="Optional browser fallback URL (https://.../live.m3u8 or .mp3)"
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-950"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPicker({
                    open: true,
                    title: 'Choose Radio Station Cover Image',
                    accept: 'image',
                    multiple: false,
                    selectedUrls: cfg.radio.coverUrl ? [cfg.radio.coverUrl] : [],
                    onPicked: (items) => {
                      if (items[0]) {
                        patchConfig({ radio: { ...cfg.radio, coverUrl: items[0].url } });
                      }
                    },
                  })
                }
                aria-label="Choose radio station cover from Media Library"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                <span className="truncate">
                  {cfg.radio.coverUrl ? 'Change Station Cover' : 'Station Cover from Library'}
                </span>
              </button>
              {cfg.radio.coverUrl && (
                <button
                  type="button"
                  onClick={() => patchConfig({ radio: { ...cfg.radio, coverUrl: '' } })}
                  className="px-2 py-1.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 text-rose-500 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              type="text"
              value={cfg.radio.genre || ''}
              onChange={(e) =>
                patchConfig({ radio: { ...cfg.radio, genre: e.target.value } })
              }
              placeholder="Station Genre"
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={cfg.radio.bitrateLabel || ''}
              onChange={(e) =>
                patchConfig({ radio: { ...cfg.radio, bitrateLabel: e.target.value } })
              }
              placeholder="192 kbps · LIVE"
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <textarea
            rows={2}
            value={cfg.radio.description || ''}
            onChange={(e) =>
              patchConfig({ radio: { ...cfg.radio, description: e.target.value } })
            }
            placeholder="Radio station description & broadcast schedule..."
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      )}

      {editorTab === 'backgrounds' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {MUSIC_PLAYER_BACKGROUNDS.map((bg) => {
              const selected =
                cfg.backgroundPresetId === bg.id &&
                !cfg.customBackgroundUrl &&
                !cfg.customBackgroundColor;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() =>
                    patchConfig({
                      backgroundPresetId: bg.id,
                      accentColor: bg.accent,
                      customBackgroundUrl: '',
                      customBackgroundColor: '',
                    })
                  }
                  aria-label={`Select background ${bg.name}`}
                  aria-pressed={selected}
                  className={`group relative rounded-xl overflow-hidden text-left border transition-all cursor-pointer ${
                    selected
                      ? 'ring-2 ring-blue-500 border-blue-500 scale-[1.01]'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="h-12 w-full" style={{ background: bg.cssBackground }}>
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full m-2 shadow"
                      style={{ backgroundColor: bg.accent }}
                    />
                  </div>
                  <div className="px-2 py-1.5 bg-white dark:bg-slate-900">
                    <div className="text-[11px] font-semibold truncate text-slate-800 dark:text-slate-100">
                      {bg.name}
                    </div>
                    <div className="text-[10px] text-slate-400 capitalize">{bg.tone} tone</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={cfg.accentColor || '#f43f5e'}
                  onChange={(e) => patchConfig({ accentColor: e.target.value })}
                  aria-label="Music player accent color"
                  className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                />
                <input
                  type="text"
                  value={cfg.accentColor || '#f43f5e'}
                  onChange={(e) => patchConfig({ accentColor: e.target.value })}
                  className="flex-1 px-2 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Custom Background Image (Optional)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setPicker({
                      open: true,
                      title: 'Choose Music Player Background Image',
                      accept: 'image',
                      multiple: false,
                      selectedUrls: cfg.customBackgroundUrl ? [cfg.customBackgroundUrl] : [],
                      onPicked: (items) => {
                        if (items[0]) patchConfig({ customBackgroundUrl: items[0].url });
                      },
                    })
                  }
                  aria-label="Choose custom background image from Media Library"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span className="truncate">
                    {cfg.customBackgroundUrl ? 'Change Background Image' : 'Choose from Library'}
                  </span>
                </button>
                {cfg.customBackgroundUrl && (
                  <button
                    type="button"
                    onClick={() => patchConfig({ customBackgroundUrl: '' })}
                    className="px-2 py-1.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 text-rose-500 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Custom Solid Background (Optional)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={cfg.customBackgroundColor || ''}
                  onChange={(e) => patchConfig({ customBackgroundColor: e.target.value })}
                  placeholder="#141416 (empty = preset)"
                  className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                {cfg.customBackgroundColor && (
                  <button
                    type="button"
                    onClick={() => patchConfig({ customBackgroundColor: '' })}
                    className="px-2 py-1.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {editorTab === 'layout' && (
        <div className="space-y-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Responsive Size Preset
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(['compact', 'standard', 'wide', 'full'] as MusicPlayerSizePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applySizePreset(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border capitalize cursor-pointer ${
                    cfg.sizePreset === preset
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {preset} ({SIZE_PRESET_WIDTHS[preset]}px)
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                <span>Max Width (px)</span>
                <span className="tabular-nums">{cfg.widthPx}px</span>
              </label>
              <input
                type="range"
                min={300}
                max={1040}
                step={10}
                value={cfg.widthPx}
                onChange={(e) => patchConfig({ widthPx: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <label className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                <span>Default Volume</span>
                <span className="tabular-nums">{Math.round(cfg.defaultVolume * 100)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={cfg.defaultVolume}
                onChange={(e) => patchConfig({ defaultVolume: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Loop Mode
              </label>
              <select
                value={cfg.defaultLoopMode}
                onChange={(e) =>
                  patchConfig({ defaultLoopMode: e.target.value as MusicPlayerLoopMode })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="off">Loop Off</option>
                <option value="playlist">Loop Playlist</option>
                <option value="track">Loop Single Track</option>
              </select>
            </div>
            <div className="flex flex-col justify-end gap-1.5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.resizable}
                  onChange={(e) => patchConfig({ resizable: e.target.checked })}
                />
                <span>Allow visitor drag-resize</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.defaultShuffle}
                  onChange={(e) => patchConfig({ defaultShuffle: e.target.checked })}
                />
                <span>Start with random shuffle enabled</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.enableChromecast}
                  onChange={(e) => patchConfig({ enableChromecast: e.target.checked })}
                />
                <span>Show Chromecast / AirPlay Cast button</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.showTrackListByDefault}
                  onChange={(e) => patchConfig({ showTrackListByDefault: e.target.checked })}
                />
                <span>Open on Tracks List tab by default</span>
              </label>
            </div>
          </div>
        </div>
      )}
      {picker && (
        <MediaLibraryPickerModal
          open={picker.open}
          media={media}
          accept={picker.accept}
          multiple={picker.multiple}
          title={picker.title}
          selectedUrls={picker.selectedUrls}
          onClose={() => setPicker(null)}
          onSelect={(items) => picker.onPicked(items)}
        />
      )}
    </div>
  );
};
