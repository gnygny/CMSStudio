import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Subtitles,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type { SiteSettings } from '../types/cms';

interface PlyrMediaPlayerProps {
  src: string;
  mediaType: 'audio' | 'video';
  title?: string;
  config?: SiteSettings['plyrConfig'];
}

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PlyrMediaPlayer: React.FC<PlyrMediaPlayerProps> = ({
  src,
  mediaType,
  title,
  config,
}) => {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(Boolean(config?.autoplayMuted));
  const [volume, setVolume] = useState(0.9);
  const [speed, setSpeed] = useState(config?.defaultSpeed || 1);
  const [captionsOn, setCaptionsOn] = useState(Boolean(config?.captionsDefault));

  const togglePlay = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const handleSeek = (val: number) => {
    const el = mediaRef.current;
    if (!el) return;
    el.currentTime = val;
    setCurrentTime(val);
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(next);
    if (mediaRef.current) mediaRef.current.playbackRate = next;
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (mediaRef.current) mediaRef.current.muted = next;
  };

  const handleFullscreen = () => {
    if (mediaType === 'video' && mediaRef.current && mediaRef.current.requestFullscreen) {
      mediaRef.current.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 overflow-hidden">
      {mediaType === 'video' ? (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={src}
          playsInline
          muted={muted}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setPlaying(false)}
          className="w-full max-h-72 bg-black object-contain"
        />
      ) : (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={src}
          muted={muted}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setPlaying(false)}
        />
      )}

      <div className="px-4 py-3 space-y-2">
        {title && (
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-medium truncate">{title}</span>
            <span className="font-mono text-[11px] text-slate-400">
              Plyr HTML5 · {config?.version || '3.7.8'}
            </span>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause media' : 'Play media'}
            className="w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <span className="font-mono text-xs tabular-nums text-slate-300 shrink-0">
            {fmtTime(currentTime)}
          </span>

          <input
            type="range"
            aria-label="Seek timeline"
            min={0}
            max={duration || 100}
            step={0.05}
            value={currentTime}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="verselio-range w-full h-1.5 cursor-pointer"
          />

          <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
            {fmtTime(duration)}
          </span>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label="Playback speed"
            className="px-2 py-1 text-xs font-mono rounded bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => setCaptionsOn((v) => !v)}
            aria-label="Toggle captions"
            className={`p-1.5 rounded cursor-pointer ${
              captionsOn ? 'bg-blue-600/30 text-blue-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Subtitles className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
              if (mediaRef.current) {
                mediaRef.current.volume = v;
                mediaRef.current.muted = v === 0;
              }
            }}
            className="verselio-range w-14 h-1.5 hidden sm:block cursor-pointer"
          />

          {mediaType === 'video' && (
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen video"
              className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {captionsOn && (
          <div className="text-[11px] text-slate-400 text-center pt-1">
            Captions ready (HTML5 native WebVTT track mode enabled)
          </div>
        )}
      </div>
    </div>
  );
};

export interface LightboxSlide {
  url: string;
  title: string;
  kind?: 'image' | 'video';
  posterUrl?: string;
  caption?: string;
  alt?: string;
}

interface CoreLightboxGalleryProps {
  slides: LightboxSlide[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
  config?: SiteSettings['lightboxConfig'];
}

export const CoreLightboxGallery: React.FC<CoreLightboxGalleryProps> = ({
  slides,
  initialIndex,
  open,
  onClose,
  config,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [slideshow, setSlideshow] = useState(false);

  useEffect(() => {
    setIndex(initialIndex);
    setZoom(1);
    setSlideshow(false);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open || !config?.keyboardNav) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % slides.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + slides.length) % slides.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, slides.length, onClose, config?.keyboardNav]);

  useEffect(() => {
    if (!open || !slideshow || slides.length < 2) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, config?.slideshowIntervalMs || 4000);
    return () => clearInterval(timer);
  }, [open, slideshow, slides.length, config?.slideshowIntervalMs]);

  if (!open || slides.length === 0) return null;
  const current = slides[index] || slides[0];
  const isVideoSlide = current.kind === 'video';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Core Lightbox Gallery"
      className="fixed inset-0 z-50 bg-slate-950/92 flex flex-col justify-between p-4 sm:p-6 text-white"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm font-medium flex items-center gap-2">
          <span className="font-mono tabular-nums text-slate-400">
            {index + 1} / {slides.length}
          </span>
          {isVideoSlide && (
            <span className="px-1.5 py-0.5 rounded bg-blue-600/80 text-[10px] font-mono uppercase tracking-wider">
              Video
            </span>
          )}
          <span>{current.title}</span>
        </div>
        <div className="flex items-center gap-2">
          {config?.enableSlideshow !== false && slides.length > 1 && (
            <button
              type="button"
              onClick={() => setSlideshow((s) => !s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                slideshow ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {slideshow ? 'Stop Slideshow' : 'Slideshow'}
            </button>
          )}
          {config?.enableZoom !== false && !isVideoSlide && (
            <>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
                className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={onClose}
            className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center overflow-hidden my-4">
        {slides.length > 1 && (
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
            className="absolute left-2 z-10 p-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {isVideoSlide ? (
          <video
            key={current.url}
            src={current.url}
            poster={current.posterUrl}
            controls
            autoPlay
            playsInline
            className="max-h-[70vh] max-w-[85vw] rounded-lg bg-black shadow-2xl"
          />
        ) : (
          <img
            src={current.url}
            alt={current.alt || current.title}
            referrerPolicy="no-referrer"
            style={{ transform: `scale(${zoom})` }}
            className="max-h-[70vh] max-w-[85vw] object-contain rounded-lg transition-transform duration-200"
          />
        )}

        {slides.length > 1 && (
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setIndex((i) => (i + 1) % slides.length)}
            className="absolute right-2 z-10 p-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-3">
        {config?.showCaptions !== false && current.caption && (
          <p className="text-center text-sm text-slate-300">{current.caption}</p>
        )}
        {config?.showThumbnails !== false && slides.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
            {slides.map((sl, i) => (
              <button
                key={`${sl.url}-${i}`}
                type="button"
                aria-label={`View slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`relative w-14 h-10 rounded overflow-hidden border-2 shrink-0 cursor-pointer bg-slate-900 ${
                  i === index ? 'border-blue-500' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                {sl.kind === 'video' ? (
                  sl.posterUrl ? (
                    <>
                      <img src={sl.posterUrl} alt={sl.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-950/40">
                        <Play className="w-3.5 h-3.5 text-white fill-white" />
                      </span>
                    </>
                  ) : (
                    <span className="w-full h-full flex items-center justify-center bg-slate-800 text-white">
                      <Play className="w-4 h-4 fill-white" />
                    </span>
                  )
                ) : (
                  <img src={sl.url} alt={sl.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
