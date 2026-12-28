'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Sun,
  Sunset,
  Film,
  WifiOff,
  Loader2,
} from 'lucide-react';
import {
  getDoaZikirByGroup,
  getGroupLabel,
  resolveRecommendedDoaZikirGroup,
} from '@/lib/doa-zikir-data';
import { resolveWallpaperSequence, type TvThemeConfig } from '@/lib/tv-themes';
import type {
  DoaZikirGroup,
  MosqueSettings,
  PrayerName,
  TvDoaVideoVoice,
} from '@/lib/types';

const PRAYER_LIST: PrayerName[] = ['Imsak', 'Subuh', 'Syuruq', 'Zuhur', 'Asar', 'Magrib', 'Isya'];

const AMBIENT_MOTES = [
  { left: '12%', top: '76%', size: 6, dur: '14s', delay: '0s' },
  { left: '26%', top: '64%', size: 4, dur: '11s', delay: '2s' },
  { left: '42%', top: '82%', size: 7, dur: '16s', delay: '1s' },
  { left: '58%', top: '70%', size: 5, dur: '13s', delay: '3.5s' },
  { left: '74%', top: '78%', size: 6, dur: '15s', delay: '0.5s' },
  { left: '86%', top: '62%', size: 4, dur: '12s', delay: '4s' },
];

export interface TvDoaVideoStageProps {
  mosqueSettings: MosqueSettings;
  theme: TvThemeConfig;
  clockStr: string;
  gregorianLabel: string;
  hijriLabel: string;
  hoursWib: number;
  todaySchedule: Record<PrayerName, string>;
  nextPrayerName: PrayerName;
  nextPrayerTime: string;
  nextRemainingFormatted: string;
  isOnline: boolean;
  mode: 'fullscreen_video' | 'integrated';
  initialIndex?: number;
  pausedByPrayer?: boolean;
  onSceneAdvance?: (nextIndex: number) => void;
  onCompleteSingleScene?: () => void;
}

export function TvDoaVideoStage({
  mosqueSettings,
  theme,
  clockStr,
  gregorianLabel,
  hijriLabel,
  hoursWib,
  todaySchedule,
  nextPrayerName,
  nextPrayerTime,
  nextRemainingFormatted,
  isOnline,
  mode,
  initialIndex = 0,
  pausedByPrayer = false,
  onSceneAdvance,
  onCompleteSingleScene,
}: TvDoaVideoStageProps) {
  const categorySetting = mosqueSettings.tvDoaVideoCategory || 'auto';
  const activeGroup: DoaZikirGroup = useMemo(() => {
    if (categorySetting === 'auto') {
      return resolveRecommendedDoaZikirGroup(hoursWib);
    }
    return categorySetting;
  }, [categorySetting, hoursWib]);

  const items = useMemo(() => getDoaZikirByGroup(activeGroup), [activeGroup]);
  const wallSequence = useMemo(
    () =>
      resolveWallpaperSequence(
        mosqueSettings.tvWallpaperMode === 'none' ? 'slide' : mosqueSettings.tvWallpaperMode || 'slide',
        mosqueSettings.tvCustomWallpapers,
        mosqueSettings.tvCustomWallpaperActiveId
      ),
    [
      mosqueSettings.tvWallpaperMode,
      mosqueSettings.tvCustomWallpapers,
      mosqueSettings.tvCustomWallpaperActiveId,
    ]
  );

  const voice: TvDoaVideoVoice = mosqueSettings.tvDoaVideoVoice || 'Charon';
  const autoPlayEnabled = mosqueSettings.tvDoaVideoAutoPlay !== false;
  const showLatin = mosqueSettings.tvDoaVideoShowLatin !== false;
  const minDurationSec = Math.max(
    10,
    Math.min(120, Number(mosqueSettings.tvDoaVideoDurationSec) || 22)
  );

  const [itemIndex, setItemIndex] = useState(initialIndex % Math.max(1, items.length));
  const [isPaused, setIsPaused] = useState(false);
  const [userMuted, setUserMuted] = useState<boolean | null>(null);
  const isMuted = userMuted !== null ? userMuted : !autoPlayEnabled;
  const [progress, setProgress] = useState(0);
  const [audioStatus, setAudioStatus] = useState<
    'idle' | 'loading' | 'playing' | 'blocked' | 'error' | 'ended'
  >('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [useDeviceFallback, setUseDeviceFallback] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const progressTimerRef = useRef<number | null>(null);
  const sceneStartMsRef = useRef<number>(0);
  const advancingRef = useRef(false);
  const isUnmountedRef = useRef(false);
  const onCompleteSingleRef = useRef(onCompleteSingleScene);
  const onSceneAdvanceRef = useRef(onSceneAdvance);

  useEffect(() => {
    onCompleteSingleRef.current = onCompleteSingleScene;
    onSceneAdvanceRef.current = onSceneAdvance;
  }, [onCompleteSingleScene, onSceneAdvance]);

  const safeIndex = itemIndex % Math.max(1, items.length);
  const currentItem = items[safeIndex];
  const currentWall =
    wallSequence.length > 0 ? wallSequence[safeIndex % wallSequence.length] : null;

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const clearProgressTimer = useCallback(() => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  const advanceToNext = useCallback(() => {
    if (advancingRef.current || isUnmountedRef.current) return;
    advancingRef.current = true;
    stopAudio();
    clearProgressTimer();
    setProgress(0);
    setAudioStatus('idle');
    setStatusMessage(null);

    if (mode === 'integrated' && onCompleteSingleRef.current) {
      onCompleteSingleRef.current();
      window.setTimeout(() => {
        advancingRef.current = false;
      }, 250);
      return;
    }

    const next = (safeIndex + 1) % Math.max(1, items.length);
    setItemIndex(next);
    onSceneAdvanceRef.current?.(next);
    window.setTimeout(() => {
      advancingRef.current = false;
    }, 250);
  }, [clearProgressTimer, items.length, mode, safeIndex, stopAudio]);

  const fetchAudioUrl = useCallback(
    async (text: string, targetVoice: TvDoaVideoVoice): Promise<string> => {
      const key = `${targetVoice}:${text}`;
      const cached = audioCacheRef.current.get(key);
      if (cached) return cached;

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: targetVoice, mode: 'arabic' }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Audio server tidak tersedia.');
      }
      const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      if (audioCacheRef.current.size >= 30) {
        const firstKey = audioCacheRef.current.keys().next().value;
        if (firstKey) audioCacheRef.current.delete(firstKey);
      }
      audioCacheRef.current.set(key, dataUrl);
      return dataUrl;
    },
    []
  );

  const playCurrentViaDeviceSpeech = useCallback(() => {
    if (!currentItem || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioStatus('error');
      setStatusMessage('Perangkat tidak mendukung suara bawaan.');
      return;
    }
    stopAudio();
    const utt = new SpeechSynthesisUtterance(currentItem.arabic);
    utt.lang = 'ar-SA';
    utt.rate = 0.82;
    utt.pitch = 0.95;
    utt.onstart = () => {
      if (!isUnmountedRef.current) {
        setAudioStatus('playing');
        setStatusMessage('Suara Perangkat (ar-SA)');
      }
    };
    utt.onend = () => {
      if (!isUnmountedRef.current) {
        setAudioStatus('ended');
        const elapsedSec = (Date.now() - sceneStartMsRef.current) / 1000;
        if (elapsedSec >= minDurationSec - 1) {
          advanceToNext();
        }
      }
    };
    utt.onerror = () => {
      if (!isUnmountedRef.current) {
        setAudioStatus('error');
        setStatusMessage('Suara Arab perangkat tidak tersedia.');
      }
    };
    window.speechSynthesis.speak(utt);
  }, [advanceToNext, currentItem, minDurationSec, stopAudio]);

  const startCurrentAudio = useCallback(async () => {
    if (!currentItem || isMuted || isPaused || pausedByPrayer) return;
    stopAudio();
    setStatusMessage(null);

    if (useDeviceFallback) {
      playCurrentViaDeviceSpeech();
      return;
    }

    setAudioStatus('loading');
    try {
      const dataUrl = await fetchAudioUrl(currentItem.arabic, voice);
      if (isUnmountedRef.current || isPaused || isMuted || pausedByPrayer) return;

      const audio = new Audio(dataUrl);
      audioRef.current = audio;

      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
        }
      };

      audio.onended = () => {
        if (isUnmountedRef.current) return;
        setProgress(100);
        setAudioStatus('ended');
        window.setTimeout(() => {
          advanceToNext();
        }, 1200);
      };

      audio.onerror = () => {
        if (isUnmountedRef.current) return;
        setAudioStatus('error');
        setStatusMessage('Format audio tidak dapat diputar.');
      };

      try {
        await audio.play();
        if (!isUnmountedRef.current) {
          setAudioStatus('playing');
          setStatusMessage(null);
        }
      } catch (playErr) {
        const isNotAllowed =
          playErr instanceof Error &&
          (playErr.name === 'NotAllowedError' || /not allowed|user gesture/i.test(playErr.message));
        if (!isUnmountedRef.current) {
          if (isNotAllowed) {
            setAudioStatus('blocked');
            setStatusMessage('Klik Aktifkan Suara agar Qari berbunyi otomatis.');
          } else {
            setAudioStatus('error');
            setStatusMessage('Pemutaran audio gagal dimulai.');
          }
        }
      }

      // Prefetch the next scene seamlessly in the background
      const nextItem = items[(safeIndex + 1) % items.length];
      if (nextItem && nextItem.id !== currentItem.id) {
        fetchAudioUrl(nextItem.arabic, voice).catch(() => {
          // Silent prefetch failure; handled if/when next scene plays
        });
      }
    } catch (err) {
      if (!isUnmountedRef.current) {
        setAudioStatus('error');
        setStatusMessage(
          err instanceof Error
            ? err.message
            : 'Audio server belum tersedia — menampilkan mode teks.'
        );
      }
    }
  }, [
    advanceToNext,
    currentItem,
    fetchAudioUrl,
    isMuted,
    isPaused,
    items,
    pausedByPrayer,
    playCurrentViaDeviceSpeech,
    safeIndex,
    stopAudio,
    useDeviceFallback,
    voice,
  ]);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      stopAudio();
      clearProgressTimer();
    };
  }, [clearProgressTimer, stopAudio]);

  // Pause immediately when Azan/Iqomah/Salat screen takes over
  useEffect(() => {
    if (pausedByPrayer) {
      stopAudio();
      clearProgressTimer();
    }
  }, [clearProgressTimer, pausedByPrayer, stopAudio]);

  // Trigger audio + fallback progress timer per scene
  useEffect(() => {
    if (!currentItem || pausedByPrayer || isPaused) {
      stopAudio();
      clearProgressTimer();
      return;
    }

    sceneStartMsRef.current = Date.now();
    let kickoffTimer: number | null = null;
    if (!isMuted) {
      kickoffTimer = window.setTimeout(() => {
        if (!isUnmountedRef.current) {
          void startCurrentAudio();
        }
      }, 0);
    }

    clearProgressTimer();
    progressTimerRef.current = window.setInterval(() => {
      if (isPaused || pausedByPrayer) return;
      if (audioRef.current && !audioRef.current.paused && !audioRef.current.ended) {
        return;
      }
      const elapsedSec = (Date.now() - sceneStartMsRef.current) / 1000;
      const pct = Math.min(100, (elapsedSec / minDurationSec) * 100);
      setProgress(pct);
      if (elapsedSec >= minDurationSec) {
        advanceToNext();
      }
    }, 250);

    return () => {
      if (kickoffTimer !== null) window.clearTimeout(kickoffTimer);
      stopAudio();
      clearProgressTimer();
    };
    // Intentionally scoped to scene identity & play controls
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentItem?.id, voice, isMuted, isPaused, pausedByPrayer, minDurationSec, useDeviceFallback]);

  const effectiveAudioStatus = pausedByPrayer ? 'idle' : audioStatus;

  function handleUnlockOrToggleMute() {
    if (effectiveAudioStatus === 'blocked') {
      setUserMuted(false);
      void startCurrentAudio();
      return;
    }
    if (isMuted) {
      setUserMuted(false);
    } else {
      setUserMuted(true);
      stopAudio();
      setAudioStatus('idle');
    }
  }

  function handleTogglePause() {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        stopAudio();
        clearProgressTimer();
      }
      return next;
    });
  }

  const arabicLen = currentItem?.arabic?.length || 0;
  const arabicSizeClass =
    arabicLen > 280
      ? 'text-2xl md:text-3xl lg:text-4xl xl:text-[2.65rem] leading-[2.05]'
      : arabicLen > 140
        ? 'text-3xl md:text-4xl lg:text-5xl xl:text-[3.3rem] leading-[2.0]'
        : 'text-4xl md:text-5xl lg:text-6xl xl:text-[4.1rem] leading-[1.9]';

  const CategoryIcon = activeGroup === 'pagi' ? Sun : activeGroup === 'petang' ? Sunset : Sparkles;

  return (
    <div
      className="relative h-screen w-screen overflow-hidden select-none flex flex-col justify-between p-5 lg:p-7 xl:p-8"
      style={{ background: theme.bgStyle, color: theme.textPrimary }}
      data-testid="tv-video-doa-stage"
      data-theme={theme.id}
      data-group={activeGroup}
      data-voice={voice}
      data-audio-status={effectiveAudioStatus}
      data-video-mode={mode}
    >
      {/* Slow Ken Burns Video Background */}
      <AnimatePresence mode="sync">
        {currentWall && (
          <motion.div
            key={`${currentWall.id}-${safeIndex % 2}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: theme.isLight ? 0.42 : 0.68 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.8, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div
              className={`h-full w-full bg-cover bg-center ${
                safeIndex % 2 === 0 ? 'animate-ken-burns-a' : 'animate-ken-burns-b'
              }`}
              style={{ backgroundImage: `url("${currentWall.imageUrl}")` }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Atmospheric Film Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: theme.isLight
            ? 'radial-gradient(circle at 50% 44%, rgba(250,248,242,0.52) 0%, rgba(244,238,225,0.88) 78%, rgba(235,227,207,0.96) 100%)'
            : 'radial-gradient(circle at 50% 44%, rgba(4,16,18,0.34) 0%, rgba(3,12,15,0.72) 68%, rgba(2,8,10,0.92) 100%)',
        }}
      />

      {/* Subtle Islamic Lattice + Floating Golden Light Motes */}
      <div
        className={`pointer-events-none absolute inset-0 islamic-lattice ${
          theme.isLight ? 'opacity-15' : 'opacity-25'
        }`}
      />
      {!theme.isLight && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {AMBIENT_MOTES.map((m, idx) => (
            <span
              key={idx}
              className="animate-tv-mote absolute rounded-full bg-[#FDE68A]/70 blur-[1px]"
              style={{
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                ['--mote-dur' as string]: m.dur,
                animationDelay: m.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* TOP BROADCAST HEADER */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div
          className="flex items-center gap-3 rounded-2xl px-4 py-2.5 backdrop-blur-md"
          style={{
            background: theme.panelBg,
            border: `1px solid ${theme.panelBorder}`,
          }}
        >
          <img
            src="/images/mosque-logo.jpg"
            alt="Logo Masjid Nurul Hidayah"
            referrerPolicy="no-referrer"
            className="h-11 w-11 rounded-xl object-cover shrink-0"
            style={{ boxShadow: `0 0 0 1.5px ${theme.logoRing}` }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1
                className="font-display text-lg lg:text-2xl font-bold leading-tight truncate"
                style={{ color: theme.textPrimary }}
              >
                {mosqueSettings.mosqueName}
              </h1>
              <span
                className="hidden sm:inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  background: theme.isLight ? 'rgba(6,78,59,0.12)' : 'rgba(226,194,95,0.18)',
                  color: theme.accent,
                }}
              >
                <Film className="h-3 w-3" aria-hidden="true" />
                Video {getGroupLabel(activeGroup)}
              </span>
            </div>
            <p className="text-xs lg:text-sm truncate" style={{ color: theme.textSecondary }}>
              {gregorianLabel} · <span style={{ color: theme.accent }}>{hijriLabel}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Compact Video Audio Control Pill */}
          <div
            className="hidden md:flex items-center gap-2 rounded-2xl px-3 py-2 backdrop-blur-md"
            style={{
              background: theme.panelBg,
              border: `1px solid ${theme.panelBorder}`,
            }}
          >
            {effectiveAudioStatus === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" style={{ color: theme.accent }} aria-hidden="true" />
            ) : effectiveAudioStatus === 'playing' ? (
              <div className="flex items-end gap-[2px] h-4 w-5" aria-label="Audio sedang berputar">
                <span className="animate-tv-eq-bar w-1 h-4 rounded-sm" style={{ background: theme.accent, ['--eq-dur' as string]: '0.65s' }} />
                <span className="animate-tv-eq-bar w-1 h-3 rounded-sm" style={{ background: theme.accent, ['--eq-dur' as string]: '0.9s', animationDelay: '0.15s' }} />
                <span className="animate-tv-eq-bar w-1 h-4 rounded-sm" style={{ background: theme.accent, ['--eq-dur' as string]: '0.75s', animationDelay: '0.3s' }} />
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleUnlockOrToggleMute}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition hover:opacity-90"
              style={{
                background:
                  effectiveAudioStatus === 'blocked'
                    ? theme.accent
                    : theme.isLight
                      ? 'rgba(15,23,42,0.08)'
                      : 'rgba(255,255,255,0.12)',
                color: effectiveAudioStatus === 'blocked' ? '#04241D' : theme.textPrimary,
              }}
              aria-label={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
            >
              {isMuted || effectiveAudioStatus === 'blocked' ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {effectiveAudioStatus === 'blocked'
                  ? `Aktifkan Suara (${voice})`
                  : isMuted
                    ? 'Suara Mati'
                    : voice}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTogglePause}
              className="rounded-lg p-1.5 transition hover:opacity-80"
              style={{ color: theme.textSecondary }}
              aria-label={isPaused ? 'Lanjutkan video' : 'Jeda video'}
              title={isPaused ? 'Lanjutkan' : 'Jeda'}
            >
              {isPaused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={advanceToNext}
              className="rounded-lg p-1.5 transition hover:opacity-80"
              style={{ color: theme.textSecondary }}
              aria-label="Bacaan berikutnya"
              title="Berikutnya"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            className="rounded-2xl px-4 py-2 text-right backdrop-blur-md"
            style={{
              background: theme.panelBg,
              border: `1px solid ${theme.panelBorder}`,
            }}
          >
            <div
              className="font-mono text-2xl lg:text-4xl font-bold leading-none tabular-nums"
              style={{ color: theme.textPrimary }}
            >
              {clockStr}
            </div>
            <div className="mt-1 text-[11px] lg:text-xs font-semibold tabular-nums" style={{ color: theme.accent }}>
              {nextPrayerName} {nextPrayerTime} · -{nextRemainingFormatted}
              {!isOnline && (
                <span className="ml-1.5 inline-flex items-center gap-0.5 text-amber-400">
                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* CENTER CINEMATIC DOA / ZIKIR STAGE */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-3 lg:px-12 py-3 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {currentItem && (
            <motion.div
              key={`${activeGroup}-${currentItem.id}`}
              initial={{ opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 1.01 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-6xl mx-auto flex flex-col items-center text-center gap-3.5 lg:gap-5"
            >
              {/* Scene Meta Line */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs lg:text-base font-semibold">
                <span
                  className="inline-flex items-center gap-1.5"
                  style={{ color: theme.accent }}
                >
                  <CategoryIcon className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
                  <span>{getGroupLabel(activeGroup)}</span>
                </span>
                <span style={{ color: theme.textMuted }} aria-hidden="true">
                  ·
                </span>
                <span style={{ color: theme.textPrimary }}>{currentItem.title}</span>
                <span style={{ color: theme.textMuted }} aria-hidden="true">
                  ·
                </span>
                <span className="font-mono" style={{ color: theme.accentSoft }}>
                  Dibaca {currentItem.repeatCount}×
                </span>
                <span className="font-mono text-xs opacity-75" style={{ color: theme.textMuted }}>
                  ({String(safeIndex + 1).padStart(2, '0')}/{String(items.length).padStart(2, '0')})
                </span>
              </div>

              {/* Hero Glowing Arabic Calligraphy */}
              <div className="w-full px-2 py-1">
                <p
                  className={`font-arabic ${arabicSizeClass} tracking-normal`}
                  style={{
                    color: theme.textPrimary,
                    textShadow: theme.isLight
                      ? '0 1px 2px rgba(0,0,0,0.06)'
                      : '0 4px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(226, 194, 95, 0.2)',
                  }}
                  dir="rtl"
                >
                  {currentItem.arabic}
                </p>
              </div>

              {/* Subtitle Card (Latin + Indonesian Translation) */}
              <div
                className="w-full max-w-5xl rounded-2xl px-6 py-3 lg:px-8 lg:py-3.5 backdrop-blur-md space-y-1.5"
                style={{
                  background: theme.isLight ? 'rgba(255,255,255,0.82)' : 'rgba(2, 16, 20, 0.64)',
                  border: `1px solid ${theme.panelBorder}`,
                }}
              >
                {showLatin && currentItem.latin && (
                  <p
                    className={`${arabicLen > 280 ? 'text-xs lg:text-sm' : 'text-xs sm:text-sm lg:text-base'} italic leading-relaxed line-clamp-2`}
                    style={{ color: theme.accentSoft }}
                  >
                    {currentItem.latin}
                  </p>
                )}
                <p
                  className={`${arabicLen > 280 ? 'text-xs sm:text-sm lg:text-[15px]' : 'text-sm sm:text-base lg:text-lg'} leading-relaxed line-clamp-4`}
                  style={{ color: theme.textPrimary }}
                >
                  &ldquo;{currentItem.translation}&rdquo;
                </p>
              </div>

              {/* Source & Honest Audio Status Line */}
              <div
                className="flex flex-wrap items-center justify-center gap-3 text-xs lg:text-sm"
                style={{ color: theme.textMuted }}
              >
                <span className="font-semibold" style={{ color: theme.accent }}>
                  {currentItem.source}
                </span>
                {statusMessage && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{statusMessage}</span>
                  </>
                )}
                {effectiveAudioStatus === 'error' && !useDeviceFallback && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseDeviceFallback(true);
                      setUserMuted(false);
                    }}
                    className="underline font-semibold hover:opacity-80"
                    style={{ color: theme.accent }}
                  >
                    Gunakan Suara Perangkat
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* BOTTOM VIDEO PROGRESS + COMPACT 7-PRAYER BAR */}
      <footer className="relative z-10 space-y-2.5">
        {/* Video Progress Track */}
        <div
          className="h-1.5 w-full rounded-full overflow-hidden"
          style={{ background: theme.isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.16)' }}
          aria-label="Progres video bacaan"
        >
          <div
            className="h-full rounded-full transition-[width] duration-200 ease-linear"
            style={{
              width: `${Math.max(2, Math.min(100, progress))}%`,
              background: `linear-gradient(90deg, ${theme.accent} 0%, ${theme.accentSoft} 100%)`,
            }}
          />
        </div>

        {/* Slim 7-Prayer Schedule Strip */}
        <section
          className="grid grid-cols-7 gap-1.5 lg:gap-2.5"
          aria-label="Jadwal salat hari ini"
        >
          {PRAYER_LIST.map((name) => {
            const isNext = name === nextPrayerName;
            return (
              <div
                key={name}
                className="rounded-xl px-2 py-2 text-center backdrop-blur-md transition-colors"
                style={{
                  background: isNext ? theme.tileActiveBg : theme.tileBg,
                  border: `1px solid ${isNext ? theme.tileActiveBorder : theme.tileBorder}`,
                }}
              >
                <div
                  className="text-[11px] lg:text-xs font-semibold"
                  style={{ color: isNext ? theme.tileActiveSub : theme.textMuted }}
                >
                  {name}
                </div>
                <div
                  className="font-mono text-base lg:text-xl font-bold tabular-nums leading-tight"
                  style={{ color: isNext ? theme.tileActiveText : theme.textPrimary }}
                >
                  {todaySchedule[name]}
                </div>
              </div>
            );
          })}
        </section>
      </footer>
    </div>
  );
}
