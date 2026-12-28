'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';

const SHEETS_24 = [
  ['1', 'Settings', 'Profil masjid, rekening donasi, interval TV, tema'],
  ['2', 'Users', 'Akun pengguna, salt, SHA-256 passwordHash, role'],
  ['3', 'Roles', 'Matriks izin RBAC 7 role pengurus'],
  ['4', 'PrayerSettings', 'Koordinat, timezone, Muhammadiyah, ihtiyat, koreksi'],
  ['5', 'PrayerSchedule', 'Riwayat/cache jadwal salat harian & bulanan'],
  ['6', 'IqomahSettings', 'Jeda iqomah per waktu salat & override TV'],
  ['7', 'Imam', 'Database imam rawatib & imam besar'],
  ['8', 'Muazin', 'Database muazin & bilal'],
  ['9', 'Khateeb', 'Database khatib Jumat'],
  ['10', 'Speakers', 'Database penceramah kajian'],
  ['11', 'DutySchedule', 'Jadwal tugas, imam pengganti, approval TV'],
  ['12', 'HijriCalendar', 'Konversi & koreksi tanggal Hijriah'],
  ['13', 'IslamicEvents', 'Hari besar Islam & puasa sunnah + verifikasi'],
  ['14', 'Income', 'Pemasukan multi-dana + verifikasi Bendahara/Ketua'],
  ['15', 'Expenses', 'Pengeluaran multi-dana + verifikasi Bendahara/Ketua'],
  ['16', 'Donations', 'Program donasi khusus & wakaf'],
  ['17', 'CashBalance', 'Saldo awal per dana (Operasional/Zakat/Wakaf/Sosial/Amanah)'],
  ['18', 'Activities', 'Jadwal kajian, Ramadan, Tarawih, sosial, kurban'],
  ['19', 'Announcements', 'Pengumuman prioritas & running text TV'],
  ['20', 'Inventory', 'Inventaris & status peminjaman barang'],
  ['21', 'Maintenance', 'Jadwal & biaya pemeliharaan sarana'],
  ['22', 'Attendance', 'Kehadiran petugas ibadah'],
  ['23', 'Documents', 'Surat masuk/keluar, notulen rapat, pengaduan'],
  ['24', 'AuditLogs', 'Audit trail keamanan setiap perubahan data'],
];

const FILE_KEYS = ['Code.gs', 'index.html', 'Styles.html', 'Scripts.html', 'PANDUAN.md'] as const;
type TabKey = (typeof FILE_KEYS)[number] | 'Schema';

export function GasExportView() {
  const [files, setFiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('Code.gs');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/gas')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.files) setFiles(data.files);
        else setError(data.error || 'Gagal memuat file.');
      })
      .catch(() => {
        if (active) setError('Tidak dapat terhubung ke endpoint paket Google Apps Script.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentContent = activeTab !== 'Schema' ? files[activeTab] || '' : '';

  async function handleCopy() {
    if (!currentContent) return;
    await navigator.clipboard.writeText(currentContent);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload(filename: string) {
    const content = files[filename];
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Paket Google Apps Script Siap Deploy
          </h2>
          <p className="text-sm text-slate-600">
            Seluruh kode backend <code>Code.gs</code>, <code>index.html</code>, <code>Styles.html</code>, <code>Scripts.html</code>, skema 24 sheet Google Sheets, dan panduan pemasangan.
          </p>
        </div>
        {activeTab !== 'Schema' && currentContent && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload(activeTab)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh {activeTab}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {([...FILE_KEYS, 'Schema'] as TabKey[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              activeTab === tab
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab === 'Schema' ? 'Skema 24 Sheet' : tab}
          </button>
        ))}
      </div>

      {activeTab === 'Schema' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="p-3 text-left w-12">No</th>
                <th className="p-3 text-left">Nama Sheet</th>
                <th className="p-3 text-left">Fungsi & Relasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SHEETS_24.map(([no, name, desc]) => (
                <tr key={name} className="hover:bg-slate-50">
                  <td className="p-3 font-mono text-xs text-slate-500">{no}</td>
                  <td className="p-3 font-mono text-xs font-semibold text-[#064E3B]">{name}</td>
                  <td className="p-3 text-xs text-slate-700">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-[#0B1F1A] text-emerald-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-emerald-200">
            <span className="font-mono font-semibold">{activeTab}</span>
            <span className="font-mono">
              {loading ? 'Memuat...' : `${currentContent.split('\n').length} baris`}
            </span>
          </div>
          {error ? (
            <div className="p-6 text-sm text-amber-300">{error}</div>
          ) : (
            <pre className="max-h-[600px] overflow-auto p-4 font-mono text-xs leading-relaxed text-emerald-50/95">
              <code>{loading ? 'Memuat source code...' : currentContent}</code>
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
