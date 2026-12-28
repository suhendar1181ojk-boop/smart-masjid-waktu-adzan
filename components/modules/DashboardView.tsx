'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Wallet, Users, Megaphone } from 'lucide-react';
import {
  calculateDailyPrayerTimes,
  formatDurationHHMMSS,
  getJakartaDateParts,
  resolveNextPrayerAndState,
} from '@/lib/prayer-times';
import { formatGregorianLong, gregorianToHijri } from '@/lib/hijri-calendar';
import { buildMonthlyCashflowSeries, computeFinancialSummary, formatRupiah } from '@/lib/finance-utils';
import { MonthlyCashflowChart } from '@/components/FinanceChart';
import type { AppRoute, PrayerName, SmartMosqueState } from '@/lib/types';

const PRAYER_NAMES: PrayerName[] = ['Imsak', 'Subuh', 'Syuruq', 'Zuhur', 'Asar', 'Magrib', 'Isya'];

export function DashboardView({
  state,
  onNavigate,
}: {
  state: SmartMosqueState;
  onNavigate: (route: AppRoute) => void;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const parts = getJakartaDateParts(now, state.prayerSettings.timezoneOffsetHours);
  const todayTimes = useMemo(
    () => calculateDailyPrayerTimes(parts.year, parts.month, parts.day, state.prayerSettings),
    [parts.year, parts.month, parts.day, state.prayerSettings]
  );
  const hijriToday = useMemo(
    () => gregorianToHijri(parts.year, parts.month, parts.day, state.prayerSettings.hijriOffsetDays),
    [parts.year, parts.month, parts.day, state.prayerSettings.hijriOffsetDays]
  );
  const nextInfo = resolveNextPrayerAndState(now, state.prayerSettings, state.iqomahSettings);
  const financeSummary = useMemo(
    () => computeFinancialSummary(state.transactions, state.openingBalances),
    [state.transactions, state.openingBalances]
  );
  const cashflowSeries = useMemo(
    () => buildMonthlyCashflowSeries(state.transactions, parts.year),
    [state.transactions, parts.year]
  );

  const approvedDuty =
    state.dutySchedules.find((d) => d.approved && d.category === 'Harian') ||
    state.dutySchedules[0];
  const officerName = (id?: string) =>
    id ? state.officers.find((o) => o.id === id)?.fullName || '-' : '-';

  const clockStr = `${String(parts.hours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      {/* Hero Banner: Next Prayer & Live Clock */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#063E30] to-[#0D2136] p-6 lg:p-8 text-white">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: "url('/images/mosque-hero.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#042A20]/95 via-[#042A20]/80 to-[#042A20]/50" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm text-[#E2C25F]">
              {formatGregorianLong(parts.year, parts.month, parts.day)} · {hijriToday.formatted}
            </p>
            <h2 className="mt-1.5 font-display text-2xl lg:text-3xl font-bold text-white text-balance">
              {nextInfo.phaseLabel}{' '}
              <span className="font-mono font-semibold tabular-nums text-[#E2C25F]">
                · {nextInfo.timeStr} WIB
              </span>
            </h2>
            <p className="mt-2 text-sm text-emerald-100/90 max-w-xl">
              {todayTimes.methodLabel} · Koordinat {state.prayerSettings.latitude},{' '}
              {state.prayerSettings.longitude}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-8 lg:gap-10 shrink-0">
            <div>
              <div className="text-xs text-emerald-200">Hitung Mundur</div>
              <div className="font-mono text-3xl lg:text-4xl font-bold tabular-nums text-white leading-tight">
                {formatDurationHHMMSS(nextInfo.remainingSec)}
              </div>
            </div>
            <div>
              <div className="text-xs text-emerald-200">Waktu WIB</div>
              <div className="font-mono text-2xl lg:text-3xl font-bold tabular-nums text-[#E2C25F] leading-tight">
                {clockStr}
              </div>
            </div>
          </div>
        </div>

        {/* 7-Prayer Times Strip */}
        <div className="relative z-10 mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 border-t border-white/15 pt-5">
          {PRAYER_NAMES.map((p) => {
            const active = p === nextInfo.prayer;
            return (
              <div
                key={p}
                className={`rounded-lg px-3 py-2.5 text-center border ${
                  active
                    ? 'bg-[#047857] border-[#C59B27]'
                    : 'bg-white/[0.07] border-white/10'
                }`}
              >
                <div className={`text-xs font-medium ${active ? 'text-[#FDE68A]' : 'text-emerald-200'}`}>
                  {p}
                </div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                  {todayTimes[p]}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4 Financial KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Saldo Akhir (5 Dana)</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#064E3B]">
            {formatRupiah(financeSummary.endingBalance)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Saldo awal {formatRupiah(financeSummary.openingBalance)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Pemasukan Tercatat</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {formatRupiah(financeSummary.totalIncome)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Infak, sedekah, zakat & wakaf
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Pengeluaran Tercatat</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-amber-700">
            {formatRupiah(financeSummary.totalExpense)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {financeSummary.pendingCount} transaksi menunggu verifikasi
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Ringkasan Operasional</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {state.activities.filter((a) => a.status !== 'Dibatalkan').length} Agenda
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {state.announcements.filter((a) => a.active).length} pengumuman aktif · {state.officers.length} petugas
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 rounded-xl border border-slate-200 bg-white p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Arus Kas Masjid Tahun {parts.year}
              </h3>
              <p className="text-xs text-slate-500">
                Perbandingan pemasukan dan pengeluaran seluruh dana (IDR)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('financial-report')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline whitespace-nowrap"
            >
              <span>Lihat Laporan</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <MonthlyCashflowChart
            labels={cashflowSeries.labels}
            income={cashflowSeries.income}
            expense={cashflowSeries.expense}
          />
        </section>

        <section className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 lg:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Petugas Ibadah Resmi
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Ditampilkan otomatis pada layar Android TV
            </p>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Imam</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {officerName(approvedDuty?.substituteImamId || approvedDuty?.imamId)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Muazin</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {officerName(approvedDuty?.muazinId)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Khatib Jumat</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {officerName(approvedDuty?.khateebId)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Penceramah</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {officerName(approvedDuty?.speakerId)}
                </dd>
              </div>
            </dl>
          </div>
          <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('duty-schedule')}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Atur Jadwal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('iqomah')}
              className="rounded-lg bg-[#047857] px-3 py-2 text-xs font-semibold text-white hover:bg-[#064E3B]"
            >
              Kontrol Iqomah
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Activities & Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">Agenda Kajian Terdekat</h3>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Kelola Kegiatan
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {state.activities.slice(0, 4).map((act) => (
              <div key={act.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <div>
                  <div className="font-medium text-sm text-slate-900">{act.title}</div>
                  <div className="text-xs text-slate-500">
                    {act.category} · {act.speaker} · {act.location}
                  </div>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                  {act.date} · {act.time}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 lg:p-6">
          <h3 className="font-display text-lg font-semibold text-slate-900 mb-4">Akses Cepat DKM</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-left text-sm font-medium text-slate-800 hover:border-[#047857]/40 hover:bg-emerald-50/40 transition"
            >
              <Wallet className="h-4 w-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>Catat Infak</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-left text-sm font-medium text-slate-800 hover:border-[#047857]/40 hover:bg-emerald-50/40 transition"
            >
              <Megaphone className="h-4 w-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>Pengumuman</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('officers')}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-left text-sm font-medium text-slate-800 hover:border-[#047857]/40 hover:bg-emerald-50/40 transition"
            >
              <Users className="h-4 w-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>Data Petugas</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hijri-calendar')}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-left text-sm font-medium text-slate-800 hover:border-[#047857]/40 hover:bg-emerald-50/40 transition"
            >
              <Calendar className="h-4 w-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>Kalender Hijriah</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
