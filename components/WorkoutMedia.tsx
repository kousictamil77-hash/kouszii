'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Dumbbell,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  X,
  Loader2,
  Film,
  Upload,
} from 'lucide-react';
import { resolveExerciseVideoPaths } from '@/lib/exerciseVideos';

interface WorkoutMediaProps {
  videoUrl?: string;
  imageUrl?: string;
  slug?: string;
  alt: string;
  className?: string;
  badgePosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  showBadge?: boolean;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  showOverlayControls?: boolean;
  interactivePlayer?: boolean;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function WorkoutMedia({
  videoUrl,
  imageUrl,
  slug,
  alt,
  className = 'w-full h-full object-cover',
  badgePosition = 'top-left',
  showBadge = true,
  isPlaying,
  onTogglePlay,
  showOverlayControls = true,
  interactivePlayer = true,
}: WorkoutMediaProps) {
  const isControlled = isPlaying !== undefined;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  const [playerActive, setPlayerActive] = useState<boolean>(Boolean(isControlled && isPlaying));
  const [localPlaying, setLocalPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [customBlobOrUrl, setCustomBlobOrUrl] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const resolved = resolveExerciseVideoPaths(slug, videoUrl);
  const activePrimaryUrl = customBlobOrUrl || resolved.primaryUrl;
  const activeSecondaryUrl = customBlobOrUrl ? undefined : resolved.secondaryUrl;

  const effectivePlaying = isControlled ? Boolean(isPlaying) : localPlaying;

  // Sync controlled playback (e.g., ActiveWorkoutSession timer)
  useEffect(() => {
    if (!isControlled) return;
    if (isPlaying) {
      setPlayerActive(true);
    }
  }, [isControlled, isPlaying]);

  // Sync play/pause element state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playerActive || videoError) return;

    if (effectivePlaying) {
      const p = video.play();
      if (p !== undefined) {
        p.catch(() => {
          setLocalPlaying(false);
        });
      }
    } else {
      video.pause();
    }
  }, [effectivePlaying, playerActive, videoError]);

  // Track browser fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Revoke object URL on unmount if created locally
  useEffect(() => {
    return () => {
      if (customBlobOrUrl && customBlobOrUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customBlobOrUrl);
      }
    };
  }, [customBlobOrUrl]);

  const handleStartVideo = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setVideoError(false);
      setUploadStatus(null);
      setIsBuffering(true);
      setPlayerActive(true);

      // Verify local/remote asset exists before mounting broken player if possible
      if (!activePrimaryUrl.startsWith('blob:') && activePrimaryUrl.startsWith('/')) {
        try {
          const check = await fetch(activePrimaryUrl, { method: 'HEAD' });
          if (!check.ok && activeSecondaryUrl) {
            const checkSecondary = await fetch(activeSecondaryUrl, { method: 'HEAD' });
            if (!checkSecondary.ok) {
              setIsBuffering(false);
              setVideoError(true);
              return;
            }
          } else if (!check.ok) {
            setIsBuffering(false);
            setVideoError(true);
            return;
          }
        } catch {
          // Allow <video> element to attempt loading on non-HEAD servers
        }
      }

      if (onTogglePlay && !effectivePlaying) {
        onTogglePlay();
      } else {
        setLocalPlaying(true);
      }
    },
    [activePrimaryUrl, activeSecondaryUrl, onTogglePlay, effectivePlaying]
  );

  const handleTogglePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onTogglePlay) {
      onTogglePlay();
      return;
    }
    setLocalPlaying((prev) => !prev);
  };

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setCurrentTime(0);
    if (onTogglePlay && !effectivePlaying) {
      onTogglePlay();
    } else {
      setLocalPlaying(true);
      video.play().catch(() => {});
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    const nextMuted = !isMuted;
    if (video) {
      video.muted = nextMuted;
    }
    setIsMuted(nextMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const nextTime = Number(e.target.value);
    if (videoRef.current && Number.isFinite(nextTime)) {
      videoRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const handleFullscreen = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const container = containerRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (container && typeof container.requestFullscreen === 'function') {
        await container.requestFullscreen();
        return;
      }
      if (video && typeof video.webkitEnterFullscreen === 'function') {
        video.webkitEnterFullscreen();
      }
    } catch {}
  };

  const handleClosePlayer = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    setLocalPlaying(false);
    setPlayerActive(false);
    setVideoError(false);
    setIsBuffering(false);
    setCurrentTime(0);
  };

  const handleAttachVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const blobUrl = URL.createObjectURL(file);
    setCustomBlobOrUrl(blobUrl);
    setVideoError(false);
    setPlayerActive(true);
    setLocalPlaying(true);
    setUploadStatus('Loaded local video preview');

    // Attempt persisting into public/videos/ if running locally
    if (slug) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('slug', slug);
        const res = await fetch('/api/exercises/video', { method: 'POST', body: fd });
        if (res.ok) {
          const json = await res.json();
          if (json?.url) {
            setCustomBlobOrUrl(`${json.url}?t=${Date.now()}`);
            setUploadStatus(`Saved to public${json.url}`);
          }
        }
      } catch {}
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  const badgePositionClass = {
    'top-left': 'top-3 left-3',
    'top-right': 'top-3 right-3',
    'bottom-left': 'bottom-3 left-3',
    'bottom-right': 'bottom-3 right-3',
  }[badgePosition];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none"
    >
      <input
        ref={uploadRef}
        type="file"
        accept="video/mp4,video/webm"
        onChange={handleAttachVideoFile}
        className="hidden"
      />

      {/* STATE 1: Video Active & Playing / Paused */}
      {playerActive && !videoError ? (
        <div className="relative z-20 w-full h-full bg-black flex items-center justify-center">
          <video
            ref={videoRef}
            poster={imageUrl}
            muted={isMuted}
            loop
            playsInline
            preload="metadata"
            onLoadStart={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => setIsBuffering(false)}
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur)) setDuration(dur);
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            onEnded={() => {
              if (!isControlled) setLocalPlaying(false);
            }}
            onError={() => {
              setIsBuffering(false);
              setVideoError(true);
            }}
            className={`w-full h-full ${isFullscreen ? 'object-contain' : 'object-cover'}`}
          >
            <source src={activePrimaryUrl} />
            {activeSecondaryUrl && <source src={activeSecondaryUrl} />}
          </video>

          {/* Loading Spinner */}
          {isBuffering && (
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2 z-20 pointer-events-none">
              <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
              <span className="text-[11px] font-semibold text-slate-200">
                Loading demonstration...
              </span>
            </div>
          )}

          {/* Top Bar: Exercise Name + Return to Photo */}
          <div className="absolute top-0 inset-x-0 p-2.5 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between gap-2 z-20">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-xs font-bold text-white truncate drop-shadow">
                {alt}
              </span>
            </div>

            {!isControlled && (
              <button
                type="button"
                onClick={handleClosePlayer}
                className="p-1.5 rounded-full bg-slate-900/85 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700/80 transition-colors"
                title="Return to exercise photo"
                aria-label="Return to exercise photo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Bottom Controls Bar: Progress + Play/Pause + Replay + Mute + Duration + Fullscreen */}
          {showOverlayControls && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-0 inset-x-0 p-2.5 pt-6 bg-gradient-to-t from-black/95 via-black/75 to-transparent space-y-1.5 z-20"
            >
              {/* Seekable Progress Bar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1 h-1.5 bg-[#34415E]/80 rounded-full overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration || 1}
                    step={0.1}
                    value={currentTime}
                    onChange={handleSeek}
                    aria-label="Seek video progress"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-300 shrink-0">
                  {formatSeconds(currentTime)} / {formatSeconds(duration)}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePlayPause}
                    className="btn-neon-primary px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1"
                    title={effectivePlaying ? 'Pause' : 'Play'}
                  >
                    {effectivePlaying ? (
                      <>
                        <Pause className="w-3 h-3 fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                    title="Replay demonstration"
                    aria-label="Replay video"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                    title={isMuted ? 'Unmute' : 'Mute'}
                    aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {uploadStatus && (
                    <span className="text-[10px] text-emerald-300 hidden sm:inline">
                      {uploadStatus}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                    title={isFullscreen ? 'Exit Fullscreen' : 'Watch Fullscreen'}
                    aria-label={isFullscreen ? 'Exit Fullscreen' : 'Watch Fullscreen'}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* STATE 2: Static Existing Exercise Photo + PLAY Button (or Clean Missing-Video Placeholder) */
        <>
          {imageUrl && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={alt}
              onError={() => setImgError(true)}
              className={className}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-tr from-slate-900 via-slate-800 to-emerald-950/40 text-slate-500">
              <Dumbbell className="w-10 h-10 text-emerald-500/40 mb-1" />
              <span className="text-[11px] font-semibold text-slate-400">{alt}</span>
            </div>
          )}

          {/* Missing-Video Placeholder Overlay (retains existing exercise photo, never shows broken player) */}
          {videoError && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm p-4 flex flex-col items-center justify-center text-center gap-2 z-20"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center">
                <Film className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 max-w-xs">
                <p className="text-xs font-bold text-white">
                  Demo Video Not Added Yet
                </p>
                <p className="text-[10px] text-slate-300 leading-snug">
                  Add <code className="text-emerald-300">public/videos/{resolved.expectedFileName}</code> or attach an MP4/WebM file.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => uploadRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-dark-bg text-[11px] font-extrabold flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>Load MP4/WebM</span>
                </button>
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700"
                >
                  Back to Photo
                </button>
              </div>
            </div>
          )}

          {/* Interactive PLAY Button on Existing Exercise Photo */}
          {interactivePlayer && !videoError && (
            <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
              <button
                type="button"
                onClick={handleStartVideo}
                aria-label={`Play ${alt} exercise demonstration`}
                className="pointer-events-auto group/play flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#101629]/80 hover:bg-gradient-to-r hover:from-[#06D6C7] hover:to-[#8B5CF6] text-[#F8FAFC] border border-[#06D6C7]/70 backdrop-blur-md shadow-glow-neon transition-all duration-200 hover:scale-110 active:scale-95"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#06D6C7] to-[#8B5CF6] text-white flex items-center justify-center shadow-sm">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </span>
                <span className="text-xs font-extrabold tracking-wide pr-1">PLAY</span>
              </button>
            </div>
          )}

          {showBadge && !videoError && !isControlled && (
            <div
              className={`absolute ${badgePositionClass} pointer-events-none z-10 hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/75 backdrop-blur-md border border-slate-700/70 text-[10px] font-semibold text-slate-300`}
            >
              <Film className="w-3 h-3 text-emerald-400" />
              <span>Demo</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
