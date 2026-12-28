'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Sun,
  Sunset,
  Sparkles,
  Play,
  Square,
  RotateCcw,
  Volume2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ListMusic,
} from 'lucide-react';
import {
  DOA_ITEMS,
  TTS_VOICE_OPTIONS,
  ZIKIR_PAGI_ITEMS,
  ZIKIR_PETANG_ITEMS,
  getGroupLabel,
  resolveRecommendedDoaZikirGroup,
  type TtsVoiceOption,
} from '@/lib/doa-zikir-data';
import { getJakartaDateParts } from '@/lib/prayer-times';
import type { DoaZikirGroup, SmartMosqueState } from '@/lib/types';

type TabKey = DoaZikirGroup | 'ayat';

interface PlayableItem {
  id: string;
  title: string;
  arabic: string;
  latin?: string;
  translation: string;
  source: string;
  repeatCount: number;
  note?: string;
}

export function DoaZikirView({ state }: { state: SmartMosqueState }) {
  const jakartaParts = useMemo(
    () => getJakartaDateParts(new Date(), state.prayerSettings.timezoneOffsetHours),
    [state.prayerSettings.timezoneOffsetHours]
  );
  const recommendedGroup = resolveRecommendedDoaZikirGroup(jakartaParts.hours);

  const [tab, setTab] = useState<TabKey>(recommendedGroup);
  const [voice, setVoice] = useState<TtsVoiceOption['id']>('Charon');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPlaylistActive, setIsPlaylistActive] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const clientCacheRef = useRef<Map<string, string>>(new Map());
  const playlistStopRef = useRef(false);

  useEffect(() => {
    const cache = clientCacheRef.current;
    return () => {
      playlistStopRef.current = true;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      cache.clear();
    };
  }, []);

  const items: PlayableItem[] = useMemo(() => {
    if (tab === 'pagi') return ZIKIR_PAGI_ITEMS;
    if (tab === 'petang') return ZIKIR_PETANG_ITEMS;
    if (tab === 'ayat') {
      return state.quotes.map((q) => ({
        id: q.id,
        title: `${q.kind}: ${q.source}`,
        arabic: q.arabic,
        translation: q.translation,
        source: q.source,
        repeatCount: 1,
      }));
    }
    return DOA_ITEMS;
  }, [tab, state.quotes]);

  function stopAllAudio() {
    playlistStopRef.current = true;
    setIsPlaylistActive(false);
    setLoadingId(null);
    setPlayingId(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  async function fetchRecitationAudio(text: string): Promise<string> {
    const cacheKey = `${voice}:${text}`;
    const existing = clientCacheRef.current.get(cacheKey);
    if (existing) return existing;

    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice, mode: 'arabic' }),
    });
    const payload = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };
    if (!res.ok || !payload.audioBase64) {
      throw new Error(payload.error || 'Gagal memproses audio bacaan dari server.');
    }
    const dataUrl = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
    clientCacheRef.current.set(cacheKey, dataUrl);
    return dataUrl;
  }

  async function playSingleGeminiAudio(item: PlayableItem): Promise<boolean> {
    setAudioError(null);
    setAudioNotice(null);
    setLoadingId(item.id);

    try {
      const dataUrl = await fetchRecitationAudio(item.arabic);
      if (playlistStopRef.current) {
        setLoadingId(null);
        return false;
      }

      return await new Promise<boolean>((resolve) => {
        const audio = new Audio(dataUrl);
        audioRef.current = audio;
        setLoadingId(null);
        setPlayingId(item.id);
        setAudioNotice(`Memutar bacaan merdu (${voice}): ${item.title}`);

        audio.onended = () => {
          setPlayingId(null);
          if (audioRef.current === audio) audioRef.current = null;
          resolve(true);
        };
        audio.onerror = () => {
          setPlayingId(null);
          if (audioRef.current === audio) audioRef.current = null;
          setAudioError('Format audio tidak dapat diputar oleh browser ini.');
          resolve(false);
        };

        audio.play().catch(() => {
          setPlayingId(null);
          setAudioError('Browser memblokir pemutaran otomatis. Silakan klik Putar kembali.');
          resolve(false);
        });
      });
    } catch (err) {
      setLoadingId(null);
      setPlayingId(null);
      setAudioError(
        err instanceof Error
          ? err.message
          : 'Layanan audio tidak tersedia. Anda dapat mencoba tombol Suara Perangkat.'
      );
      return false;
    }
  }

  async function handlePlayItem(item: PlayableItem) {
    if (playingId === item.id || loadingId === item.id) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    playlistStopRef.current = false;
    await playSingleGeminiAudio(item);
  }

  async function handlePlaySequence() {
    if (isPlaylistActive) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    playlistStopRef.current = false;
    setIsPlaylistActive(true);
    for (const item of items) {
      if (playlistStopRef.current) break;
      const ok = await playSingleGeminiAudio(item);
      if (!ok || playlistStopRef.current) break;
      await new Promise((r) => window.setTimeout(r, 900));
    }
    setIsPlaylistActive(false);
  }

  function handleDeviceSpeech(item: PlayableItem) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioError('Perangkat ini tidak mendukung Web Speech API.');
      return;
    }
    stopAllAudio();
    setAudioError(null);
    const utterance = new SpeechSynthesisUtterance(item.arabic);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.82;
    utterance.pitch = 0.95;
    utterance.onstart = () => {
      setPlayingId(item.id);
      setAudioNotice(`Memutar via Suara Perangkat (ar-SA): ${item.title}`);
    };
    utterance.onend = () => setPlayingId(null);
    utterance.onerror = () => {
      setPlayingId(null);
      setAudioError('Suara Bahasa Arab tidak tersedia di perangkat ini.');
    };
    window.speechSynthesis.speak(utterance);
  }

  function incrementCount(item: PlayableItem) {
    setCounts((prev) => {
      const next = (prev[item.id] || 0) + 1;
      return { ...prev, [item.id]: next > item.repeatCount ? item.repeatCount : next };
    });
  }

  function resetCount(id: string) {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  }

  const tabs: Array<{ id: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'doa', label: 'Doa Harian', icon: Sparkles },
    { id: 'pagi', label: 'Zikir Pagi', icon: Sun },
    { id: 'petang', label: 'Zikir Petang', icon: Sunset },
    { id: 'ayat', label: 'Ayat & Hadis', icon: BookOpen },
  ];

  const completedInTab = items.filter((item) => (counts[item.id] || 0) >= item.repeatCount).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#064E3B] text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 islamic-lattice opacity-30" />
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-semibold text-[#E2C25F]">
            Rekomendasi Waktu Ini ({String(jakartaParts.hours).padStart(2, '0')}:
            {String(jakartaParts.minutes).padStart(2, '0')} WIB): {getGroupLabel(recommendedGroup)}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Doa Harian &amp; Zikir Pagi Petang
          </h2>
          <p className="mt-2 text-sm text-emerald-100/90 leading-relaxed">
            Bacaan lengkap teks Arab, latin, dan terjemahan yang terhubung ke layar TV masjid.
            Dilengkapi lantunan audio tartil merdu serta penghitung tasbih interaktif.
          </p>
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <label className="text-xs text-emerald-100 flex flex-col gap-1">
            <span>Pilih Suara Qari</span>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value as TtsVoiceOption['id'])}
              className="rounded-lg bg-white/15 border border-[#E2C25F]/40 px-3 py-2 text-sm font-medium text-white outline-none focus:ring-2 focus:ring-[#E2C25F]/60"
            >
              {TTS_VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id} className="text-slate-900">
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={handlePlaySequence}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E2C25F] px-4 py-2 text-sm font-bold text-[#04241D] hover:bg-[#FDE68A] transition whitespace-nowrap"
            >
              {isPlaylistActive ? (
                <>
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Hentikan</span>
                </>
              ) : (
                <>
                  <ListMusic className="h-4 w-4" aria-hidden="true" />
                  <span>Putar Semua</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  stopAllAudio();
                  setTab(t.id);
                }}
                data-testid={`doa-tab-${t.id}`}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#047857] text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-sm text-slate-600">
          Progres Tasbih:{' '}
          <strong className="font-mono text-[#064E3B]">
            {completedInTab} / {items.length}
          </strong>{' '}
          selesai
        </div>
      </div>

      {audioNotice && !audioError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[#047857] shrink-0" aria-hidden="true" />
            <span>{audioNotice}</span>
          </div>
          <button
            type="button"
            onClick={stopAllAudio}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            Hentikan
          </button>
        </div>
      )}

      {audioError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Audio Merdu Server Tidak Tersedia</p>
            <p className="text-xs text-amber-900 mt-0.5">{audioError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {items.map((item, idx) => {
          const currentCount = counts[item.id] || 0;
          const isDone = currentCount >= item.repeatCount;
          const isLoading = loadingId === item.id;
          const isPlaying = playingId === item.id;

          return (
            <article
              key={item.id}
              className={`rounded-2xl border p-6 transition ${
                isDone
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold text-[#047857]">
                    {idx + 1}. {item.source} · Dianjurkan {item.repeatCount}×
                  </div>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <span>{item.title}</span>
                    {isDone && (
                      <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-label="Selesai" />
                    )}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePlayItem(item)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                      isPlaying
                        ? 'bg-[#C59B27] text-white'
                        : 'bg-[#047857] text-white hover:bg-[#064E3B]'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : isPlaying ? (
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    )}
                    <span>{isLoading ? 'Menyiapkan...' : isPlaying ? 'Berhenti' : 'Putar Merdu'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeviceSpeech(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    title="Gunakan suara bawaan browser/perangkat (Arab)"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Suara Perangkat</span>
                  </button>
                </div>
              </div>

              <p
                className="font-arabic text-2xl sm:text-3xl leading-[2.2] text-right text-slate-900 py-5"
                dir="rtl"
              >
                {item.arabic}
              </p>

              <div className="space-y-2">
                {item.latin && (
                  <p className="text-sm italic text-[#064E3B] leading-relaxed">{item.latin}</p>
                )}
                <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{item.translation}&rdquo;</p>
                {item.note && (
                  <p className="text-xs text-slate-500 pt-1">Catatan: {item.note}</p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => incrementCount(item)}
                    disabled={isDone}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                      isDone
                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                        : 'bg-slate-900 text-white hover:bg-[#064E3B]'
                    }`}
                  >
                    <span>
                      {isDone
                        ? 'Target Tercapai'
                        : item.repeatCount === 1
                          ? 'Tandai Selesai'
                          : 'Hitung Tasbih (+1)'}
                    </span>
                  </button>
                  <span className="font-mono text-sm font-bold text-slate-800 tabular-nums">
                    {currentCount} / {item.repeatCount}
                  </span>
                </div>
                {currentCount > 0 && (
                  <button
                    type="button"
                    onClick={() => resetCount(item.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
