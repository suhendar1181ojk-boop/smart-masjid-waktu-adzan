'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Download, Printer, CheckCircle2, XCircle } from 'lucide-react';
import {
  ALL_FUNDS,
  buildMonthlyCashflowSeries,
  computeFinancialSummary,
  formatRupiah,
  transactionsToCsv,
} from '@/lib/finance-utils';
import { FundAllocationChart, MonthlyCashflowChart } from '@/components/FinanceChart';
import { generateId } from '@/lib/store';
import type {
  ExpenseCategory,
  FinancialTransaction,
  FundType,
  IncomeCategory,
  SmartMosqueState,
} from '@/lib/types';

const INCOME_CATEGORIES: IncomeCategory[] = [
  'Infak Harian',
  'Infak Jumat',
  'Sedekah',
  'Donasi',
  'Zakat',
  'Wakaf',
  'Bantuan',
  'Pendapatan Lainnya',
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Listrik',
  'Air',
  'Kebersihan',
  'Pemeliharaan',
  'Honor Petugas',
  'Perlengkapan',
  'Kegiatan',
  'Sosial',
  'Pengeluaran Lainnya',
];

export function FinanceLedgerView({
  kind,
  state,
  canManage,
  canVerify,
  actorName,
  actorRole,
  onUpdateState,
}: {
  kind: 'income' | 'expense';
  state: SmartMosqueState;
  canManage: boolean;
  canVerify: boolean;
  actorName: string;
  actorRole: SmartMosqueState['auditLogs'][0]['role'];
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const categories = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [fundFilter, setFundFilter] = useState<'Semua' | FundType>('Semua');
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({
    date: new Date().toISOString().slice(0, 10),
    category: categories[0] as IncomeCategory | ExpenseCategory,
    fund: 'Operasional' as FundType,
    description: '',
    amount: '',
    receiptRef: '',
  });

  const rows = useMemo(() => {
    return state.transactions
      .filter((t) => t.kind === kind && (fundFilter === 'Semua' || t.fund === fundFilter))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [state.transactions, kind, fundFilter]);

  const totalAmount = rows
    .filter((r) => r.status !== 'Ditolak')
    .reduce((acc, cur) => acc + cur.amount, 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;
    const numericAmount = Number(draft.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Nominal transaksi wajib lebih dari Rp 0.');
      return;
    }
    if (!draft.description.trim()) {
      setError('Keterangan transaksi wajib diisi.');
      return;
    }
    setError('');
    const record: FinancialTransaction = {
      id: generateId(kind === 'income' ? 'INC' : 'EXP'),
      kind,
      date: draft.date,
      category: draft.category,
      fund: draft.fund,
      description: draft.description.trim(),
      amount: Math.round(numericAmount),
      recordedBy: actorName,
      receiptRef: draft.receiptRef.trim() || undefined,
      status: 'Menunggu',
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      transactions: [record, ...prev.transactions],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Keuangan',
          action: kind === 'income' ? 'Catat Pemasukan' : 'Catat Pengeluaran',
          detail: `${record.id} (${record.fund}) ${formatRupiah(record.amount)} - ${record.description}`,
        },
        ...prev.auditLogs,
      ],
    }));
    setDraft({
      date: new Date().toISOString().slice(0, 10),
      category: categories[0],
      fund: 'Operasional',
      description: '',
      amount: '',
      receiptRef: '',
    });
    setFormOpen(false);
  }

  function handleVerify(tx: FinancialTransaction, nextStatus: 'Terverifikasi' | 'Ditolak') {
    if (!canVerify) return;
    onUpdateState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === tx.id
          ? {
              ...t,
              status: nextStatus,
              verifiedBy: actorName,
              verifiedAt: new Date().toISOString(),
            }
          : t
      ),
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Keuangan',
          action: `Verifikasi ${nextStatus}`,
          detail: `${tx.id} ${formatRupiah(tx.amount)}`,
        },
        ...prev.auditLogs,
      ],
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {kind === 'income' ? 'Pemasukan Masjid' : 'Pengeluaran Masjid'}
          </h2>
          <p className="text-sm text-slate-600">
            Total aktif ({fundFilter}): <strong className="font-mono tabular-nums text-[#064E3B]">{formatRupiah(totalAmount)}</strong>
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{kind === 'income' ? 'Catat Pemasukan' : 'Catat Pengeluaran'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(['Semua', ...ALL_FUNDS] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFundFilter(f)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              fundFilter === f
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Form Transaksi {kind === 'income' ? 'Pemasukan' : 'Pengeluaran'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="text-sm font-medium text-slate-700">
              Tanggal
              <input
                type="date"
                required
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Kategori
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as IncomeCategory | ExpenseCategory })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Jenis Dana
              <select
                value={draft.fund}
                onChange={(e) => setDraft({ ...draft, fund: e.target.value as FundType })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {ALL_FUNDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nominal (Rp)
              <input
                type="number"
                required
                min={1}
                placeholder="2500000"
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-3">
              Keterangan Transaksi
              <input
                required
                placeholder="Contoh: Infak kotak salat Jumat pekan ke-4"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              No. Bukti / Kwitansi
              <input
                placeholder="KW-2026-01"
                value={draft.receiptRef}
                onChange={(e) => setDraft({ ...draft, receiptRef: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
            >
              Simpan Transaksi
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">ID / Tanggal</th>
              <th className="p-3.5 text-left">Kategori / Dana</th>
              <th className="p-3.5 text-left">Keterangan</th>
              <th className="p-3.5 text-right">Nominal</th>
              <th className="p-3.5 text-left">Status Verifikasi</th>
              {canVerify && <th className="p-3.5 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50">
                <td className="p-3.5 whitespace-nowrap">
                  <div className="font-mono text-xs text-slate-500">{tx.id}</div>
                  <div className="text-xs font-medium text-slate-800">{tx.date}</div>
                </td>
                <td className="p-3.5 whitespace-nowrap">
                  <div className="font-medium text-slate-900">{tx.category}</div>
                  <div className="text-xs text-slate-500">Dana {tx.fund}</div>
                </td>
                <td className="p-3.5">
                  <div className="text-slate-800">{tx.description}</div>
                  <div className="text-xs text-slate-500">
                    Dicatat: {tx.recordedBy}
                    {tx.receiptRef ? ` · Bukti: ${tx.receiptRef}` : ''}
                  </div>
                </td>
                <td className="p-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-slate-900">
                  {formatRupiah(tx.amount)}
                </td>
                <td className="p-3.5 whitespace-nowrap">
                  <div className="text-xs font-semibold text-slate-800">{tx.status}</div>
                  {tx.verifiedBy && (
                    <div className="text-[11px] text-slate-500">oleh {tx.verifiedBy}</div>
                  )}
                </td>
                {canVerify && (
                  <td className="p-3.5 text-right whitespace-nowrap">
                    {tx.status === 'Menunggu' && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Verifikasi ${tx.id}`}
                          onClick={() => handleVerify(tx, 'Terverifikasi')}
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Setujui</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Tolak ${tx.id}`}
                          onClick={() => handleVerify(tx, 'Ditolak')}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tolak</span>
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-slate-500">
                  Belum ada transaksi untuk filter dana ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FinancialReportView({ state }: { state: SmartMosqueState }) {
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const summary = useMemo(
    () =>
      computeFinancialSummary(state.transactions, state.openingBalances, {
        includeUnverified: !onlyVerified,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    [state.transactions, state.openingBalances, onlyVerified, startDate, endDate]
  );

  const currentYear = new Date().getUTCFullYear();
  const series = useMemo(
    () => buildMonthlyCashflowSeries(state.transactions, currentYear),
    [state.transactions, currentYear]
  );

  function handleExportCsv() {
    const csv = transactionsToCsv(state.transactions);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Keuangan_Masjid_Nurul_Hidayah_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Laporan Keuangan Multi-Dana</h2>
          <p className="text-sm text-slate-600">
            Saldo akhir = Saldo awal + Pemasukan − Pengeluaran
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Excel/CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center gap-4 no-print">
        <label className="text-xs font-medium text-slate-600 flex items-center gap-2">
          <span>Dari:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="text-xs font-medium text-slate-600 flex items-center gap-2">
          <span>Sampai:</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyVerified}
            onChange={(e) => setOnlyVerified(e.target.checked)}
            className="h-4 w-4 rounded accent-[#047857]"
          />
          <span>Hanya transaksi terverifikasi</span>
        </label>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Saldo Awal</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
            {formatRupiah(summary.openingBalance)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Total Pemasukan</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700">
            {formatRupiah(summary.totalIncome)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Total Pengeluaran</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-700">
            {formatRupiah(summary.totalExpense)}
          </div>
        </div>
        <div className="rounded-xl border border-[#047857]/30 bg-emerald-50/50 p-5">
          <div className="text-xs font-semibold text-[#064E3B]">Saldo Akhir</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#064E3B]">
            {formatRupiah(summary.endingBalance)}
          </div>
        </div>
      </div>

      {/* Fund Segregation Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">Jenis Dana</th>
              <th className="p-3.5 text-right">Saldo Awal</th>
              <th className="p-3.5 text-right">Pemasukan</th>
              <th className="p-3.5 text-right">Pengeluaran</th>
              <th className="p-3.5 text-right">Saldo Akhir</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.byFund.map((f) => (
              <tr key={f.fund} className="hover:bg-slate-50">
                <td className="p-3.5 font-semibold text-slate-900">Dana {f.fund}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatRupiah(f.openingBalance)}</td>
                <td className="p-3.5 text-right font-mono tabular-nums text-emerald-700">
                  {formatRupiah(f.totalIncome)}
                </td>
                <td className="p-3.5 text-right font-mono tabular-nums text-amber-700">
                  {formatRupiah(f.totalExpense)}
                </td>
                <td className="p-3.5 text-right font-mono font-bold tabular-nums text-[#064E3B]">
                  {formatRupiah(f.endingBalance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Real Chart.js Visuals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
            Grafik Arus Kas Bulanan ({currentYear})
          </h3>
          <MonthlyCashflowChart labels={series.labels} income={series.income} expense={series.expense} />
        </div>
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
            Komposisi Saldo per Dana
          </h3>
          <FundAllocationChart byFund={summary.byFund} />
        </div>
      </div>
    </div>
  );
}
