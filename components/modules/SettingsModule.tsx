'use client';

import React, { useRef, useState } from 'react';
import {
  Check,
  Film,
  ImagePlus,
  Loader2,
  Save,
  Square,
  Trash2,
  Upload,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { TTS_VOICE_OPTIONS } from '@/lib/doa-zikir-data';
import { createUserRecord, generateId } from '@/lib/store';
import { MAX_CUSTOM_WALLPAPERS, TV_LAYOUTS, TV_THEMES, TV_WALLPAPERS } from '@/lib/tv-themes';
import { compressWallpaperFile, formatBytesShort } from '@/lib/wallpaper-upload';
import type {
  MosqueSettings,
  RoleName,
  SmartMosqueState,
  TvCustomWallpaper,
  TvDoaVideoCategory,
  TvDoaVideoDisplayMode,
  TvDoaVideoVoice,
} from '@/lib/types';

export function MosqueSettingsView({
  state,
  mode,
  canEdit,
  actorName,
  actorRole,
  onUpdateState,
}: {
  state: SmartMosqueState;
  mode: 'mosque' | 'tv';
  canEdit: boolean;
  actorName: string;
  actorRole: SmartMosqueState['auditLogs'][0]['role'];
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const [form, setForm] = useState<MosqueSettings>(state.mosqueSettings);
  const [saved, setSaved] = useState('');
  const [voicePreviewStatus, setVoicePreviewStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [voicePreviewMsg, setVoicePreviewMsg] = useState('');
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [wallpaperUploadBusy, setWallpaperUploadBusy] = useState(false);
  const [wallpaperFeedback, setWallpaperFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const customWallpapers: TvCustomWallpaper[] = Array.isArray(form.tvCustomWallpapers)
    ? form.tvCustomWallpapers
    : [];
  const totalCustomBytes = customWallpapers.reduce((sum, w) => sum + (w.sizeBytes || 0), 0);

  async function processWallpaperFiles(fileList: FileList | File[]) {
    if (!canEdit || wallpaperUploadBusy) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remaining = MAX_CUSTOM_WALLPAPERS - customWallpapers.length;
    if (remaining <= 0) {
      setWallpaperFeedback({
        kind: 'err',
        text: `Batas maksimal ${MAX_CUSTOM_WALLPAPERS} gambar unggahan tercapai. Hapus salah satu gambar terlebih dahulu.`,
      });
      return;
    }

    setWallpaperUploadBusy(true);
    setWallpaperFeedback(null);
    const added: TvCustomWallpaper[] = [];
    const errors: string[] = [];

    for (const file of files.slice(0, remaining)) {
      try {
        const compressed = await compressWallpaperFile(file);
        added.push(compressed);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Gagal memproses "${file.name}".`);
      }
    }

    if (files.length > remaining) {
      errors.push(
        `Hanya ${remaining} gambar pertama yang ditambahkan (maksimal ${MAX_CUSTOM_WALLPAPERS} foto).`
      );
    }

    if (added.length > 0) {
      setForm((prev) => {
        const existing = Array.isArray(prev.tvCustomWallpapers) ? prev.tvCustomWallpapers : [];
        const nextList = [...existing, ...added].slice(0, MAX_CUSTOM_WALLPAPERS);
        return {
          ...prev,
          tvCustomWallpapers: nextList,
          tvWallpaperMode: prev.tvWallpaperMode === 'none' ? 'custom' : prev.tvWallpaperMode,
          tvCustomWallpaperActiveId:
            prev.tvWallpaperMode === 'none' ? added[0].id : prev.tvCustomWallpaperActiveId || '',
        };
      });
      setWallpaperFeedback({
        kind: errors.length > 0 ? 'err' : 'ok',
        text:
          errors.length > 0
            ? `${added.length} gambar diunggah. Catatan: ${errors.join(' ')}`
            : `${added.length} gambar berhasil ditambahkan. Klik "Simpan Pengaturan" untuk menerapkan ke Layar TV.`,
      });
    } else if (errors.length > 0) {
      setWallpaperFeedback({ kind: 'err', text: errors.join(' ') });
    }

    setWallpaperUploadBusy(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRenameCustomWallpaper(id: string, name: string) {
    setForm((prev) => ({
      ...prev,
      tvCustomWallpapers: (prev.tvCustomWallpapers || []).map((w) =>
        w.id === id ? { ...w, name } : w
      ),
    }));
  }

  function handleDeleteCustomWallpaper(id: string) {
    setForm((prev) => {
      const nextList = (prev.tvCustomWallpapers || []).filter((w) => w.id !== id);
      const removedActive = prev.tvCustomWallpaperActiveId === id;
      return {
        ...prev,
        tvCustomWallpapers: nextList,
        tvCustomWallpaperActiveId: removedActive ? '' : prev.tvCustomWallpaperActiveId || '',
        tvWallpaperMode:
          prev.tvWallpaperMode === 'custom' && nextList.length === 0
            ? 'slide'
            : prev.tvWallpaperMode,
      };
    });
    setWallpaperFeedback({
      kind: 'ok',
      text: 'Gambar dihapus dari daftar. Klik "Simpan Pengaturan" untuk menyimpan perubahan.',
    });
  }

  function handleSelectCustomWallpaper(id: string) {
    setForm((prev) => ({
      ...prev,
      tvWallpaperMode: 'custom',
      tvCustomWallpaperActiveId: id,
    }));
  }

  async function handleTestVoice() {
    if (voicePreviewStatus === 'playing') {
      previewAudioRef.current?.pause();
      previewAudioRef.current = null;
      setVoicePreviewStatus('idle');
      setVoicePreviewMsg('');
      return;
    }
    const targetVoice = form.tvDoaVideoVoice || 'Charon';
    setVoicePreviewStatus('loading');
    setVoicePreviewMsg('');
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
          voice: targetVoice,
          mode: 'arabic',
        }),
      });
      const payload = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !payload.audioBase64) {
        throw new Error(payload.error || 'Gagal memuat contoh suara dari server.');
      }
      const audio = new Audio(`data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`);
      previewAudioRef.current = audio;
      setVoicePreviewStatus('playing');
      setVoicePreviewMsg(`Memutar contoh suara ${targetVoice}...`);
      audio.onended = () => {
        setVoicePreviewStatus('idle');
        setVoicePreviewMsg('');
      };
      audio.onerror = () => {
        setVoicePreviewStatus('idle');
        setVoicePreviewMsg('Format audio tidak dapat diputar di browser ini.');
      };
      await audio.play();
    } catch (err) {
      setVoicePreviewStatus('idle');
      setVoicePreviewMsg(
        err instanceof Error ? err.message : 'Layanan suara tidak tersedia saat ini.'
      );
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    onUpdateState((prev) => ({
      ...prev,
      mosqueSettings: { ...form, updatedAt: new Date().toISOString() },
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: mode === 'tv' ? 'Pengaturan TV' : 'Pengaturan Masjid',
          action: 'Perbarui Pengaturan',
          detail: form.mosqueName,
        },
        ...prev.auditLogs,
      ],
    }));
    setSaved('Pengaturan berhasil disimpan dan tersinkron ke layar TV.');
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">
          {mode === 'tv' ? 'Pengaturan Tampilan Android TV' : 'Pengaturan Profil Masjid'}
        </h2>
        <p className="text-sm text-slate-600">
          {mode === 'tv'
            ? 'Atur interval pergantian slide, kecepatan running text, tema warna, dan konten yang tampil.'
            : 'Identitas resmi masjid, alamat, kontak, dan rekening donasi DKM.'}
        </p>
      </div>

      <form onSubmit={handleSave} className={`rounded-xl border border-slate-200 bg-white p-6 space-y-5 ${mode === 'tv' ? 'max-w-5xl' : 'max-w-3xl'}`}>
        {mode === 'mosque' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-slate-700">
              Nama Masjid
              <input value={form.mosqueName} onChange={(e) => setForm({ ...form, mosqueName: e.target.value })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Ketua DKM
              <input value={form.chairmanName} onChange={(e) => setForm({ ...form, chairmanName: e.target.value })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Alamat Lengkap
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nama Bank
              <input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nomor Rekening Donasi
              <input value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Atas Nama Rekening
              <input value={form.bankHolder} onChange={(e) => setForm({ ...form, bankHolder: e.target.value })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700">
                Interval Slide (detik)
                <input type="number" min={5} max={120} value={form.tvSlideIntervalSec} onChange={(e) => setForm({ ...form, tvSlideIntervalSec: Number(e.target.value) || 12 })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Durasi Running Text (detik)
                <input type="number" min={15} max={90} value={form.tvRunningTextSpeedSec} onChange={(e) => setForm({ ...form, tvRunningTextSpeedSec: Number(e.target.value) || 36 })} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <span className="text-sm font-semibold text-slate-800">
                  Pilih Tema Layar Jam Masjid ({TV_THEMES.length} Pilihan)
                </span>
                <span className="text-xs text-slate-500">
                  Aktif: <strong className="text-slate-800">{TV_THEMES.find((t) => t.id === form.tvTheme)?.name || 'Emerald Nabawi'}</strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {TV_THEMES.map((t) => {
                  const selected = form.tvTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setForm({ ...form, tvTheme: t.id })}
                      data-testid={`tv-theme-option-${t.id}`}
                      aria-pressed={selected}
                      className={`group rounded-xl p-2 text-left transition-all border ${
                        selected
                          ? 'border-[#047857] bg-emerald-50/70 ring-2 ring-[#047857]/25'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      } disabled:opacity-60`}
                    >
                      <div
                        className="relative h-16 w-full rounded-lg overflow-hidden p-2 flex flex-col justify-between border"
                        style={{
                          background: t.swatchGradient,
                          borderColor: t.isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.12)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="font-mono text-[11px] font-bold tabular-nums leading-none"
                            style={{ color: t.isLight ? '#0F172A' : '#FFFFFF' }}
                          >
                            12:04
                          </span>
                          {selected && (
                            <span
                              className="flex h-4 w-4 items-center justify-center rounded-full"
                              style={{ background: t.swatchAccent, color: t.isLight ? '#FFFFFF' : '#0F172A' }}
                            >
                              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <span
                              key={idx}
                              className="h-2 rounded-[2px]"
                              style={{
                                background:
                                  idx === 2
                                    ? t.swatchTile
                                    : t.isLight
                                      ? 'rgba(15, 23, 42, 0.16)'
                                      : 'rgba(255, 255, 255, 0.22)',
                                outline: idx === 2 ? `1px solid ${t.swatchAccent}` : 'none',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="mt-2 px-0.5">
                        <div className="text-xs font-bold text-slate-900 truncate">{t.name}</div>
                        <div className="text-[11px] text-slate-500 leading-tight line-clamp-1">{t.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <span className="text-sm font-semibold text-slate-800">
                  Susunan Tata Letak Layar TV ({TV_LAYOUTS.length} Model)
                </span>
                <span className="text-xs text-slate-500">
                  Aktif:{' '}
                  <strong className="text-slate-800">
                    {TV_LAYOUTS.find((l) => l.id === form.tvLayout)?.name || 'Klasik Split'}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {TV_LAYOUTS.map((layout) => {
                  const selected = (form.tvLayout || 'classic') === layout.id;
                  return (
                    <button
                      key={layout.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setForm({ ...form, tvLayout: layout.id })}
                      data-testid={`tv-layout-option-${layout.id}`}
                      aria-pressed={selected}
                      className={`rounded-xl p-2.5 text-left transition-all border ${
                        selected
                          ? 'border-[#047857] bg-emerald-50/70 ring-2 ring-[#047857]/25'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      } disabled:opacity-60`}
                    >
                      <div className="relative h-20 w-full rounded-lg bg-[#064E3B] p-2 flex flex-col gap-1.5 overflow-hidden">
                        {layout.id === 'classic' && (
                          <>
                            <div className="h-2 w-full rounded bg-white/20" />
                            <div className="flex-1 w-full rounded bg-emerald-400/35 border border-[#E2C25F]/75" />
                            <div className="h-2.5 w-full rounded bg-white/25" />
                            <div className="h-2 w-full rounded bg-[#E2C25F]/65" />
                          </>
                        )}
                        {layout.id === 'centered' && (
                          <>
                            <div className="h-1.5 w-1/2 mx-auto rounded bg-white/25" />
                            <div className="flex-1 w-5/6 mx-auto rounded bg-[#E2C25F]/70" />
                            <div className="h-2.5 w-full rounded bg-white/25" />
                            <div className="h-2 w-full rounded bg-white/35" />
                          </>
                        )}
                        {layout.id === 'sidebar' && (
                          <div className="flex-1 grid grid-cols-12 gap-1.5">
                            <div className="col-span-4 rounded bg-[#E2C25F]/60 flex flex-col justify-between p-1 gap-0.5">
                              <div className="h-1 rounded bg-[#064E3B]/50" />
                              <div className="h-1 rounded bg-[#064E3B]/50" />
                              <div className="h-1 rounded bg-[#064E3B]/50" />
                              <div className="h-1 rounded bg-[#064E3B]/50" />
                            </div>
                            <div className="col-span-8 flex flex-col gap-1">
                              <div className="flex-1 rounded bg-emerald-400/35 border border-[#E2C25F]/65" />
                              <div className="h-3 rounded bg-white/25" />
                            </div>
                          </div>
                        )}
                        {layout.id === 'cinema' && (
                          <div
                            className="absolute inset-0 bg-cover bg-center p-2 flex flex-col justify-between"
                            style={{ backgroundImage: "url('/images/mosque-wall-dawn.jpg')" }}
                          >
                            <div className="flex justify-between">
                              <div className="h-2.5 w-10 rounded bg-black/50 backdrop-blur-sm" />
                              <div className="h-2.5 w-12 rounded bg-black/50 backdrop-blur-sm" />
                            </div>
                            <div className="space-y-1">
                              <div className="h-5 w-4/5 mx-auto rounded bg-black/60 backdrop-blur-sm border border-[#E2C25F]/70" />
                              <div className="h-2 w-full rounded bg-black/55" />
                            </div>
                          </div>
                        )}
                        {layout.id === 'video_doa' && (
                          <div
                            className="absolute inset-0 bg-cover bg-center p-2 flex flex-col justify-between items-center"
                            style={{ backgroundImage: "url('/images/mosque-wall-night.jpg')" }}
                          >
                            <div className="w-full flex justify-between items-center">
                              <div className="h-2.5 w-8 rounded bg-black/55" />
                              <div className="h-2.5 w-10 rounded bg-[#E2C25F]/85" />
                            </div>
                            <div className="flex flex-col items-center gap-1 w-full">
                              <div className="h-2.5 w-3/4 rounded bg-white/90" />
                              <div className="h-2 w-2/3 rounded bg-black/60 border border-[#E2C25F]/50" />
                            </div>
                            <div className="h-1 w-full rounded-full bg-[#E2C25F]" />
                          </div>
                        )}
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#E2C25F] text-slate-900">
                            <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="mt-2 px-0.5">
                        <div className="text-xs font-bold text-slate-900">{layout.name}</div>
                        <div className="text-[11px] text-slate-500 leading-tight">{layout.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <span className="text-sm font-semibold text-slate-800">
                  Model Wallpaper Slide pada Tema
                </span>
                <span className="text-xs text-slate-500">
                  Aktif:{' '}
                  <strong className="text-slate-800">
                    {TV_WALLPAPERS.find((w) => w.id === (form.tvWallpaperMode || 'slide'))?.name}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {TV_WALLPAPERS.map((wp) => {
                  const selected = (form.tvWallpaperMode || 'slide') === wp.id;
                  const customPreviewImg =
                    wp.id === 'custom' && customWallpapers.length > 0
                      ? customWallpapers.find((c) => c.id === form.tvCustomWallpaperActiveId)?.imageUrl ||
                        customWallpapers[0].imageUrl
                      : undefined;
                  const thumbUrl = wp.imageUrl || customPreviewImg;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() =>
                        setForm({
                          ...form,
                          tvWallpaperMode: wp.id,
                          ...(wp.id !== 'custom' ? { tvCustomWallpaperActiveId: '' } : {}),
                        })
                      }
                      data-testid={`tv-wallpaper-option-${wp.id}`}
                      aria-pressed={selected}
                      className={`rounded-xl p-2 text-left transition-all border ${
                        selected
                          ? 'border-[#047857] bg-emerald-50/70 ring-2 ring-[#047857]/25'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      } disabled:opacity-60`}
                    >
                      <div className="relative h-16 w-full rounded-lg overflow-hidden bg-slate-900 flex items-center justify-center">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={wp.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : wp.id === 'custom' ? (
                          <div className="h-full w-full bg-emerald-950/90 border border-dashed border-emerald-400/50 flex flex-col items-center justify-center text-[10px] font-semibold text-emerald-100 gap-0.5">
                            <ImagePlus className="h-4 w-4 text-[#E2C25F]" aria-hidden="true" />
                            <span>Unggah Foto</span>
                          </div>
                        ) : (
                          <div className="h-full w-full islamic-lattice bg-[#064E3B] flex items-center justify-center text-[10px] font-semibold text-emerald-100">
                            Warna Murni
                          </div>
                        )}
                        {wp.id === 'slide' && (
                          <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-[#FDE68A]">
                            {customWallpapers.length > 0
                              ? `5 + ${customWallpapers.length} Foto`
                              : 'Auto 5 Foto'}
                          </span>
                        )}
                        {wp.id === 'custom' && customWallpapers.length > 0 && (
                          <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-[#FDE68A]">
                            {customWallpapers.length} Foto
                          </span>
                        )}
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#E2C25F] text-slate-900">
                            <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 px-0.5">
                        <div className="text-xs font-bold text-slate-900 truncate">{wp.name}</div>
                        <div className="text-[11px] text-slate-500 leading-tight line-clamp-1">
                          {wp.id === 'slide' && customWallpapers.length > 0
                            ? `5 bawaan + ${customWallpapers.length} unggahan`
                            : wp.id === 'custom' && customWallpapers.length > 0
                            ? form.tvCustomWallpaperActiveId
                              ? '1 foto unggahan aktif'
                              : `${customWallpapers.length} foto unggahan bergantian`
                            : wp.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4"
                data-testid="tv-wallpaper-upload-panel"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ImagePlus className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                      <span>Upload Gambar Wallpaper Slide</span>
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Tambahkan foto masjid, kegiatan, atau desain banner (JPG, PNG, WebP). Otomatis dikompres ringan agar lancar di layar TV.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <span className="font-mono font-bold text-[#064E3B]">
                      {customWallpapers.length}/{MAX_CUSTOM_WALLPAPERS}
                    </span>
                    <span>foto</span>
                    {totalCustomBytes > 0 && (
                      <span className="text-slate-400">· {formatBytesShort(totalCustomBytes)}</span>
                    )}
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (canEdit) setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    if (e.dataTransfer.files?.length) {
                      void processWallpaperFiles(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-xl border-2 border-dashed p-4 flex flex-col sm:flex-row items-center justify-between gap-3 transition-colors ${
                    isDraggingFile
                      ? 'border-[#047857] bg-emerald-50'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 text-center sm:text-left">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#047857] shrink-0">
                      {wallpaperUploadBusy ? (
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-800">
                        Tarik &amp; lepas gambar di sini, atau pilih berkas dari perangkat
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Rasio ideal 16:9 (landscape). Maksimal 10 MB per file sebelum kompresi.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={!canEdit || wallpaperUploadBusy || customWallpapers.length >= MAX_CUSTOM_WALLPAPERS}
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          void processWallpaperFiles(e.target.files);
                        }
                      }}
                      className="sr-only"
                      data-testid="tv-wallpaper-file-input"
                    />
                    <button
                      type="button"
                      disabled={!canEdit || wallpaperUploadBusy || customWallpapers.length >= MAX_CUSTOM_WALLPAPERS}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50"
                      data-testid="tv-wallpaper-upload-btn"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{wallpaperUploadBusy ? 'Memproses...' : 'Pilih Gambar'}</span>
                    </button>
                  </div>
                </div>

                {wallpaperFeedback && (
                  <p
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      wallpaperFeedback.kind === 'err'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {wallpaperFeedback.text}
                  </p>
                )}

                {customWallpapers.length > 0 && (
                  <div className="space-y-3">
                    {customWallpapers.length >= 2 && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          Daftar Gambar Unggahan ({customWallpapers.length})
                        </span>
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            setForm({
                              ...form,
                              tvWallpaperMode: 'custom',
                              tvCustomWallpaperActiveId: '',
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                            form.tvWallpaperMode === 'custom' && !form.tvCustomWallpaperActiveId
                              ? 'border-[#047857] bg-[#047857] text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Slideshow Semua Foto Unggahan
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {customWallpapers.map((item) => {
                        const isActiveSingle =
                          form.tvWallpaperMode === 'custom' &&
                          form.tvCustomWallpaperActiveId === item.id;
                        return (
                          <div
                            key={item.id}
                            data-testid={`tv-custom-wallpaper-item-${item.id}`}
                            className={`rounded-xl border bg-white overflow-hidden transition ${
                              isActiveSingle
                                ? 'border-[#047857] ring-2 ring-[#047857]/20'
                                : 'border-slate-200'
                            }`}
                          >
                            <div className="relative aspect-video w-full bg-slate-900">
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-white">
                                {formatBytesShort(item.sizeBytes)}
                              </span>
                              {isActiveSingle && (
                                <span className="absolute top-1.5 right-1.5 rounded bg-[#E2C25F] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                                  Aktif
                                </span>
                              )}
                            </div>
                            <div className="p-2.5 space-y-2">
                              <input
                                type="text"
                                value={item.name}
                                maxLength={42}
                                disabled={!canEdit}
                                onChange={(e) => handleRenameCustomWallpaper(item.id, e.target.value)}
                                aria-label="Nama wallpaper"
                                className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-800 focus:border-[#047857] focus:outline-none"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => handleSelectCustomWallpaper(item.id)}
                                  className={`flex-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                                    isActiveSingle
                                      ? 'bg-emerald-50 text-[#064E3B] border border-[#047857]'
                                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-[#064E3B]'
                                  }`}
                                >
                                  {isActiveSingle ? 'Dipakai' : 'Pakai Ini'}
                                </button>
                                <button
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => handleDeleteCustomWallpaper(item.id)}
                                  aria-label={`Hapus ${item.name}`}
                                  className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 max-w-md">
                <label className="block text-xs font-semibold text-slate-700">
                  Transparansi Wallpaper Latar: <span className="font-mono">{form.tvWallpaperOpacity ?? 28}%</span>
                  <input
                    type="range"
                    min={0}
                    max={75}
                    step={5}
                    value={form.tvWallpaperOpacity ?? 28}
                    disabled={!canEdit || form.tvWallpaperMode === 'none'}
                    onChange={(e) =>
                      setForm({ ...form, tvWallpaperOpacity: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-[#047857]"
                  />
                </label>
                <p className="mt-1 text-[11px] text-slate-500">
                  Pada tata letak Wallpaper Sinematik, opasitas otomatis dinaikkan minimal 58% agar foto arsitektur tetap menonjol.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.tvShowDonation} onChange={(e) => setForm({ ...form, tvShowDonation: e.target.checked })} disabled={!canEdit} className="h-4 w-4 accent-[#047857]" />
                <span>Tampilkan slide Informasi Donasi &amp; QRIS</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.tvShowVerses} onChange={(e) => setForm({ ...form, tvShowVerses: e.target.checked })} disabled={!canEdit} className="h-4 w-4 accent-[#047857]" />
                <span>Tampilkan slide Ayat Al-Qur&apos;an &amp; Hadis Pilihan</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.tvShowDailyDoa !== false} onChange={(e) => setForm({ ...form, tvShowDailyDoa: e.target.checked })} disabled={!canEdit} className="h-4 w-4 accent-[#047857]" />
                <span>Tampilkan slide Doa Harian &amp; Zikir Pagi/Petang</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.tvShowActivities} onChange={(e) => setForm({ ...form, tvShowActivities: e.target.checked })} disabled={!canEdit} className="h-4 w-4 accent-[#047857]" />
                <span>Tampilkan slide Agenda Kajian &amp; Kegiatan</span>
              </label>
            </div>

            {/* TEMA VIDEO DOA & ZIKIR OTOMATIS */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#064E3B] text-[#E2C25F] shrink-0">
                    <Film className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Tema Video Doa &amp; Zikir Otomatis (Layar TV)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Tampilan sinematik bergerak lambat dengan subtitle Arab–Indonesia dan lantunan suara Qari pilihan secara otomatis.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#064E3B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.tvDoaVideoEnabled !== false}
                    disabled={!canEdit}
                    onChange={(e) => setForm({ ...form, tvDoaVideoEnabled: e.target.checked })}
                    data-testid="tv-doa-video-enabled"
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>Aktifkan</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="text-xs font-semibold text-slate-700">
                  Mode Tayang Video
                  <select
                    value={form.tvDoaVideoDisplayMode || 'integrated'}
                    disabled={!canEdit || form.tvDoaVideoEnabled === false}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tvDoaVideoDisplayMode: e.target.value as TvDoaVideoDisplayMode,
                      })
                    }
                    data-testid="tv-doa-video-mode"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 disabled:opacity-60"
                  >
                    <option value="integrated">Bergantian di Rotasi TV</option>
                    <option value="fullscreen_video">Penuh Video Berkelanjutan</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  Kategori Bacaan
                  <select
                    value={form.tvDoaVideoCategory || 'auto'}
                    disabled={!canEdit || form.tvDoaVideoEnabled === false}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tvDoaVideoCategory: e.target.value as TvDoaVideoCategory,
                      })
                    }
                    data-testid="tv-doa-video-category"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 disabled:opacity-60"
                  >
                    <option value="auto">Otomatis (Waktu WIB)</option>
                    <option value="pagi">Zikir Pagi</option>
                    <option value="petang">Zikir Petang</option>
                    <option value="doa">Doa Harian</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  Suara Qari Pilihan
                  <select
                    value={form.tvDoaVideoVoice || 'Charon'}
                    disabled={!canEdit || form.tvDoaVideoEnabled === false}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tvDoaVideoVoice: e.target.value as TvDoaVideoVoice,
                      })
                    }
                    data-testid="tv-doa-video-voice"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 disabled:opacity-60"
                  >
                    {TTS_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  Durasi Minimum / Adegan (dtk)
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={form.tvDoaVideoDurationSec ?? 22}
                    disabled={!canEdit || form.tvDoaVideoEnabled === false}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tvDoaVideoDurationSec: Math.max(10, Math.min(120, Number(e.target.value) || 22)),
                      })
                    }
                    data-testid="tv-doa-video-duration"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 disabled:opacity-60"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.tvDoaVideoAutoPlay !== false}
                      disabled={!canEdit || form.tvDoaVideoEnabled === false}
                      onChange={(e) =>
                        setForm({ ...form, tvDoaVideoAutoPlay: e.target.checked })
                      }
                      data-testid="tv-doa-video-autoplay"
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>Putar suara otomatis saat adegan tampil</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.tvDoaVideoShowLatin !== false}
                      disabled={!canEdit || form.tvDoaVideoEnabled === false}
                      onChange={(e) =>
                        setForm({ ...form, tvDoaVideoShowLatin: e.target.checked })
                      }
                      data-testid="tv-doa-video-latin"
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>Tampilkan subtitle teks Latin</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleTestVoice}
                  disabled={form.tvDoaVideoEnabled === false || voicePreviewStatus === 'loading'}
                  data-testid="tv-doa-video-test-voice"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#047857] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#064E3B] hover:bg-emerald-50 disabled:opacity-50"
                >
                  {voicePreviewStatus === 'loading' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : voicePreviewStatus === 'playing' ? (
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {voicePreviewStatus === 'loading'
                      ? 'Menyiapkan...'
                      : voicePreviewStatus === 'playing'
                        ? 'Hentikan'
                        : 'Tes Suara Qari'}
                  </span>
                </button>
              </div>
              {voicePreviewMsg && (
                <p className="text-xs text-[#064E3B] font-medium">{voicePreviewMsg}</p>
              )}
              <p className="text-[11px] text-slate-500">
                Catatan: Jika waktu Azan, countdown Iqomah, atau Salat tiba, video Doa &amp; Zikir berhenti sejenak secara otomatis dan dilanjutkan kembali setelah selesai.
              </p>
            </div>
          </div>
        )}

        {saved && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{saved}</p>}

        <button type="submit" disabled={!canEdit} className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50">
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Simpan Pengaturan</span>
        </button>
      </form>
    </div>
  );
}

export function UsersManagementView({
  state,
  canManage,
  onUpdateState,
}: {
  state: SmartMosqueState;
  canManage: boolean;
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const [draft, setDraft] = useState({
    username: '',
    fullName: '',
    email: '',
    role: 'Pengurus' as RoleName,
    password: '',
  });
  const [msg, setMsg] = useState('');

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;
    if (draft.password.length < 8) {
      setMsg('Password minimal 8 karakter.');
      return;
    }
    const newUser = await createUserRecord(draft);
    onUpdateState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    setDraft({ username: '', fullName: '', email: '', role: 'Pengurus', password: '' });
    setMsg(`Pengguna ${newUser.username} berhasil dibuat dengan hash SHA-256 + salt.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Manajemen Pengguna & Hak Akses</h2>
        <p className="text-sm text-slate-600">Seluruh password di-hash dengan salt menggunakan SHA-256.</p>
      </div>

      {canManage && (
        <form onSubmit={handleAddUser} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <input required placeholder="Username" value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input required placeholder="Nama Lengkap" value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input required type="email" placeholder="Email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <select value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as RoleName })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              {(['Super Admin', 'Ketua DKM', 'Sekretaris', 'Bendahara', 'Operator TV', 'Pengurus', 'Viewer'] as RoleName[]).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <input required type="password" placeholder="Password (min 8)" value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          {msg && <p className="text-xs font-medium text-emerald-700">{msg}</p>}
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Pengguna</span>
          </button>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">Username</th>
              <th className="p-3.5 text-left">Nama Lengkap</th>
              <th className="p-3.5 text-left">Email</th>
              <th className="p-3.5 text-left">Role</th>
              <th className="p-3.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-mono text-xs font-semibold text-slate-900">{u.username}</td>
                <td className="p-3.5">{u.fullName}</td>
                <td className="p-3.5 text-xs text-slate-600">{u.email}</td>
                <td className="p-3.5 text-xs font-semibold text-[#064E3B]">{u.role}</td>
                <td className="p-3.5 text-xs">{u.active ? 'Aktif' : 'Nonaktif'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
