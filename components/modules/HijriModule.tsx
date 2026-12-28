'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import {
  buildMonthlyHijriCalendar,
  GREGORIAN_MONTHS_ID,
  gregorianToHijri,
  WEEKDAYS_ID,
} from '@/lib/hijri-calendar';
import type { SmartMosqueState } from '@/lib/types';

export function HijriCalendarView({
  state,
  canEdit,
  onUpdateState,
}: {
  state: SmartMosqueState;
  canEdit: boolean;
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const now = new Date();
  const todayYear = now.getUTCFullYear();
  const todayMonth = now.getUTCMonth() + 1;
  const todayDay = now.getUTCDate();
  const [month, setMonth] = useState(todayMonth);
  const [year, setYear] = useState(todayYear);

  const offset = state.prayerSettings.hijriOffsetDays;
  const days = useMemo(() => buildMonthlyHijriCalendar(year, month, offset), [year, month, offset]);
  const todayHijri = gregorianToHijri(todayYear, todayMonth, todayDay, offset);

  const leadingBlanks = days[0]?.weekdayIndex ?? 0;

  function prevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  }

  function toggleEventVerified(id: string) {
    if (!canEdit) return;
    onUpdateState((prev) => ({
      ...prev,
      islamicEvents: prev.islamicEvents.map((ev) =>
        ev.id === id ? { ...ev, verifiedOfficial: !ev.verifiedOfficial } : ev
      ),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Kalender Hijriah & Hari Besar Islam
          </h2>
          <p className="text-sm text-slate-600">
            Hari ini: <strong>{todayHijri.formatted}</strong> (koreksi aktif: {offset >= 0 ? `+${offset}` : offset} hari)
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canEdit && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <span>Koreksi Hijriah:</span>
              <select
                value={offset}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    prayerSettings: { ...prev.prayerSettings, hijriOffsetDays: Number(e.target.value) },
                  }))
                }
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono"
              >
                <option value={-2}>-2 hari</option>
                <option value={-1}>-1 hari</option>
                <option value={0}>0 (Default)</option>
                <option value={1}>+1 hari</option>
                <option value={2}>+2 hari</option>
              </select>
            </label>
          )}
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={prevMonth}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-2 text-sm font-semibold text-slate-900 whitespace-nowrap">
              {GREGORIAN_MONTHS_ID[month - 1]} {year}
            </span>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              onClick={nextMonth}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Monthly Dual Calendar Grid */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
          {WEEKDAYS_ID.map((w) => (
            <div key={w} className="p-2.5 text-center">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} className="min-h-[84px] bg-slate-50/50 p-2" />
          ))}
          {days.map((d) => {
            const isToday = d.gregorianDate === now.toISOString().slice(0, 10);
            return (
              <div
                key={d.gregorianDate}
                className={`min-h-[84px] p-2 flex flex-col justify-between ${
                  isToday ? 'bg-emerald-50/80' : 'bg-white'
                }`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      isToday ? 'text-[#047857]' : 'text-slate-900'
                    }`}
                  >
                    {d.gregorianDay}
                  </span>
                  <span className="text-[11px] text-[#8B6B12] font-medium text-right leading-tight">
                    {d.hijri.day} {d.hijri.monthName.slice(0, 3)}
                  </span>
                </div>
                {d.sunnahFasting.length > 0 && (
                  <div className="mt-1 text-[10px] leading-tight text-emerald-800 font-medium">
                    {d.sunnahFasting.join(' · ')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Islamic Events & Verification Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Daftar Hari Besar Islam & Jadwal Puasa Sunnah Tahunan
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tanggal awal Ramadan, Idulfitri, dan Iduladha wajib diverifikasi terhadap penetapan resmi yang berlaku.
          </p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
              <th className="p-3.5 text-left">Peringatan / Ibadah</th>
              <th className="p-3.5 text-left">Kategori</th>
              <th className="p-3.5 text-left">Tanggal Hijriah</th>
              <th className="p-3.5 text-left">Perkiraan Masehi</th>
              <th className="p-3.5 text-left">Status Verifikasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.islamicEvents.map((ev) => (
              <tr key={ev.id} className="hover:bg-slate-50">
                <td className="p-3.5">
                  <div className="font-medium text-slate-900">{ev.title}</div>
                  <div className="text-xs text-slate-500">{ev.description}</div>
                </td>
                <td className="p-3.5 text-xs text-slate-600">{ev.category}</td>
                <td className="p-3.5 font-medium text-[#7A5B0B] whitespace-nowrap">
                  {ev.hijriDateLabel}
                </td>
                <td className="p-3.5 font-mono text-xs tabular-nums whitespace-nowrap">
                  {ev.estimatedGregorianDate}
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleEventVerified(ev.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      ev.verifiedOfficial
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ev.verifiedOfficial ? 'Terverifikasi Resmi' : 'Perlu Verifikasi'}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
