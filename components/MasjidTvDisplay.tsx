'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  WifiOff,
  Calendar,
  Clock,
  Landmark,
  BookOpen,
  Users,
  QrCode,
  Volume2,
  VolumeX,
  BellRing,
  Sun,
  Sunset,
  Sparkles,
} from 'lucide-react';
import {
  getAlarmAudioState,
  getAlarmTone,
  playAlarmSequence,
  playCountdownBeep,
  resolveAlarmEventKey,
  shouldTriggerCountdownBeep,
  stopActiveAlarm,
  unlockAlarmAudio,
} from '@/lib/alarm-audio';
import {
  calculateDailyPrayerTimes,
  formatDurationHHMMSS,
  formatDurationMMSS,
  getJakartaDateParts,
  resolveNextPrayerAndState,
} from '@/lib/prayer-times';
import { formatGregorianLong, gregorianToHijri } from '@/lib/hijri-calendar';
import {
  DOA_ITEMS,
  ZIKIR_PAGI_ITEMS,
  ZIKIR_PETANG_ITEMS,
  resolveRecommendedDoaZikirGroup,
} from '@/lib/doa-zikir-data';
import { getTvLayout, getTvTheme, resolveWallpaperSequence } from '@/lib/tv-themes';
import { TvDoaVideoStage } from './TvDoaVideoStage';
import type { PrayerName, SmartMosqueState } from '@/lib/types';

const PRAYER_LIST: PrayerName[] = ['Imsak', 'Subuh', 'Syuruq', 'Zuhur', 'Asar', 'Magrib', 'Isya'];

type SlideEntry = {
  kind: 'officers' | 'activity' | 'quote' | 'doa' | 'zikir' | 'donation' | 'event';
  id: string;
};

export function MasjidTvDisplay({
  state,
  isOnline,
}: {
  state: SmartMosqueState;
  isOnline: boolean;
}) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [slideIndex, setSlideIndex] = useState(0);
  const [wallIndex, setWallIndex] = useState(0);
  const [doaVideoCursor, setDoaVideoCursor] = useState(0);
  const [alarmPlayingLabel, setAlarmPlayingLabel] = useState<string | null>(null);
  const [audioNeedsUnlock, setAudioNeedsUnlock] = useState(false);

  const lastAlarmKeyRef = useRef<string | null>(null);
  const lastBeepSecRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onInteract = () => {
      void unlockAlarmAudio().then((ok) => {
        if (ok) setAudioNeedsUnlock(false);
      });
    };
    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract);
    return () => {
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
      stopActiveAlarm();
    };
  }, []);

  const isFullscreenVideoMode =
    state.mosqueSettings.tvLayout === 'video_doa' ||
    (state.mosqueSettings.tvDoaVideoEnabled !== false &&
      state.mosqueSettings.tvDoaVideoDisplayMode === 'fullscreen_video');

  const isIntegratedVideoEnabled =
    !isFullscreenVideoMode &&
    state.mosqueSettings.tvDoaVideoEnabled !== false &&
    state.mosqueSettings.tvDoaVideoDisplayMode !== 'fullscreen_video';

  const slides = useMemo(() => {
    const list: SlideEntry[] = [{ kind: 'officers', id: 'officers-main' }];
    if (state.mosqueSettings.tvShowActivities && state.activities.length > 0) {
      list.push({ kind: 'activity', id: 'activity-main' });
    }
    if (state.mosqueSettings.tvShowVerses && state.quotes.length > 0) {
      list.push({ kind: 'quote', id: 'quote-main' });
    }
    if (state.mosqueSettings.tvShowDailyDoa !== false) {
      if (isIntegratedVideoEnabled) {
        list.push({ kind: 'doa', id: 'doa-video-slot' });
      } else {
        list.push({ kind: 'doa', id: 'doa-main' });
        list.push({ kind: 'zikir', id: 'zikir-main' });
      }
    }
    if (state.mosqueSettings.tvShowDonation) {
      list.push({ kind: 'donation', id: 'donation-main' });
    }
    if (state.islamicEvents.length > 0) {
      list.push({ kind: 'event', id: 'event-main' });
    }
    return list;
  }, [
    isIntegratedVideoEnabled,
    state.mosqueSettings.tvShowActivities,
    state.mosqueSettings.tvShowVerses,
    state.mosqueSettings.tvShowDailyDoa,
    state.mosqueSettings.tvShowDonation,
    state.activities.length,
    state.quotes.length,
    state.islamicEvents.length,
  ]);

  const wallSequence = useMemo(
    () =>
      resolveWallpaperSequence(
        state.mosqueSettings.tvWallpaperMode || 'slide',
        state.mosqueSettings.tvCustomWallpapers,
        state.mosqueSettings.tvCustomWallpaperActiveId
      ),
    [
      state.mosqueSettings.tvWallpaperMode,
      state.mosqueSettings.tvCustomWallpapers,
      state.mosqueSettings.tvCustomWallpaperActiveId,
    ]
  );

  const currentSlidePreview = slides[slideIndex % slides.length];
  const isIntegratedVideoActive =
    isIntegratedVideoEnabled && currentSlidePreview?.id === 'doa-video-slot';

  useEffect(() => {
    if (isFullscreenVideoMode || isIntegratedVideoActive) return;
    const intervalMs = Math.max(5, state.mosqueSettings.tvSlideIntervalSec || 12) * 1000;
    const t = window.setInterval(() => {
      setSlideIndex((prev) => prev + 1);
      setWallIndex((prev) => prev + 1);
    }, intervalMs);
    return () => window.clearInterval(t);
  }, [isFullscreenVideoMode, isIntegratedVideoActive, state.mosqueSettings.tvSlideIntervalSec]);

  const parts = getJakartaDateParts(now, state.prayerSettings.timezoneOffsetHours);
  const todaySchedule = useMemo(
    () => calculateDailyPrayerTimes(parts.year, parts.month, parts.day, state.prayerSettings),
    [parts.year, parts.month, parts.day, state.prayerSettings]
  );
  const hijriToday = useMemo(
    () => gregorianToHijri(parts.year, parts.month, parts.day, state.prayerSettings.hijriOffsetDays),
    [parts.year, parts.month, parts.day, state.prayerSettings.hijriOffsetDays]
  );
  const gregorianLabel = formatGregorianLong(parts.year, parts.month, parts.day);
  const nextInfo = resolveNextPrayerAndState(now, state.prayerSettings, state.iqomahSettings);

  const clockStr = `${String(parts.hours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}`;

  const approvedDuty =
    state.dutySchedules.find((d) => d.approved && d.category === 'Harian') ||
    state.dutySchedules.find((d) => d.approved) ||
    state.dutySchedules[0];

  const getOfficerName = (id?: string) => {
    if (!id) return '-';
    return state.officers.find((o) => o.id === id)?.fullName || '-';
  };

  const activeImam = approvedDuty
    ? getOfficerName(approvedDuty.substituteImamId || approvedDuty.imamId)
    : '-';
  const activeMuazin = approvedDuty ? getOfficerName(approvedDuty.muazinId) : '-';
  const activeKhatib = approvedDuty ? getOfficerName(approvedDuty.khateebId) : '-';
  const activeSpeaker = approvedDuty ? getOfficerName(approvedDuty.speakerId) : '-';

  const activeAnnouncements = useMemo(() => {
    const todayIso = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
    const priorityRank = { Tinggi: 0, Sedang: 1, Rendah: 2 };
    return state.announcements
      .filter((a) => a.active && a.startDate <= todayIso && a.endDate >= todayIso)
      .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  }, [state.announcements, parts.year, parts.month, parts.day]);

  const runningTextItems =
    activeAnnouncements.length > 0
      ? activeAnnouncements.map((a) => `${a.title}: ${a.content}`)
      : ['Selamat datang di Masjid Nurul Hidayah Jakarta. Mohon rapatkan dan luruskan saf salat.'];

  const currentSlide = slides[slideIndex % slides.length];
  const currentQuote = state.quotes[slideIndex % Math.max(1, state.quotes.length)];
  const currentActivity = state.activities[slideIndex % Math.max(1, state.activities.length)];
  const currentDoa = DOA_ITEMS[(slideIndex + parts.day) % DOA_ITEMS.length];

  const recommendedGroup = resolveRecommendedDoaZikirGroup(parts.hours);
  const isEveningZikir = recommendedGroup === 'petang' || parts.hours >= 15;
  const activeZikirList = isEveningZikir ? ZIKIR_PETANG_ITEMS : ZIKIR_PAGI_ITEMS;
  const currentZikir = activeZikirList[slideIndex % activeZikirList.length];

  const nextEvent =
    state.islamicEvents.find((e) => e.estimatedGregorianDate >= todaySchedule.date) ||
    state.islamicEvents[0];

  const theme = getTvTheme(state.mosqueSettings.tvTheme);
  const layout = getTvLayout(state.mosqueSettings.tvLayout);
  const wallpaperMode = state.mosqueSettings.tvWallpaperMode || 'slide';
  const rawOpacity =
    typeof state.mosqueSettings.tvWallpaperOpacity === 'number' &&
    Number.isFinite(state.mosqueSettings.tvWallpaperOpacity)
      ? state.mosqueSettings.tvWallpaperOpacity
      : 28;
  const effectiveWallOpacity = Math.max(
    0,
    Math.min(
      0.85,
      layout.id === 'cinema' ? Math.max(0.58, rawOpacity / 100) : rawOpacity / 100
    )
  );
  const currentWall =
    wallSequence.length > 0 ? wallSequence[wallIndex % wallSequence.length] : null;

  const isSpecialPrayerScreen =
    nextInfo.phase === 'azan' ||
    nextInfo.phase === 'iqomah_countdown' ||
    nextInfo.phase === 'iqomah_now' ||
    nextInfo.phase === 'sholat';

  const alarmEnabled = state.iqomahSettings.alarmEnabled !== false;
  const alarmToneId = state.iqomahSettings.alarmTone || 'bedug_masjid';
  const alarmTone = getAlarmTone(alarmToneId);
  const alarmVolume =
    typeof state.iqomahSettings.alarmVolume === 'number' &&
    Number.isFinite(state.iqomahSettings.alarmVolume)
      ? state.iqomahSettings.alarmVolume
      : 85;
  const azanAlarmDurationSec =
    typeof state.iqomahSettings.azanAlarmDurationSec === 'number' &&
    Number.isFinite(state.iqomahSettings.azanAlarmDurationSec)
      ? state.iqomahSettings.azanAlarmDurationSec
      : 12;
  const iqomahAlarmDurationSec =
    typeof state.iqomahSettings.iqomahAlarmDurationSec === 'number' &&
    Number.isFinite(state.iqomahSettings.iqomahAlarmDurationSec)
      ? state.iqomahSettings.iqomahAlarmDurationSec
      : 6;
  const iqomahCountdownBeep = state.iqomahSettings.iqomahCountdownBeep !== false;
  const overrideEndsAtKey = state.iqomahSettings.manualOverrideEndsAt;

  // Trigger long Azan alarm & Iqomah arrival alarm with deduplication
  useEffect(() => {
    if (!alarmEnabled) {
      stopActiveAlarm();
      return;
    }

    const eventKey = resolveAlarmEventKey(
      todaySchedule.date,
      nextInfo.prayer,
      nextInfo.phase,
      overrideEndsAtKey
    );

    if (!eventKey) {
      if (nextInfo.phase === 'pre_azan' || nextInfo.phase === 'sholat') {
        lastAlarmKeyRef.current = null;
        stopActiveAlarm();
      }
      return;
    }

    // Check sessionStorage to avoid repeating auto alarm after mid-azan refresh
    let alreadyPlayed = lastAlarmKeyRef.current === eventKey;
    if (!alreadyPlayed && eventKey.startsWith('auto:')) {
      try {
        if (window.sessionStorage.getItem('smart_mosque_last_alarm') === eventKey) {
          alreadyPlayed = true;
          lastAlarmKeyRef.current = eventKey;
        }
      } catch {
        // ignore storage errors
      }
    }

    if (alreadyPlayed) return;

    lastAlarmKeyRef.current = eventKey;
    try {
      window.sessionStorage.setItem('smart_mosque_last_alarm', eventKey);
    } catch {
      // ignore storage errors
    }

    const isAzan = nextInfo.phase === 'azan';
    const dur = isAzan ? azanAlarmDurationSec : iqomahAlarmDurationSec;
    const label = isAzan
      ? `Alarm Azan ${nextInfo.prayer} (${alarmTone.shortLabel})`
      : `Alarm Iqomah ${nextInfo.prayer} (${alarmTone.shortLabel})`;

    void playAlarmSequence({
      toneId: alarmToneId,
      durationSec: dur,
      volumePercent: alarmVolume,
      kind: isAzan ? 'azan' : 'iqomah',
      onEnded: () => setAlarmPlayingLabel(null),
    }).then((started) => {
      if (started) {
        setAlarmPlayingLabel(label);
        setAudioNeedsUnlock(false);
      } else {
        setAudioNeedsUnlock(true);
      }
    });
  }, [
    alarmEnabled,
    alarmToneId,
    alarmTone.shortLabel,
    alarmVolume,
    azanAlarmDurationSec,
    iqomahAlarmDurationSec,
    nextInfo.phase,
    nextInfo.prayer,
    overrideEndsAtKey,
    todaySchedule.date,
  ]);

  // Final 10-second gentle countdown tick before Iqomah arrives
  useEffect(() => {
    if (nextInfo.phase !== 'iqomah_countdown') {
      lastBeepSecRef.current = null;
      return;
    }
    if (
      shouldTriggerCountdownBeep(
        nextInfo.phase,
        nextInfo.iqomahRemainingSec,
        lastBeepSecRef.current,
        alarmEnabled && iqomahCountdownBeep
      )
    ) {
      const sec = Math.floor(nextInfo.iqomahRemainingSec);
      lastBeepSecRef.current = sec;
      void playCountdownBeep(alarmVolume, sec).then((ok) => {
        if (!ok) setAudioNeedsUnlock(true);
      });
    }
  }, [
    alarmEnabled,
    alarmVolume,
    iqomahCountdownBeep,
    nextInfo.iqomahRemainingSec,
    nextInfo.phase,
  ]);

  // Check initial suspended AudioContext state via async microtask after mount
  useEffect(() => {
    if (!alarmEnabled) return;
    const id = window.setTimeout(() => {
      if (getAlarmAudioState() === 'suspended') {
        setAudioNeedsUnlock(true);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [alarmEnabled]);

  const totalIqomahDelaySec = Math.max(60, (state.iqomahSettings.delays[nextInfo.prayer] || 10) * 60);
  const iqomahProgressPct = Math.max(
    0,
    Math.min(100, ((totalIqomahDelaySec - nextInfo.iqomahRemainingSec) / totalIqomahDelaySec) * 100)
  );
  const isFinalTenSec =
    nextInfo.phase === 'iqomah_countdown' &&
    nextInfo.iqomahRemainingSec > 0 &&
    nextInfo.iqomahRemainingSec <= 10;

  const renderSlideBody = (compact = false, slim = false) => {
    const arabicSize = compact
      ? 'text-2xl lg:text-4xl leading-loose'
      : 'text-3xl lg:text-5xl leading-loose';
    const titleSize = compact ? 'text-xl lg:text-3xl' : 'text-2xl lg:text-4xl';

    if (slim) {
      if (currentSlide.kind === 'officers') {
        return (
          <div className="flex h-full flex-col justify-between gap-1.5 min-h-0">
            <div className="flex items-center justify-between gap-4">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold"
                style={{ color: theme.accent }}
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Petugas Ibadah Resmi Hari Ini</span>
              </div>
              <span className="hidden sm:inline text-[11px] lg:text-xs truncate" style={{ color: theme.textMuted }}>
                Terverifikasi Ketua DKM Masjid Nurul Hidayah
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2 items-center my-auto">
              {[
                { label: 'Imam Rawatib', value: activeImam },
                { label: 'Muazin', value: activeMuazin },
                { label: 'Khatib Jumat', value: activeKhatib },
                { label: 'Penceramah Kajian', value: activeSpeaker },
              ].map((item, idx, arr) => (
                <div
                  key={item.label}
                  className={`min-w-0 ${idx < arr.length - 1 ? 'pr-3' : ''}`}
                  style={
                    idx < arr.length - 1
                      ? { borderRight: `1px solid ${theme.dividerColor}` }
                      : undefined
                  }
                >
                  <div className="text-[11px] lg:text-xs truncate" style={{ color: theme.textMuted }}>
                    {item.label}
                  </div>
                  <div
                    className="font-display text-sm lg:text-[15px] xl:text-lg font-bold truncate"
                    style={{ color: theme.textPrimary }}
                  >
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      if (currentSlide.kind === 'activity' && currentActivity) {
        return (
          <div className="flex h-full items-center justify-between gap-6 min-h-0">
            <div className="min-w-0 flex-1">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold"
                style={{ color: theme.accent }}
              >
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Agenda Kajian · {currentActivity.category}</span>
              </div>
              <h2
                className="mt-1 font-display text-lg lg:text-2xl font-bold truncate"
                style={{ color: theme.textPrimary }}
              >
                {currentActivity.title}
              </h2>
              <p
                className="mt-0.5 text-xs lg:text-sm truncate"
                style={{ color: theme.textSecondary }}
              >
                {currentActivity.description}
              </p>
            </div>
            <div
              className="shrink-0 pl-6 text-right"
              style={{ borderLeft: `1px solid ${theme.dividerColor}` }}
            >
              <div className="text-xs lg:text-sm font-mono font-semibold" style={{ color: theme.textPrimary }}>
                {currentActivity.date} · {currentActivity.time}
              </div>
              <div className="mt-0.5 text-xs lg:text-sm font-semibold" style={{ color: theme.accent }}>
                {currentActivity.speaker}
              </div>
              <div className="text-[11px] lg:text-xs" style={{ color: theme.textMuted }}>
                {currentActivity.location}
              </div>
            </div>
          </div>
        );
      }

      if (currentSlide.kind === 'quote' && currentQuote) {
        return (
          <div className="flex h-full flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between gap-4">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold"
                style={{ color: theme.accent }}
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{currentQuote.kind === 'Ayat' ? "Ayat Al-Qur'an Pilihan" : 'Hadis Pilihan'}</span>
              </div>
              <span className="text-xs lg:text-sm font-semibold shrink-0" style={{ color: theme.accent }}>
                {currentQuote.source}
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center text-center min-h-0 px-2">
              <p
                className="font-arabic text-xl lg:text-3xl leading-snug line-clamp-1 max-w-full"
                style={{ color: theme.textPrimary }}
                dir="rtl"
              >
                {currentQuote.arabic}
              </p>
              <p
                className="mt-1 text-xs lg:text-[15px] leading-snug line-clamp-1 lg:line-clamp-2 max-w-5xl"
                style={{ color: theme.textSecondary }}
              >
                &ldquo;{currentQuote.translation}&rdquo;
              </p>
            </div>
          </div>
        );
      }

      if (currentSlide.kind === 'doa' && currentDoa) {
        return (
          <div className="flex h-full flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between gap-4">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold min-w-0"
                style={{ color: theme.accent }}
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Doa Harian · {currentDoa.title}</span>
              </div>
              <span className="text-xs font-mono font-semibold shrink-0" style={{ color: theme.accent }}>
                {currentDoa.source} · {currentDoa.repeatCount}×
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center text-center min-h-0 px-2">
              <p
                className="font-arabic text-xl lg:text-3xl leading-snug line-clamp-1 max-w-full"
                style={{ color: theme.textPrimary }}
                dir="rtl"
              >
                {currentDoa.arabic}
              </p>
              <p
                className="mt-1 text-xs lg:text-[15px] leading-snug line-clamp-1 lg:line-clamp-2 max-w-5xl"
                style={{ color: theme.textSecondary }}
              >
                &ldquo;{currentDoa.translation}&rdquo;
              </p>
            </div>
          </div>
        );
      }

      if (currentSlide.kind === 'zikir' && currentZikir) {
        return (
          <div className="flex h-full flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between gap-4">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold min-w-0"
                style={{ color: theme.accent }}
              >
                {isEveningZikir ? (
                  <Sunset className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  {isEveningZikir ? 'Zikir Petang' : 'Zikir Pagi'} · {currentZikir.title}
                </span>
              </div>
              <span className="text-xs font-mono font-semibold shrink-0" style={{ color: theme.accent }}>
                {currentZikir.source} · Dibaca {currentZikir.repeatCount}×
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center text-center min-h-0 px-2">
              <p
                className="font-arabic text-xl lg:text-3xl leading-snug line-clamp-1 max-w-full"
                style={{ color: theme.textPrimary }}
                dir="rtl"
              >
                {currentZikir.arabic}
              </p>
              <p
                className="mt-1 text-xs lg:text-[15px] leading-snug line-clamp-1 lg:line-clamp-2 max-w-5xl"
                style={{ color: theme.textSecondary }}
              >
                &ldquo;{currentZikir.translation}&rdquo;
              </p>
            </div>
          </div>
        );
      }

      if (currentSlide.kind === 'donation') {
        return (
          <div className="flex h-full items-center justify-between gap-6 min-h-0">
            <div className="min-w-0 flex-1">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold"
                style={{ color: theme.accent }}
              >
                <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Infak, Sedekah &amp; Wakaf · {state.mosqueSettings.bankName}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
                <span
                  className="font-mono text-2xl lg:text-4xl font-bold tracking-wider tabular-nums"
                  style={{ color: theme.textPrimary }}
                >
                  {state.mosqueSettings.bankAccount}
                </span>
                <span className="text-sm lg:text-lg font-semibold" style={{ color: theme.accent }}>
                  a.n. {state.mosqueSettings.bankHolder}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] lg:text-xs truncate" style={{ color: theme.textMuted }}>
                Laporan keuangan diaudit &amp; dipublikasikan secara berkala kepada jamaah.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-slate-900 border border-slate-200">
              <QrCode className="h-12 w-12 lg:h-14 lg:w-14 text-[#064E3B]" aria-hidden="true" />
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-bold text-[#064E3B]">QRIS DKM</div>
                <div className="text-[10px] text-slate-600">Scan Infak</div>
              </div>
            </div>
          </div>
        );
      }

      if (currentSlide.kind === 'event' && nextEvent) {
        return (
          <div className="flex h-full items-center justify-between gap-6 min-h-0">
            <div className="min-w-0 flex-1">
              <div
                className="flex items-center gap-2 text-xs lg:text-sm font-semibold"
                style={{ color: theme.accent }}
              >
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Hari Besar Islam Terdekat · {nextEvent.hijriDateLabel}</span>
              </div>
              <h2
                className="mt-1 font-display text-lg lg:text-2xl font-bold truncate"
                style={{ color: theme.textPrimary }}
              >
                {nextEvent.title}
              </h2>
              <p
                className="mt-0.5 text-xs lg:text-sm truncate"
                style={{ color: theme.textSecondary }}
              >
                {nextEvent.description}
              </p>
            </div>
            <div
              className="shrink-0 pl-6 text-right"
              style={{ borderLeft: `1px solid ${theme.dividerColor}` }}
            >
              <div className="text-xs lg:text-sm font-mono font-semibold" style={{ color: theme.textPrimary }}>
                {nextEvent.estimatedGregorianDate}
              </div>
              <div className="mt-0.5 text-[11px] lg:text-xs" style={{ color: theme.accent }}>
                {nextEvent.verifiedOfficial
                  ? `Terverifikasi (${nextEvent.verificationSource})`
                  : nextEvent.verificationSource}
              </div>
            </div>
          </div>
        );
      }

      return null;
    }

    if (currentSlide.kind === 'officers') {
      return (
        <>
          <div
            className="flex items-center gap-2 text-xs lg:text-base font-semibold"
            style={{ color: theme.accent }}
          >
            <Users className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
            <span>Petugas Ibadah Resmi Hari Ini</span>
          </div>
          <div
            className={`grid ${compact ? 'grid-cols-2 lg:grid-cols-4 gap-4' : 'grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 py-2'} my-auto`}
          >
            {[
              { label: 'Imam Rawatib', value: activeImam },
              { label: 'Muazin', value: activeMuazin },
              { label: 'Khatib Jumat', value: activeKhatib },
              { label: 'Penceramah Kajian', value: activeSpeaker },
            ].map((item) => (
              <div
                key={item.label}
                className={compact ? 'pb-3' : 'pb-5'}
                style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
              >
                <div
                  className={compact ? 'text-xs lg:text-sm' : 'text-sm lg:text-base font-medium'}
                  style={{ color: theme.textMuted }}
                >
                  {item.label}
                </div>
                <div
                  className={`mt-1.5 font-display ${compact ? 'text-base lg:text-xl' : 'text-xl lg:text-2xl xl:text-3xl'} font-bold leading-snug text-balance`}
                  style={{ color: theme.textPrimary }}
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs lg:text-sm" style={{ color: theme.textMuted }}>
            Jadwal telah diverifikasi dan disetujui oleh Ketua DKM Masjid Nurul Hidayah.
          </p>
        </>
      );
    }

    if (currentSlide.kind === 'activity' && currentActivity) {
      return (
        <>
          <div
            className="flex items-center gap-2 text-xs lg:text-base font-semibold"
            style={{ color: theme.accent }}
          >
            <Calendar className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
            <span>Agenda Kajian &amp; Kegiatan Masjid</span>
          </div>
          <div className="my-auto">
            <div className="text-xs lg:text-base" style={{ color: theme.textMuted }}>
              {currentActivity.category} · {currentActivity.date} · {currentActivity.time}
            </div>
            <h2
              className={`mt-1.5 font-display ${titleSize} font-bold leading-tight`}
              style={{ color: theme.textPrimary }}
            >
              {currentActivity.title}
            </h2>
            <p
              className={`mt-2.5 ${compact ? 'text-sm lg:text-lg line-clamp-2' : 'text-base lg:text-xl'} leading-relaxed`}
              style={{ color: theme.textSecondary }}
            >
              {currentActivity.description}
            </p>
          </div>
          <div
            className="flex items-center justify-between pt-3 text-xs lg:text-base gap-4"
            style={{ borderTop: `1px solid ${theme.dividerColor}` }}
          >
            <span className="font-semibold truncate" style={{ color: theme.accent }}>
              Penceramah: {currentActivity.speaker}
            </span>
            <span className="truncate" style={{ color: theme.textSecondary }}>
              {currentActivity.location}
            </span>
          </div>
        </>
      );
    }

    if (currentSlide.kind === 'quote' && currentQuote) {
      return (
        <>
          <div
            className="flex items-center gap-2 text-xs lg:text-base font-semibold"
            style={{ color: theme.accent }}
          >
            <BookOpen className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
            <span>{currentQuote.kind === 'Ayat' ? "Ayat Al-Qur'an Pilihan" : 'Hadis Pilihan'}</span>
          </div>
          <div className="my-auto text-center px-2">
            <p
              className={`font-arabic ${arabicSize}`}
              style={{ color: theme.textPrimary }}
              dir="rtl"
            >
              {currentQuote.arabic}
            </p>
            <p
              className={`mt-3 ${compact ? 'text-sm lg:text-lg line-clamp-2' : 'text-base lg:text-2xl'} leading-relaxed max-w-3xl mx-auto`}
              style={{ color: theme.textSecondary }}
            >
              &ldquo;{currentQuote.translation}&rdquo;
            </p>
          </div>
          <div
            className="text-center text-xs lg:text-base font-semibold"
            style={{ color: theme.accent }}
          >
            {currentQuote.source}
          </div>
        </>
      );
    }

    if (currentSlide.kind === 'doa' && currentDoa) {
      return (
        <>
          <div className="flex items-center justify-between gap-3">
            <div
              className="flex items-center gap-2 text-xs lg:text-base font-semibold"
              style={{ color: theme.accent }}
            >
              <Sparkles className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
              <span>Doa Harian · {currentDoa.title}</span>
            </div>
            <span className="text-xs lg:text-sm font-mono" style={{ color: theme.textMuted }}>
              {currentDoa.repeatCount}×
            </span>
          </div>
          <div className="my-auto text-center px-2">
            <p
              className={`font-arabic ${arabicSize}`}
              style={{ color: theme.textPrimary }}
              dir="rtl"
            >
              {currentDoa.arabic}
            </p>
            {!compact && (
              <p
                className="mt-2.5 text-sm lg:text-base italic max-w-3xl mx-auto"
                style={{ color: theme.accentSoft }}
              >
                {currentDoa.latin}
              </p>
            )}
            <p
              className={`mt-2.5 ${compact ? 'text-sm lg:text-lg line-clamp-2' : 'text-base lg:text-xl'} leading-relaxed max-w-3xl mx-auto`}
              style={{ color: theme.textSecondary }}
            >
              &ldquo;{currentDoa.translation}&rdquo;
            </p>
          </div>
          <div
            className="flex items-center justify-between text-xs lg:text-sm font-semibold"
            style={{ color: theme.accent }}
          >
            <span>{currentDoa.source}</span>
            <span style={{ color: theme.textMuted }}>Dapat diputar audionya di menu Doa &amp; Zikir</span>
          </div>
        </>
      );
    }

    if (currentSlide.kind === 'zikir' && currentZikir) {
      return (
        <>
          <div className="flex items-center justify-between gap-3">
            <div
              className="flex items-center gap-2 text-xs lg:text-base font-semibold"
              style={{ color: theme.accent }}
            >
              {isEveningZikir ? (
                <Sunset className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
              )}
              <span>
                {isEveningZikir ? 'Zikir Petang' : 'Zikir Pagi'} · {currentZikir.title}
              </span>
            </div>
            <span className="text-xs lg:text-sm font-mono font-semibold" style={{ color: theme.accent }}>
              Dibaca {currentZikir.repeatCount}×
            </span>
          </div>
          <div className="my-auto text-center px-2">
            <p
              className={`font-arabic ${compact ? 'text-2xl lg:text-3xl leading-relaxed line-clamp-2' : 'text-2xl lg:text-4xl leading-loose line-clamp-3'}`}
              style={{ color: theme.textPrimary }}
              dir="rtl"
            >
              {currentZikir.arabic}
            </p>
            <p
              className={`mt-3 ${compact ? 'text-sm lg:text-lg line-clamp-2' : 'text-base lg:text-xl line-clamp-3'} leading-relaxed max-w-3xl mx-auto`}
              style={{ color: theme.textSecondary }}
            >
              &ldquo;{currentZikir.translation}&rdquo;
            </p>
          </div>
          <div
            className="flex items-center justify-between text-xs lg:text-sm font-semibold"
            style={{ color: theme.accent }}
          >
            <span>{currentZikir.source}</span>
            <span style={{ color: theme.textMuted }}>
              {isEveningZikir ? 'Sunnah Ba’da Asar – Magrib' : 'Sunnah Ba’da Subuh – Dhuha'}
            </span>
          </div>
        </>
      );
    }

    if (currentSlide.kind === 'donation') {
      return (
        <>
          <div
            className="flex items-center gap-2 text-xs lg:text-base font-semibold"
            style={{ color: theme.accent }}
          >
            <Landmark className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
            <span>Informasi Infak, Sedekah &amp; Wakaf</span>
          </div>
          <div className="my-auto grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-8">
              <div className="text-sm lg:text-lg" style={{ color: theme.textMuted }}>
                {state.mosqueSettings.bankName}
              </div>
              <div
                className="mt-1 font-mono text-2xl lg:text-5xl font-bold tracking-wider tabular-nums"
                style={{ color: theme.textPrimary }}
              >
                {state.mosqueSettings.bankAccount}
              </div>
              <div
                className="mt-1.5 text-base lg:text-2xl font-semibold"
                style={{ color: theme.accent }}
              >
                a.n. {state.mosqueSettings.bankHolder}
              </div>
              {!compact && (
                <p className="mt-3 text-sm lg:text-base" style={{ color: theme.textSecondary }}>
                  {state.mosqueSettings.qrisNote}
                </p>
              )}
            </div>
            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-xl bg-white p-3.5 text-slate-900 border border-slate-200">
              <QrCode
                className={`${compact ? 'h-16 w-16 lg:h-20 lg:w-20' : 'h-24 w-24 lg:h-28 lg:w-28'} text-[#064E3B]`}
                aria-hidden="true"
              />
              <span className="mt-1.5 text-xs font-bold tracking-wide text-[#064E3B]">
                QRIS DKM
              </span>
            </div>
          </div>
          <div className="text-xs lg:text-sm" style={{ color: theme.textMuted }}>
            Laporan keuangan masjid diaudit &amp; dipublikasikan secara berkala kepada jamaah.
          </div>
        </>
      );
    }

    if (currentSlide.kind === 'event' && nextEvent) {
      return (
        <>
          <div
            className="flex items-center gap-2 text-xs lg:text-base font-semibold"
            style={{ color: theme.accent }}
          >
            <Calendar className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
            <span>Peringatan Hari Besar Islam Terdekat</span>
          </div>
          <div className="my-auto">
            <div className="text-sm lg:text-lg" style={{ color: theme.textMuted }}>
              {nextEvent.hijriDateLabel} · Perkiraan {nextEvent.estimatedGregorianDate}
            </div>
            <h2
              className={`mt-1.5 font-display ${compact ? 'text-2xl lg:text-4xl' : 'text-3xl lg:text-5xl'} font-bold`}
              style={{ color: theme.textPrimary }}
            >
              {nextEvent.title}
            </h2>
            <p
              className={`mt-3 ${compact ? 'text-sm lg:text-lg line-clamp-2' : 'text-base lg:text-xl'}`}
              style={{ color: theme.textSecondary }}
            >
              {nextEvent.description}
            </p>
          </div>
          <div className="text-xs lg:text-sm" style={{ color: theme.textMuted }}>
            Status:{' '}
            {nextEvent.verifiedOfficial
              ? `Terverifikasi (${nextEvent.verificationSource})`
              : nextEvent.verificationSource}
          </div>
        </>
      );
    }

    return null;
  };

  const renderAnimatedSlide = (compact = false, slim = false) => (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${currentSlide.id}-${slideIndex % 6}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35 }}
        className="flex h-full flex-col justify-between min-h-0"
      >
        {renderSlideBody(compact, slim)}
      </motion.div>
    </AnimatePresence>
  );

  const renderWallpaperLayers = (boostScrim = false) => (
    <>
      <AnimatePresence mode="sync">
        {currentWall && (
          <motion.div
            key={currentWall.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: effectiveWallOpacity, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${currentWall.imageUrl}")` }}
          />
        )}
      </AnimatePresence>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: boostScrim
            ? `linear-gradient(180deg, ${theme.vignetteColor} 0%, ${theme.isLight ? 'rgba(250,248,242,0.16)' : 'rgba(2,10,12,0.18)'} 48%, ${theme.vignetteColor} 100%)`
            : `linear-gradient(to top, ${theme.vignetteColor}, transparent 45%, ${theme.vignetteColor})`,
        }}
      />
      <div
        className={`pointer-events-none absolute inset-0 islamic-lattice ${
          theme.isLight ? 'opacity-15' : boostScrim ? 'opacity-15' : 'opacity-40'
        }`}
      />
    </>
  );

  const renderHeader = (compact = false) => (
    <header
      className={`relative z-10 flex items-center justify-between gap-6 ${compact ? 'pb-3' : 'pb-4'}`}
      style={{ borderBottom: `1px solid ${theme.panelBorder}` }}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <img
          src="/images/mosque-logo.jpg"
          alt="Logo Masjid Nurul Hidayah"
          referrerPolicy="no-referrer"
          className={`${compact ? 'h-12 w-12 lg:h-14 lg:w-14' : 'h-14 w-14 lg:h-16 lg:w-16'} rounded-xl object-cover shrink-0`}
          style={{ boxShadow: `0 0 0 1.5px ${theme.logoRing}` }}
        />
        <div className="min-w-0">
          <h1
            className={`font-display ${compact ? 'text-xl lg:text-3xl' : 'text-2xl lg:text-4xl'} font-bold tracking-tight truncate`}
            style={{ color: theme.textPrimary }}
          >
            {state.mosqueSettings.mosqueName}
          </h1>
          <p className="text-xs lg:text-base truncate" style={{ color: theme.accent }}>
            {state.mosqueSettings.address} · {state.mosqueSettings.city}
          </p>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div
          className={`font-mono ${compact ? 'text-3xl lg:text-5xl' : 'text-4xl lg:text-6xl'} font-bold leading-none tabular-nums`}
          style={{ color: theme.textPrimary }}
          aria-label="Jam digital WIB"
        >
          {clockStr}
        </div>
        <div
          className="mt-1 flex items-center justify-end gap-2 text-xs lg:text-sm"
          style={{ color: theme.textSecondary }}
        >
          <span>{gregorianLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold" style={{ color: theme.accent }}>
            {hijriToday.formatted}
          </span>
          {!isOnline && (
            <span className="ml-2 inline-flex items-center gap-1 text-amber-500 font-semibold">
              <WifiOff className="h-4 w-4" aria-hidden="true" /> Offline
            </span>
          )}
        </div>
      </div>
    </header>
  );

  const renderPrayerStrip = (compact = false) => (
    <section
      className={`relative z-10 grid grid-cols-7 gap-2 lg:gap-3 ${compact ? 'pb-2.5' : 'pb-4'}`}
      aria-label="Jadwal salat hari ini"
    >
      {PRAYER_LIST.map((name) => {
        const isNext = name === nextInfo.prayer;
        return (
          <div
            key={name}
            className={`rounded-xl px-2 ${compact ? 'py-2 lg:py-2.5' : 'py-3 lg:py-4'} text-center transition-colors duration-300 backdrop-blur-sm`}
            style={{
              background: isNext ? theme.tileActiveBg : theme.tileBg,
              border: `1px solid ${isNext ? theme.tileActiveBorder : theme.tileBorder}`,
              color: isNext ? theme.tileActiveText : theme.textPrimary,
            }}
          >
            <div
              className="text-xs lg:text-sm font-semibold"
              style={{ color: isNext ? theme.tileActiveSub : theme.textMuted }}
            >
              {name}
            </div>
            <div
              className={`mt-0.5 font-mono ${compact ? 'text-lg lg:text-2xl' : 'text-xl lg:text-3xl'} font-bold tabular-nums`}
              style={{ color: isNext ? theme.tileActiveText : theme.textPrimary }}
            >
              {todaySchedule[name]}
            </div>
          </div>
        );
      })}
    </section>
  );

  const renderMarquee = () => (
    <footer
      className="relative z-10 overflow-hidden rounded-xl py-2.5 lg:py-3"
      style={{
        background: theme.marqueeBg,
        border: `1px solid ${theme.marqueeBorder}`,
      }}
    >
      <div
        className="animate-tv-marquee text-sm lg:text-lg font-medium"
        style={{
          color: theme.marqueeText,
          ['--marquee-duration' as string]: `${Math.max(18, state.mosqueSettings.tvRunningTextSpeedSec || 36)}s`,
        }}
      >
        {[0, 1].map((dup) => (
          <span key={dup} className="whitespace-nowrap pr-16">
            {runningTextItems.join('   ◆   ')}   ◆{' '}
          </span>
        ))}
      </div>
    </footer>
  );

  const blankScreenDuringSholat = state.iqomahSettings.blankScreenDuringSholat !== false;

  if (isSpecialPrayerScreen) {
    if (nextInfo.phase === 'sholat' && blankScreenDuringSholat) {
      return (
        <div
          className="fixed inset-0 h-screen w-screen bg-black overflow-hidden select-none cursor-none"
          data-testid="tv-sholat-blackout"
          data-phase="sholat"
          data-blank="true"
          aria-label={`Layar TV dimatikan selama salat ${nextInfo.prayer}`}
        />
      );
    }

    return (
      <div
        className="relative h-screen w-screen overflow-hidden select-none flex flex-col justify-between p-10 lg:p-14"
        style={{ background: theme.overlayBgStyle, color: theme.textPrimary }}
        data-testid="tv-special-overlay"
        data-phase={nextInfo.phase}
        data-theme={theme.id}
        data-layout={layout.id}
      >
        {renderWallpaperLayers(false)}

        <div
          className="relative z-10 flex items-center justify-between pb-6"
          style={{ borderBottom: `1px solid ${theme.panelBorder}` }}
        >
          <div className="flex items-center gap-4">
            <img
              src="/images/mosque-logo.jpg"
              alt="Logo Masjid Nurul Hidayah"
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-xl object-cover"
              style={{ boxShadow: `0 0 0 1px ${theme.logoRing}` }}
            />
            <div>
              <h1
                className="font-display text-3xl font-bold tracking-tight"
                style={{ color: theme.textPrimary }}
              >
                {state.mosqueSettings.mosqueName}
              </h1>
              <p className="text-base" style={{ color: theme.accent }}>
                {gregorianLabel} · {hijriToday.formatted}
              </p>
            </div>
          </div>
          <div
            className="font-mono text-4xl font-bold tabular-nums"
            style={{ color: theme.textPrimary }}
          >
            {clockStr}
          </div>
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center">
          <div
            className="mb-4 flex items-center gap-2 text-xl font-semibold"
            style={{ color: theme.accent }}
          >
            <Volume2 className="h-6 w-6" aria-hidden="true" />
            <span>{nextInfo.phaseLabel}</span>
          </div>

          {nextInfo.phase === 'iqomah_countdown' && (
            <>
              <div
                className={`font-mono text-[clamp(5.5rem,14vw,11rem)] font-bold leading-none tabular-nums tracking-tight transition-transform duration-300 ${
                  isFinalTenSec ? 'scale-105' : ''
                }`}
                style={{ color: isFinalTenSec ? theme.accent : theme.textPrimary }}
                data-testid="tv-iqomah-countdown"
              >
                {formatDurationMMSS(nextInfo.iqomahRemainingSec)}
              </div>
              <div
                className="mt-6 w-full max-w-2xl h-3 rounded-full overflow-hidden"
                style={{ background: theme.dividerColor }}
              >
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-linear"
                  style={{
                    width: `${iqomahProgressPct}%`,
                    background: theme.accent,
                  }}
                />
              </div>
              <p className="mt-5 max-w-2xl text-2xl" style={{ color: theme.textSecondary }}>
                {isFinalTenSec
                  ? 'Iqomah sebentar lagi, mohon luruskan dan rapatkan saf!'
                  : 'Manfaatkan waktu antara azan dan iqomah untuk berdoa serta menempati saf terdepan.'}
              </p>
              <div
                className="mt-3 text-sm lg:text-base font-medium"
                style={{ color: theme.accent }}
              >
                {alarmEnabled
                  ? iqomahCountdownBeep
                    ? `Nada alarm ${alarmTone.shortLabel} akan berbunyi saat iqomah tiba (beep 10 detik terakhir aktif)`
                    : `Nada alarm ${alarmTone.shortLabel} akan berbunyi saat iqomah tiba`
                  : 'Suara alarm TV dinonaktifkan'}
              </div>
            </>
          )}

          {nextInfo.phase === 'azan' && (
            <>
              <div
                className="font-display text-[clamp(3.2rem,7.5vw,6rem)] font-bold leading-tight"
                style={{ color: theme.textPrimary }}
              >
                Waktu Azan {nextInfo.prayer}
              </div>
              <p
                className="mt-3 font-mono text-3xl lg:text-4xl tabular-nums font-bold"
                style={{ color: theme.accent }}
              >
                {nextInfo.timeStr} WIB
              </p>

              <div
                className="mt-6 rounded-2xl px-8 py-4 backdrop-blur-md flex flex-col sm:flex-row items-center gap-3 sm:gap-6"
                style={{
                  background: theme.panelBg,
                  border: `1px solid ${theme.panelBorder}`,
                }}
                data-testid="tv-azan-iqomah-countdown"
              >
                <span className="text-base lg:text-xl font-medium" style={{ color: theme.textSecondary }}>
                  Waktu Mundur Menjelang Iqomah {nextInfo.prayer}
                </span>
                <span
                  className="font-mono text-3xl lg:text-5xl font-bold tabular-nums"
                  style={{ color: theme.accent }}
                >
                  {formatDurationMMSS(nextInfo.iqomahRemainingSec)}
                </span>
              </div>

              <p className="mt-5 max-w-2xl text-xl lg:text-2xl" style={{ color: theme.textSecondary }}>
                Mohon tenang, dengarkan dan jawab panggilan azan dengan penuh kekhusyukan.
              </p>
            </>
          )}

          {nextInfo.phase === 'iqomah_now' && (
            <>
              <div
                className="font-display text-[clamp(3.5rem,8vw,6.5rem)] font-bold leading-tight"
                style={{ color: theme.textPrimary }}
              >
                Iqomah Telah Tiba
              </div>
              <div
                className="mt-4 font-mono text-4xl lg:text-5xl font-bold tabular-nums"
                style={{ color: theme.accent }}
              >
                00:00
              </div>
              <p className="mt-5 max-w-3xl text-2xl lg:text-3xl font-medium" style={{ color: theme.accent }}>
                Luruskan dan rapatkan saf. Mohon matikan atau heningkan telepon genggam.
              </p>
            </>
          )}

          {nextInfo.phase === 'sholat' && (
            <>
              <div
                className="font-display text-[clamp(3rem,6.5vw,5.25rem)] font-bold leading-tight"
                style={{ color: theme.textPrimary }}
              >
                Salat {nextInfo.prayer} Sedang Berlangsung
              </div>
              <p className="mt-6 max-w-2xl text-2xl" style={{ color: theme.textSecondary }}>
                Harap tenang dan menjaga kekhusyukan jamaah.
              </p>
            </>
          )}

          {alarmPlayingLabel && (
            <div
              className="mt-6 inline-flex items-center gap-3 rounded-full px-5 py-2 text-sm lg:text-base font-semibold backdrop-blur-md"
              style={{
                background: theme.tileActiveBg,
                border: `1px solid ${theme.tileActiveBorder}`,
                color: theme.tileActiveText,
              }}
              data-testid="tv-alarm-active-badge"
            >
              <BellRing className="h-4 w-4 animate-bounce shrink-0" aria-hidden="true" />
              <span>{alarmPlayingLabel}</span>
              <button
                type="button"
                onClick={() => {
                  stopActiveAlarm();
                  setAlarmPlayingLabel(null);
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs bg-black/25 hover:bg-black/40 transition"
                aria-label="Hentikan alarm"
              >
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop</span>
              </button>
            </div>
          )}
        </div>

        <div
          className="relative z-10 flex items-center justify-between gap-4 pt-5 text-lg"
          style={{ borderTop: `1px solid ${theme.dividerColor}`, color: theme.textSecondary }}
        >
          <span className="truncate">Imam: {activeImam}</span>
          <div className="flex items-center justify-center gap-3 shrink-0">
            {!isOnline && (
              <span className="flex items-center gap-2 text-amber-500 font-semibold whitespace-nowrap">
                <WifiOff className="h-5 w-5" aria-hidden="true" /> Mode Offline (Cache Terakhir)
              </span>
            )}
            {alarmEnabled && audioNeedsUnlock && (
              <button
                type="button"
                onClick={() => {
                  void unlockAlarmAudio().then((ok) => {
                    if (ok) setAudioNeedsUnlock(false);
                  });
                }}
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs lg:text-sm font-semibold shadow-lg backdrop-blur-md whitespace-nowrap transition hover:brightness-110"
                style={{
                  background: theme.tileActiveBg,
                  border: `1px solid ${theme.tileActiveBorder}`,
                  color: theme.tileActiveText,
                }}
                data-testid="tv-audio-unlock-btn"
              >
                <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ketuk untuk Aktifkan Suara Alarm</span>
              </button>
            )}
          </div>
          <span className="truncate text-right">Muazin: {activeMuazin}</span>
        </div>
      </div>
    );
  }

  if (isFullscreenVideoMode || isIntegratedVideoActive) {
    return (
      <TvDoaVideoStage
        mosqueSettings={state.mosqueSettings}
        theme={theme}
        clockStr={clockStr}
        gregorianLabel={gregorianLabel}
        hijriLabel={hijriToday.formatted}
        hoursWib={parts.hours}
        todaySchedule={todaySchedule}
        nextPrayerName={nextInfo.prayer}
        nextPrayerTime={nextInfo.timeStr}
        nextRemainingFormatted={formatDurationHHMMSS(nextInfo.remainingSec)}
        isOnline={isOnline}
        mode={isFullscreenVideoMode ? 'fullscreen_video' : 'integrated'}
        initialIndex={doaVideoCursor}
        pausedByPrayer={isSpecialPrayerScreen}
        onSceneAdvance={(nextIdx) => setDoaVideoCursor(nextIdx)}
        onCompleteSingleScene={() => {
          setDoaVideoCursor((prev) => prev + 1);
          setSlideIndex((prev) => prev + 1);
          setWallIndex((prev) => prev + 1);
        }}
      />
    );
  }

  return (
    <div
      className="relative h-screen w-screen overflow-hidden select-none flex flex-col justify-between p-5 lg:p-7 xl:p-8 transition-colors duration-300"
      style={{ background: theme.bgStyle, color: theme.textPrimary }}
      data-testid="tv-signage-root"
      data-phase={nextInfo.phase}
      data-theme={theme.id}
      data-layout={layout.id}
      data-wallpaper={wallpaperMode}
    >
      {renderWallpaperLayers(layout.id === 'cinema')}

      {/* LAYOUT 1: CLASSIC — ENLARGED MENUJU AZAN + SLIM BOTTOM INFO */}
      {layout.id === 'classic' && (
        <>
          {renderHeader(true)}
          <div className="relative z-10 flex flex-1 flex-col gap-3.5 py-3 min-h-0">
            <section
              className="flex-1 min-h-0 flex flex-col justify-between rounded-2xl px-6 py-5 lg:px-10 lg:py-7 backdrop-blur-md"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
              data-testid="tv-countdown-hero"
            >
              <div className="flex flex-1 flex-col lg:flex-row lg:items-center lg:justify-between gap-5 my-auto">
                <div className="min-w-0">
                  <div
                    className="flex items-center gap-2 text-sm lg:text-lg font-semibold uppercase tracking-wider"
                    style={{ color: theme.accent }}
                  >
                    <Clock className="h-5 w-5 lg:h-6 lg:w-6 shrink-0" aria-hidden="true" />
                    <span>{nextInfo.phaseLabel}</span>
                  </div>
                  <div
                    className="mt-2 font-display text-[clamp(2.4rem,4.6vw,4.6rem)] font-bold leading-none tracking-tight"
                    style={{ color: theme.textPrimary }}
                  >
                    {nextInfo.prayer}
                  </div>
                  <div className="mt-2.5 flex flex-col gap-1 text-base lg:text-xl xl:text-2xl">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span
                        className="font-mono font-bold tabular-nums whitespace-nowrap"
                        style={{ color: theme.accent }}
                      >
                        {nextInfo.timeStr} WIB
                      </span>
                      <span aria-hidden="true" style={{ color: theme.textMuted }}>
                        ·
                      </span>
                      <span className="whitespace-nowrap" style={{ color: theme.textSecondary }}>
                        Jeda Iqomah {state.iqomahSettings.delays[nextInfo.prayer]} menit
                      </span>
                    </div>
                    <div className="text-sm lg:text-base" style={{ color: theme.textMuted }}>
                      Metode {state.prayerSettings.method}
                    </div>
                  </div>
                </div>

                <div className="lg:text-right shrink-0">
                  <div
                    className="font-mono text-[clamp(4rem,9vw,8.6rem)] font-bold leading-none tabular-nums tracking-tight"
                    style={{ color: theme.textPrimary }}
                  >
                    -{formatDurationHHMMSS(nextInfo.remainingSec)}
                  </div>
                  <div
                    className="mt-2 text-xs lg:text-base font-medium"
                    style={{ color: theme.textSecondary }}
                  >
                    Sisa waktu menuju azan {nextInfo.prayer}
                  </div>
                </div>
              </div>

              <div
                className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3.5 text-sm lg:text-base"
                style={{ borderTop: `1px solid ${theme.dividerColor}` }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] lg:text-xs" style={{ color: theme.textMuted }}>
                    Imam Bertugas
                  </div>
                  <div className="font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {activeImam}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] lg:text-xs" style={{ color: theme.textMuted }}>
                    Muazin
                  </div>
                  <div className="font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {activeMuazin}
                  </div>
                </div>
                <div className="hidden lg:block min-w-0">
                  <div className="text-[11px] lg:text-xs" style={{ color: theme.textMuted }}>
                    Khatib Jumat
                  </div>
                  <div className="font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {activeKhatib}
                  </div>
                </div>
                <div className="hidden lg:block min-w-0">
                  <div className="text-[11px] lg:text-xs" style={{ color: theme.textMuted }}>
                    Penceramah
                  </div>
                  <div className="font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {activeSpeaker}
                  </div>
                </div>
              </div>
            </section>

            <section
              className="w-full shrink-0 rounded-2xl px-6 py-3 backdrop-blur-md overflow-hidden min-h-[112px] max-h-[146px] lg:min-h-[120px] lg:max-h-[156px]"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
              data-testid="tv-info-strip"
            >
              {renderAnimatedSlide(true, true)}
            </section>
          </div>
          {renderPrayerStrip(true)}
          {renderMarquee()}
        </>
      )}

      {/* LAYOUT 2: CENTERED GRAND CLOCK — ENLARGED MENUJU AZAN + SLIM BOTTOM INFO */}
      {layout.id === 'centered' && (
        <>
          <header className="relative z-10 flex items-center justify-between gap-4 pb-2">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/images/mosque-logo.jpg"
                alt="Logo Masjid Nurul Hidayah"
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-xl object-cover shrink-0"
                style={{ boxShadow: `0 0 0 1.5px ${theme.logoRing}` }}
              />
              <div className="min-w-0">
                <h1
                  className="font-display text-xl lg:text-2xl font-bold truncate"
                  style={{ color: theme.textPrimary }}
                >
                  {state.mosqueSettings.mosqueName}
                </h1>
                <p className="text-xs truncate" style={{ color: theme.accent }}>
                  {state.mosqueSettings.city}
                </p>
              </div>
            </div>
            <div className="text-right text-xs lg:text-base">
              <span style={{ color: theme.textSecondary }}>{gregorianLabel}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: theme.accent }}>
                {hijriToday.formatted}
              </span>
            </div>
          </header>

          <div className="relative z-10 flex flex-1 flex-col justify-between gap-3.5 py-2.5 min-h-0">
            <section
              className="flex-1 min-h-0 w-full max-w-6xl mx-auto rounded-2xl px-8 py-5 lg:py-7 backdrop-blur-md flex flex-col items-center justify-center text-center"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
              data-testid="tv-countdown-hero"
            >
              <div
                className="font-mono text-[clamp(3.2rem,6vw,5.4rem)] font-bold leading-none tabular-nums tracking-tight"
                style={{ color: theme.textPrimary }}
              >
                {clockStr}
              </div>

              <div
                className="mt-4 w-full max-w-4xl rounded-2xl px-6 py-4 lg:py-5 flex flex-col sm:flex-row items-center justify-between gap-4"
                style={{
                  background: theme.tileBg,
                  border: `1px solid ${theme.accent}`,
                }}
              >
                <div className="text-center sm:text-left">
                  <div
                    className="flex items-center justify-center sm:justify-start gap-2 text-xs lg:text-base font-semibold uppercase tracking-wider"
                    style={{ color: theme.accent }}
                  >
                    <Clock className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
                    <span>{nextInfo.phaseLabel}</span>
                  </div>
                  <div
                    className="mt-1 font-display text-3xl lg:text-5xl font-bold leading-tight"
                    style={{ color: theme.textPrimary }}
                  >
                    {nextInfo.prayer}{' '}
                    <span className="font-mono text-2xl lg:text-3xl" style={{ color: theme.accent }}>
                      {nextInfo.timeStr}
                    </span>
                  </div>
                </div>
                <div
                  className="font-mono text-[clamp(3rem,6.4vw,5.8rem)] font-bold leading-none tabular-nums tracking-tight"
                  style={{ color: theme.textPrimary }}
                >
                  -{formatDurationHHMMSS(nextInfo.remainingSec)}
                </div>
              </div>

              <div
                className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs lg:text-base"
                style={{ color: theme.textSecondary }}
              >
                <span>Imam: <strong style={{ color: theme.textPrimary }}>{activeImam}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Muazin: <strong style={{ color: theme.textPrimary }}>{activeMuazin}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Jeda Iqomah {state.iqomahSettings.delays[nextInfo.prayer]} menit</span>
              </div>
            </section>

            <section
              className="w-full shrink-0 rounded-2xl px-6 py-3 backdrop-blur-md overflow-hidden min-h-[108px] max-h-[148px]"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
              data-testid="tv-info-strip"
            >
              {renderAnimatedSlide(true, true)}
            </section>
          </div>
          {renderPrayerStrip(true)}
          {renderMarquee()}
        </>
      )}

      {/* LAYOUT 3: LEFT VERTICAL PRAYER SIDEBAR — ENLARGED MENUJU AZAN + SLIM BOTTOM INFO */}
      {layout.id === 'sidebar' && (
        <>
          <div className="relative z-10 flex flex-1 gap-5 pb-3 min-h-0">
            <aside
              className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col justify-between rounded-2xl p-4 backdrop-blur-md"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
            >
              <div
                className="flex items-center gap-3 pb-3"
                style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
              >
                <img
                  src="/images/mosque-logo.jpg"
                  alt="Logo Masjid Nurul Hidayah"
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-xl object-cover shrink-0"
                  style={{ boxShadow: `0 0 0 1.5px ${theme.logoRing}` }}
                />
                <div className="min-w-0">
                  <h1
                    className="font-display text-base font-bold leading-tight truncate"
                    style={{ color: theme.textPrimary }}
                  >
                    {state.mosqueSettings.mosqueName}
                  </h1>
                  <div className="text-[11px] truncate" style={{ color: theme.accent }}>
                    Metode {state.prayerSettings.method}
                  </div>
                </div>
              </div>

              <div className="flex-1 flex flex-col justify-center gap-2 py-3">
                {PRAYER_LIST.map((name) => {
                  const isNext = name === nextInfo.prayer;
                  return (
                    <div
                      key={name}
                      className="flex items-center justify-between rounded-xl px-4 py-2.5 transition-colors"
                      style={{
                        background: isNext ? theme.tileActiveBg : theme.tileBg,
                        border: `1px solid ${isNext ? theme.tileActiveBorder : theme.tileBorder}`,
                      }}
                    >
                      <span
                        className="text-sm font-semibold"
                        style={{ color: isNext ? theme.tileActiveSub : theme.textMuted }}
                      >
                        {name}
                      </span>
                      <span
                        className="font-mono text-2xl font-bold tabular-nums"
                        style={{ color: isNext ? theme.tileActiveText : theme.textPrimary }}
                      >
                        {todaySchedule[name]}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div
                className="pt-2.5 text-center text-xs"
                style={{ borderTop: `1px solid ${theme.dividerColor}`, color: theme.textMuted }}
              >
                Imam: <strong style={{ color: theme.textPrimary }}>{activeImam}</strong>
              </div>
            </aside>

            <div className="flex-1 flex flex-col gap-3.5 min-w-0 min-h-0">
              <section
                className="flex-1 min-h-0 flex flex-col justify-between rounded-2xl px-6 py-5 lg:px-9 lg:py-7 backdrop-blur-md"
                style={{
                  background: theme.panelBg,
                  border: `1px solid ${theme.panelBorder}`,
                }}
                data-testid="tv-countdown-hero"
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-3 pb-4"
                  style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
                >
                  <div>
                    <div className="text-xs lg:text-base" style={{ color: theme.textSecondary }}>
                      {gregorianLabel} ·{' '}
                      <span className="font-semibold" style={{ color: theme.accent }}>
                        {hijriToday.formatted}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs lg:text-sm" style={{ color: theme.textMuted }}>
                      {state.mosqueSettings.address} · {state.mosqueSettings.city}
                    </div>
                  </div>
                  <div
                    className="font-mono text-4xl lg:text-5xl xl:text-6xl font-bold leading-none tabular-nums"
                    style={{ color: theme.textPrimary }}
                  >
                    {clockStr}
                  </div>
                </div>

                <div className="flex flex-1 flex-col xl:flex-row xl:items-center xl:justify-between gap-4 my-auto py-2">
                  <div className="min-w-0">
                    <div
                      className="flex items-center gap-2 text-sm lg:text-lg font-semibold uppercase tracking-wider"
                      style={{ color: theme.accent }}
                    >
                      <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{nextInfo.phaseLabel}</span>
                    </div>
                    <div
                      className="mt-2 font-display text-[clamp(2.4rem,4.4vw,4.2rem)] font-bold leading-none"
                      style={{ color: theme.textPrimary }}
                    >
                      {nextInfo.prayer}{' '}
                      <span
                        className="font-mono text-2xl lg:text-4xl font-bold tabular-nums"
                        style={{ color: theme.accent }}
                      >
                        {nextInfo.timeStr}
                      </span>
                    </div>
                    <div className="mt-2 text-sm lg:text-lg" style={{ color: theme.textSecondary }}>
                      Jeda Iqomah {state.iqomahSettings.delays[nextInfo.prayer]} menit · Muazin: {activeMuazin}
                    </div>
                  </div>

                  <div className="xl:text-right shrink-0">
                    <div
                      className="font-mono text-[clamp(3.6rem,7.2vw,7.2rem)] font-bold leading-none tabular-nums tracking-tight"
                      style={{ color: theme.textPrimary }}
                    >
                      -{formatDurationHHMMSS(nextInfo.remainingSec)}
                    </div>
                    <div className="mt-2 text-xs lg:text-base" style={{ color: theme.textSecondary }}>
                      Menuju waktu azan {nextInfo.prayer}
                    </div>
                  </div>
                </div>
              </section>

              <section
                className="w-full shrink-0 rounded-2xl px-6 py-3 backdrop-blur-md overflow-hidden min-h-[110px] max-h-[152px]"
                style={{
                  background: theme.panelBg,
                  border: `1px solid ${theme.panelBorder}`,
                }}
                data-testid="tv-info-strip"
              >
                {renderAnimatedSlide(true, true)}
              </section>
            </div>
          </div>
          {renderMarquee()}
        </>
      )}

      {/* LAYOUT 4: CINEMATIC FULL-WALLPAPER — ENLARGED MENUJU AZAN + SLIM BOTTOM INFO */}
      {layout.id === 'cinema' && (
        <>
          <header className="relative z-10 flex items-start justify-between gap-6">
            <div
              className="rounded-2xl px-5 py-3 backdrop-blur-md"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
            >
              <div className="flex items-center gap-3">
                <img
                  src="/images/mosque-logo.jpg"
                  alt="Logo Masjid Nurul Hidayah"
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-xl object-cover shrink-0"
                  style={{ boxShadow: `0 0 0 1.5px ${theme.logoRing}` }}
                />
                <div>
                  <h1
                    className="font-display text-xl lg:text-2xl font-bold leading-tight"
                    style={{ color: theme.textPrimary }}
                  >
                    {state.mosqueSettings.mosqueName}
                  </h1>
                  <p className="text-xs lg:text-sm" style={{ color: theme.accent }}>
                    {gregorianLabel} · {hijriToday.formatted}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl px-6 py-3 text-right backdrop-blur-md"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
            >
              <div
                className="font-mono text-4xl lg:text-5xl font-bold leading-none tabular-nums"
                style={{ color: theme.textPrimary }}
              >
                {clockStr}
              </div>
              <div className="mt-1 text-xs lg:text-sm" style={{ color: theme.textSecondary }}>
                Imam: {activeImam}
              </div>
            </div>
          </header>

          <div className="relative z-10 flex flex-1 flex-col justify-end gap-3.5 py-3 min-h-0">
            <section
              className="w-full max-w-4xl mx-auto rounded-2xl px-7 py-5 lg:px-9 lg:py-6 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
              data-testid="tv-countdown-hero"
            >
              <div className="text-center sm:text-left">
                <div
                  className="flex items-center justify-center sm:justify-start gap-2 text-xs lg:text-base font-semibold uppercase tracking-wider"
                  style={{ color: theme.accent }}
                >
                  <Clock className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden="true" />
                  <span>{nextInfo.phaseLabel}</span>
                </div>
                <div
                  className="mt-1 font-display text-3xl lg:text-5xl font-bold leading-tight"
                  style={{ color: theme.textPrimary }}
                >
                  {nextInfo.prayer}{' '}
                  <span className="font-mono text-2xl lg:text-3xl" style={{ color: theme.accent }}>
                    {nextInfo.timeStr}
                  </span>
                </div>
              </div>
              <div
                className="font-mono text-[clamp(3.2rem,6.4vw,6rem)] font-bold leading-none tabular-nums tracking-tight"
                style={{ color: theme.textPrimary }}
              >
                -{formatDurationHHMMSS(nextInfo.remainingSec)}
              </div>
            </section>

            <section
              className="w-full shrink-0 rounded-2xl px-6 py-3 backdrop-blur-md overflow-hidden min-h-[104px] max-h-[144px]"
              style={{
                background: theme.panelBg,
                border: `1px solid ${theme.panelBorder}`,
              }}
              data-testid="tv-info-strip"
            >
              {renderAnimatedSlide(true, true)}
            </section>
          </div>

          {renderPrayerStrip(true)}
          {renderMarquee()}
        </>
      )}
    </div>
  );
}
