'use client';

import React, { useMemo, useState } from 'react';
import { Save, RotateCcw, Play, Square, Tv, BellRing, Volume2, VolumeX } from 'lucide-react';
import {
  calculateDailyPrayerTimes,
  formatDurationMMSS,
  generateMonthlyPrayerSchedule,
  getJakartaDateParts,
  resolveNextPrayerAndState,
} from '@/lib/prayer-times';
import {
  ALARM_TONES,
  clampAlarmDuration,
  clampAlarmVolume,
  getAlarmTone,
  playAlarmSequence,
  stopActiveAlarm,
} from '@/lib/alarm-audio';
import { GREGORIAN_MONTHS_ID } from '@/lib/hijri-calendar';
import { generateId } from '@/lib/store';
import type {
  AlarmToneId,
  IqomahSettings,
  MandatoryPrayer,
  PrayerName,
  PrayerSettings,
  SmartMosqueState,
} from '@/lib/types';

const MANDATORY: MandatoryPrayer[] = ['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya'];
const ALL_PRAYERS: PrayerName[] = ['Imsak', 'Subuh', 'Syuruq', 'Zuhur', 'Asar', 'Magrib', 'Isya'];

export function PrayerScheduleView({
  state,
  canEdit,
  actorName,
  actorRole,
  onUpdateState,
}: {
  state: SmartMosqueState;
  canEdit: boolean;
  actorName: string;
  actorRole: SmartMosqueState['auditLogs'][0]['role'];
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const parts = getJakartaDateParts(new Date(), state.prayerSettings.timezoneOffsetHours);
  const [periodTab, setPeriodTab] = useState<'harian' | 'bulanan' | 'tahunan' | 'pengaturan'>('harian');
  const [selectedMonth, setSelectedMonth] = useState(parts.month);
  const [selectedYear, setSelectedYear] = useState(parts.year);

  const [form, setForm] = useState<PrayerSettings>(state.prayerSettings);
  const [feedback, setFeedback] = useState('');

  const todayTimes = useMemo(
    () => calculateDailyPrayerTimes(parts.year, parts.month, parts.day, state.prayerSettings),
    [parts.year, parts.month, parts.day, state.prayerSettings]
  );

  const monthlyRows = useMemo(
    () => generateMonthlyPrayerSchedule(selectedYear, selectedMonth, state.prayerSettings),
    [selectedYear, selectedMonth, state.prayerSettings]
  );

  const annualSummary = useMemo(() => {
    return GREGORIAN_MONTHS_ID.map((mName, idx) => {
      const sample = calculateDailyPrayerTimes(selectedYear, idx + 1, 15, state.prayerSettings);
      return { month: mName, ...sample };
    });
  }, [selectedYear, state.prayerSettings]);

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    const summary = `Update jadwal: ${form.method}, Lat ${form.latitude}, Lon ${form.longitude}, Asar ${form.asrMethod}, Ihtiyat +${form.ihtiyatMinutes}m.`;
    onUpdateState((prev) => ({
      ...prev,
      prayerSettings: { ...form, updatedAt: new Date().toISOString() },
      prayerHistory: [
        {
          id: generateId('PH'),
          changedBy: actorName,
          summary,
          timestamp: new Date().toISOString(),
        },
        ...prev.prayerHistory,
      ],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Jadwal Salat',
          action: 'Perbarui Pengaturan',
          detail: summary,
        },
        ...prev.auditLogs,
      ],
    }));
    setFeedback('Pengaturan jadwal salat disimpan dan langsung diterapkan ke layar TV.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Jadwal Salat</h2>
          <p className="text-sm text-slate-600">{todayTimes.methodLabel}</p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['harian', 'bulanan', 'tahunan', 'pengaturan'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPeriodTab(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition whitespace-nowrap ${
                periodTab === tab
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {periodTab === 'harian' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {ALL_PRAYERS.map((p) => (
              <div key={p} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
                <div className="text-xs font-medium text-slate-500">{p}</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#064E3B]">
                  {todayTimes[p]}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Koreksi: {state.prayerSettings.corrections[p] >= 0 ? '+' : ''}
                  {state.prayerSettings.corrections[p]} mnt
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Transparansi Metode Perhitungan
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Perhitungan dihitung secara astronomis (algoritma posisi matahari Jean Meeus) menggunakan
              koordinat <strong>{state.prayerSettings.latitude}, {state.prayerSettings.longitude}</strong>{' '}
              pada zona waktu <strong>{state.prayerSettings.timezoneName}</strong>. Kriteria aktif:{' '}
              Subuh sudut matahari <strong>{state.prayerSettings.fajrAngle}°</strong>, Isya sudut matahari{' '}
              <strong>{state.prayerSettings.ishaAngle}°</strong>, Syuruq/Magrib{' '}
              <strong>-0.833°</strong>, Asar mazhab <strong>{state.prayerSettings.asrMethod}</strong>,
              Imsak <strong>10 menit sebelum Subuh</strong>, serta Ihtiyat pengaman{' '}
              <strong>+{state.prayerSettings.ihtiyatMinutes} menit</strong>. Dapat diverifikasi terhadap
              jadwal resmi Muhammadiyah dan dikoreksi manual bila diperlukan.
            </p>
          </div>
        </div>
      )}

      {periodTab === 'bulanan' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Pilih bulan"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {GREGORIAN_MONTHS_ID.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <input
              aria-label="Tahun"
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value) || parts.year)}
              className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 text-left">Tanggal</th>
                  <th className="py-2.5 pr-4 text-left">Hari</th>
                  {ALL_PRAYERS.map((p) => (
                    <th key={p} className="py-2.5 px-2 text-right">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyRows.map((row) => (
                  <tr
                    key={row.date}
                    className={row.date === todayTimes.date ? 'bg-emerald-50/70 font-semibold' : 'hover:bg-slate-50'}
                  >
                    <td className="py-2 pr-4 font-mono tabular-nums whitespace-nowrap">{row.date}</td>
                    <td className="py-2 pr-4">{row.dayOfWeek}</td>
                    {ALL_PRAYERS.map((p) => (
                      <td key={p} className="py-2 px-2 text-right font-mono tabular-nums">
                        {row[p]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {periodTab === 'tahunan' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Ringkasan Jadwal Tengah Bulan Tahun {selectedYear}
            </h3>
            <input
              aria-label="Tahun ringkasan"
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value) || parts.year)}
              className="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 text-left">Bulan (Tgl 15)</th>
                  {ALL_PRAYERS.map((p) => (
                    <th key={p} className="py-2.5 px-2 text-right">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {annualSummary.map((row) => (
                  <tr key={row.month} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-medium">{row.month}</td>
                    {ALL_PRAYERS.map((p) => (
                      <td key={p} className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {row[p]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {periodTab === 'pengaturan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveSettings} className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Koordinat, Metode & Koreksi Manual
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700">
                Latitude
                <input
                  type="number"
                  step="0.0001"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  disabled={!canEdit}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Longitude
                <input
                  type="number"
                  step="0.0001"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  disabled={!canEdit}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Metode Perhitungan
                <select
                  value={form.method}
                  onChange={(e) => {
                    const m = e.target.value as 'Muhammadiyah' | 'Kemenag';
                    setForm({
                      ...form,
                      method: m,
                      fajrAngle: m === 'Muhammadiyah' ? -18 : -20,
                      ishaAngle: -18,
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  disabled={!canEdit}
                >
                  <option value="Muhammadiyah">Muhammadiyah (Subuh -18° / Isya -18°)</option>
                  <option value="Kemenag">Kemenag RI (Subuh -20° / Isya -18°)</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Metode Asar
                <select
                  value={form.asrMethod}
                  onChange={(e) => setForm({ ...form, asrMethod: e.target.value as 'Syafii' | 'Hanafi' })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  disabled={!canEdit}
                >
                  <option value="Syafii">Syafi&apos;i (Standar Indonesia)</option>
                  <option value="Hanafi">Hanafi</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Ihtiyat (menit)
                <input
                  type="number"
                  value={form.ihtiyatMinutes}
                  onChange={(e) => setForm({ ...form, ihtiyatMinutes: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  disabled={!canEdit}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Zona Waktu (UTC Offset)
                <select
                  value={form.timezoneOffsetHours}
                  onChange={(e) => {
                    const offset = Number(e.target.value);
                    const name =
                      offset === 7
                        ? 'Asia/Jakarta (WIB)'
                        : offset === 8
                          ? 'Asia/Makassar (WITA)'
                          : 'Asia/Jayapura (WIT)';
                    setForm({ ...form, timezoneOffsetHours: offset, timezoneName: name });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  disabled={!canEdit}
                >
                  <option value={7}>Asia/Jakarta (WIB, UTC+7)</option>
                  <option value={8}>Asia/Makassar (WITA, UTC+8)</option>
                  <option value={9}>Asia/Jayapura (WIT, UTC+9)</option>
                </select>
              </label>
            </div>

            <div>
              <div className="text-sm font-semibold text-slate-800 mb-2">Koreksi per Waktu (menit)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ALL_PRAYERS.map((p) => (
                  <label key={p} className="text-xs font-medium text-slate-600">
                    {p}
                    <input
                      type="number"
                      value={form.corrections[p]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          corrections: { ...form.corrections, [p]: Number(e.target.value) },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono"
                      disabled={!canEdit}
                    />
                  </label>
                ))}
              </div>
            </div>

            {feedback && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {feedback}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={!canEdit}
                className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Simpan Pengaturan</span>
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setForm(state.prayerSettings)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-semibold text-slate-900 mb-3">
              Riwayat Perubahan Jadwal
            </h3>
            <div className="divide-y divide-slate-100 text-sm">
              {state.prayerHistory.slice(0, 8).map((h) => (
                <div key={h.id} className="py-3">
                  <p className="text-slate-800">{h.summary}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {h.changedBy} · {new Date(h.timestamp).toLocaleString('id-ID')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function IqomahControlView({
  state,
  canControl,
  actorName,
  actorRole,
  onUpdateState,
  onOpenTv,
}: {
  state: SmartMosqueState;
  canControl: boolean;
  actorName: string;
  actorRole: SmartMosqueState['auditLogs'][0]['role'];
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
  onOpenTv: () => void;
}) {
  const [delays, setDelays] = useState(state.iqomahSettings.delays);
  const [azanSec, setAzanSec] = useState(state.iqomahSettings.azanDurationSec);
  const [prayerSec, setPrayerSec] = useState(state.iqomahSettings.prayerScreenDurationSec);
  const [alarmTone, setAlarmTone] = useState<AlarmToneId>(
    state.iqomahSettings.alarmTone || 'bedug_masjid'
  );
  const [alarmEnabled, setAlarmEnabled] = useState(state.iqomahSettings.alarmEnabled !== false);
  const [azanAlarmDurationSec, setAzanAlarmDurationSec] = useState(
    typeof state.iqomahSettings.azanAlarmDurationSec === 'number'
      ? state.iqomahSettings.azanAlarmDurationSec
      : 12
  );
  const [iqomahAlarmDurationSec, setIqomahAlarmDurationSec] = useState(
    typeof state.iqomahSettings.iqomahAlarmDurationSec === 'number'
      ? state.iqomahSettings.iqomahAlarmDurationSec
      : 6
  );
  const [iqomahCountdownBeep, setIqomahCountdownBeep] = useState(
    state.iqomahSettings.iqomahCountdownBeep !== false
  );
  const [alarmVolume, setAlarmVolume] = useState(
    typeof state.iqomahSettings.alarmVolume === 'number'
      ? state.iqomahSettings.alarmVolume
      : 85
  );
  const [blankScreenDuringSholat, setBlankScreenDuringSholat] = useState(
    state.iqomahSettings.blankScreenDuringSholat !== false
  );
  const [targetPrayer, setTargetPrayer] = useState<MandatoryPrayer>('Zuhur');
  const [savedMsg, setSavedMsg] = useState('');
  const [playingToneId, setPlayingToneId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  React.useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => {
      window.clearInterval(id);
      stopActiveAlarm();
    };
  }, []);

  const liveInfo = resolveNextPrayerAndState(nowTick, state.prayerSettings, state.iqomahSettings);

  async function handlePreviewTone(
    toneId: AlarmToneId,
    kind: 'preview' | 'azan' | 'iqomah' = 'preview'
  ) {
    const toneMeta = getAlarmTone(toneId);
    const dur =
      kind === 'azan'
        ? azanAlarmDurationSec
        : kind === 'iqomah'
          ? iqomahAlarmDurationSec
          : toneMeta.previewSec;
    setPlayingToneId(kind === 'preview' ? toneId : `${kind}:${toneId}`);
    const ok = await playAlarmSequence({
      toneId,
      durationSec: dur,
      volumePercent: alarmVolume,
      kind,
      onEnded: () => setPlayingToneId(null),
    });
    if (!ok) {
      setPlayingToneId(null);
      setSavedMsg('Browser memblokir audio otomatis. Klik kembali tombol Putar untuk menguji.');
    }
  }

  function handleStopPreview() {
    stopActiveAlarm();
    setPlayingToneId(null);
  }

  function saveDelays(e: React.FormEvent) {
    e.preventDefault();
    if (!canControl) return;
    const toneMeta = getAlarmTone(alarmTone);
    onUpdateState((prev) => ({
      ...prev,
      iqomahSettings: {
        ...prev.iqomahSettings,
        delays,
        azanDurationSec: azanSec,
        prayerScreenDurationSec: prayerSec,
        alarmTone,
        alarmEnabled,
        azanAlarmDurationSec: clampAlarmDuration(azanAlarmDurationSec, 5, 30, 12),
        iqomahAlarmDurationSec: clampAlarmDuration(iqomahAlarmDurationSec, 3, 20, 6),
        iqomahCountdownBeep,
        alarmVolume: clampAlarmVolume(alarmVolume, 85),
        blankScreenDuringSholat,
        updatedAt: new Date().toISOString(),
      },
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Iqomah',
          action: 'Simpan Jeda & Alarm',
          detail: `Subuh ${delays.Subuh}m, Zuhur ${delays.Zuhur}m, Asar ${delays.Asar}m, Magrib ${delays.Magrib}m, Isya ${delays.Isya}m. Nada: ${toneMeta.label} (Azan ${azanAlarmDurationSec}d, Iqomah ${iqomahAlarmDurationSec}d, Vol ${alarmVolume}%). Blank hitam saat salat: ${blankScreenDuringSholat ? 'Aktif' : 'Nonaktif'}.`,
        },
        ...prev.auditLogs,
      ],
    }));
    setSavedMsg('Pengaturan jeda iqomah dan nada alarm berhasil disimpan & diterapkan ke layar TV.');
  }

  function triggerOverride(mode: IqomahSettings['manualOverrideMode'], durationSec?: number) {
    if (!canControl) return;
    const endsAt = mode === 'auto' ? null : Date.now() + (durationSec ?? 300) * 1000;
    onUpdateState((prev) => ({
      ...prev,
      iqomahSettings: {
        ...prev.iqomahSettings,
        manualOverrideMode: mode,
        manualOverridePrayer: mode === 'auto' ? null : targetPrayer,
        manualOverrideEndsAt: endsAt,
        updatedAt: new Date().toISOString(),
      },
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Iqomah',
          action: 'Kontrol Manual TV',
          detail: `Mode ${mode} untuk ${mode === 'auto' ? 'Otomatis' : targetPrayer}`,
        },
        ...prev.auditLogs,
      ],
    }));
    setSavedMsg(
      mode === 'auto'
        ? 'Layar TV dikembalikan ke mode otomatis.'
        : `Mode ${mode} aktif pada layar TV untuk salat ${targetPrayer}.`
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Kontrol Azan, Iqomah & Alarm</h2>
          <p className="text-sm text-slate-600">
            Status saat ini: <strong>{liveInfo.phaseLabel}</strong>{' '}
            <span className="font-mono font-semibold text-[#064E3B]">
              (
              {liveInfo.phase === 'iqomah_countdown' || liveInfo.phase === 'azan'
                ? `Iqomah ${formatDurationMMSS(liveInfo.iqomahRemainingSec)}`
                : formatDurationMMSS(liveInfo.remainingSec)}
              )
            </span>{' '}
            · Sinkron otomatis ke layar TV
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTv}
          className="inline-flex items-center gap-2 rounded-lg bg-[#C59B27] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#D7AE38]"
        >
          <Tv className="h-4 w-4" aria-hidden="true" />
          <span>Pratinjau Layar TV</span>
        </button>
      </div>

      <form onSubmit={saveDelays} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Pengaturan Jeda Iqomah Default (Menit)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {MANDATORY.map((p) => (
                <label key={p} className="text-sm font-medium text-slate-700">
                  {p}
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={delays[p]}
                    onChange={(e) => setDelays({ ...delays, [p]: Number(e.target.value) || 5 })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    disabled={!canControl}
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <label className="text-sm font-medium text-slate-700">
                Durasi Layar Azan (detik)
                <input
                  type="number"
                  min={30}
                  max={600}
                  value={azanSec}
                  onChange={(e) => setAzanSec(Number(e.target.value) || 180)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  disabled={!canControl}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Durasi Layar Blank Hitam / Salat (detik)
                <input
                  type="number"
                  min={60}
                  max={1800}
                  value={prayerSec}
                  onChange={(e) => setPrayerSec(Number(e.target.value) || 480)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  disabled={!canControl}
                />
              </label>
            </div>
            <label className="mt-4 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={blankScreenDuringSholat}
                onChange={(e) => setBlankScreenDuringSholat(e.target.checked)}
                disabled={!canControl}
                className="mt-0.5 h-4 w-4 accent-[#047857]"
                data-testid="toggle-blank-screen-sholat"
              />
              <span>
                <strong className="font-semibold">Matikan layar TV (blank hitam) setelah iqomah</strong>
                <span className="block text-xs text-slate-500">
                  Saat salat berlangsung, layar berubah hitam pekat tanpa cahaya dan suara agar jamaah lebih khusyuk. Layar otomatis menyala kembali setelah durasi selesai.
                </span>
              </span>
            </label>
          </div>

          <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Kontrol Manual Pelaksanaan Salat (Sinkron ke TV)
            </h3>
            <p className="text-sm text-slate-600">
              Gunakan untuk menguji tampilan dan alarm azan/iqomah atau menyesuaikan kondisi aktual di masjid.
            </p>

            <label className="block text-sm font-medium text-slate-700">
              Pilih Waktu Salat
              <select
                value={targetPrayer}
                onChange={(e) => setTargetPrayer(e.target.value as MandatoryPrayer)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                disabled={!canControl}
              >
                {MANDATORY.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={!canControl}
                onClick={() => triggerOverride('azan', azanSec)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Play className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                <span>Mulai Azan</span>
              </button>
              <button
                type="button"
                disabled={!canControl}
                onClick={() => triggerOverride('iqomah_countdown', delays[targetPrayer] * 60)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#064E3B]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Countdown Iqomah</span>
              </button>
              <button
                type="button"
                disabled={!canControl}
                onClick={() => triggerOverride('iqomah_now', 60)}
                className="rounded-lg border border-[#C59B27] bg-[#FFFDF6] px-3 py-2.5 text-sm font-semibold text-[#7A5B0B] hover:bg-[#FEF8E2]"
              >
                Tampilkan Iqomah Tiba
              </button>
              <button
                type="button"
                disabled={!canControl}
                onClick={() => triggerOverride('sholat', prayerSec)}
                className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                {blankScreenDuringSholat ? 'Layar Blank Hitam (Salat)' : 'Layar Sedang Salat'}
              </button>
            </div>

            <button
              type="button"
              disabled={!canControl}
              onClick={() => triggerOverride('auto')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Mode Otomatis</span>
            </button>
          </section>
        </div>

        {/* 5 PILIHAN NADA ALARM AZAN & IQOMAH */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 flex items-center gap-2">
                <BellRing className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <span>Pengaturan Alarm Panjang Azan &amp; Iqomah (5 Pilihan Nada)</span>
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Bunyi panjang otomatis diputar di layar TV saat waktu azan tiba, tick halus 10 detik terakhir sebelum iqomah, dan alarm saat iqomah tiba.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePreviewTone(alarmTone, 'azan')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#047857] bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#064E3B] hover:bg-emerald-100"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Uji Alarm Azan ({azanAlarmDurationSec}d)</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePreviewTone(alarmTone, 'iqomah')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FFFDF6] px-3 py-1.5 text-xs font-semibold text-[#7A5B0B] hover:bg-[#FEF8E2]"
              >
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Uji Alarm Iqomah ({iqomahAlarmDurationSec}d)</span>
              </button>
              {playingToneId && (
                <button
                  type="button"
                  onClick={handleStopPreview}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hentikan Suara</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {ALARM_TONES.map((tone) => {
              const selected = alarmTone === tone.id;
              const isPlayingThis = playingToneId === tone.id;
              return (
                <div
                  key={tone.id}
                  data-testid={`alarm-tone-option-${tone.id}`}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                    selected
                      ? 'border-[#047857] bg-emerald-50/70 ring-2 ring-[#047857]/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!canControl}
                    onClick={() => setAlarmTone(tone.id)}
                    aria-pressed={selected}
                    className="text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#047857]">
                        {tone.category}
                      </span>
                      {selected && (
                        <span className="text-[11px] font-bold text-[#064E3B]">Aktif</span>
                      )}
                    </div>
                    <div className="mt-1 font-display text-sm font-bold text-slate-900">
                      {tone.label}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {tone.description}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isPlayingThis
                        ? handleStopPreview()
                        : void handlePreviewTone(tone.id, 'preview')
                    }
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      isPlayingThis
                        ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isPlayingThis ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Dengarkan Nada</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={alarmEnabled}
                onChange={(e) => setAlarmEnabled(e.target.checked)}
                disabled={!canControl}
                className="h-4 w-4 accent-[#047857]"
              />
              <span>Aktifkan Alarm TV</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={iqomahCountdownBeep}
                onChange={(e) => setIqomahCountdownBeep(e.target.checked)}
                disabled={!canControl}
                className="h-4 w-4 accent-[#047857]"
              />
              <span>Beep 10d Akhir Iqomah</span>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Durasi Alarm Azan (detik)
              <input
                type="number"
                min={5}
                max={30}
                value={azanAlarmDurationSec}
                onChange={(e) => setAzanAlarmDurationSec(Number(e.target.value) || 12)}
                disabled={!canControl}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Durasi Alarm Iqomah (detik)
              <input
                type="number"
                min={3}
                max={20}
                value={iqomahAlarmDurationSec}
                onChange={(e) => setIqomahAlarmDurationSec(Number(e.target.value) || 6)}
                disabled={!canControl}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Volume Alarm: <span className="font-mono text-[#064E3B]">{alarmVolume}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={alarmVolume}
                onChange={(e) => setAlarmVolume(Number(e.target.value))}
                disabled={!canControl}
                className="mt-2 w-full accent-[#047857]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={!canControl}
              className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Simpan Pengaturan Jeda &amp; Alarm</span>
            </button>

            {savedMsg && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm text-emerald-800">
                {savedMsg}
              </p>
            )}
          </div>
        </section>
      </form>
    </div>
  );
}
