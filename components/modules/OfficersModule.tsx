'use client';

import React, { useState } from 'react';
import { Plus, CheckCircle2, Trash2 } from 'lucide-react';
import { generateId } from '@/lib/store';
import type { DutyScheduleRecord, OfficerRecord, OfficerType, SmartMosqueState } from '@/lib/types';

const OFFICER_TYPES: OfficerType[] = ['Imam', 'Muazin', 'Khatib', 'Penceramah', 'Marbot', 'Pengurus'];

export function OfficersView({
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
  const [filterType, setFilterType] = useState<'Semua' | OfficerType>('Semua');
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState({
    type: 'Imam' as OfficerType,
    fullName: '',
    title: '',
    phone: '',
    specialization: '',
    notes: '',
  });

  const filtered =
    filterType === 'Semua'
      ? state.officers
      : state.officers.filter((o) => o.type === filterType);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft.fullName.trim()) return;
    const initials = draft.fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    const record: OfficerRecord = {
      id: generateId('OFC'),
      type: draft.type,
      fullName: draft.fullName.trim(),
      title: draft.title.trim() || draft.type,
      phone: draft.phone.trim(),
      specialization: draft.specialization.trim(),
      status: 'Aktif',
      photoInitials: initials || 'NH',
      notes: draft.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      officers: [record, ...prev.officers],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Petugas',
          action: 'Tambah Petugas',
          detail: `${record.type} - ${record.fullName}`,
        },
        ...prev.auditLogs,
      ],
    }));
    setDraft({ type: 'Imam', fullName: '', title: '', phone: '', specialization: '', notes: '' });
    setFormOpen(false);
  }

  function handleDelete(officer: OfficerRecord) {
    if (!canEdit) return;
    if (!window.confirm(`Hapus petugas "${officer.fullName}"?`)) return;
    onUpdateState((prev) => ({
      ...prev,
      officers: prev.officers.filter((o) => o.id !== officer.id),
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Petugas',
          action: 'Hapus Petugas',
          detail: officer.fullName,
        },
        ...prev.auditLogs,
      ],
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Database Imam & Petugas</h2>
          <p className="text-sm text-slate-600">
            Imam, muazin, khatib, penceramah, marbot, dan pengurus DKM
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Petugas</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(['Semua', ...OFFICER_TYPES] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              filterType === t
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {formOpen && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900">Tambah Data Petugas</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="text-sm font-medium text-slate-700">
              Kategori
              <select
                value={draft.type}
                onChange={(e) => setDraft({ ...draft, type: e.target.value as OfficerType })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {OFFICER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nama Lengkap
              <input
                required
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Ust. Fulan"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Jabatan / Gelar
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Imam Rawatib"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nomor HP
              <input
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                placeholder="0812-xxxx-xxxx"
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Keahlian / Spesialisasi
              <input
                value={draft.specialization}
                onChange={(e) => setDraft({ ...draft, specialization: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Tahsin, Qiraat, Fiqih"
              />
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((o) => (
          <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-5 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#064E3B] font-display text-sm font-bold text-[#E2C25F]">
              {o.photoInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">
                    {o.type} · {o.status}
                  </div>
                  <h3 className="font-semibold text-slate-900 truncate">{o.fullName}</h3>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    aria-label={`Hapus ${o.fullName}`}
                    onClick={() => handleDelete(o)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1">{o.title}</p>
              <p className="text-xs font-mono text-slate-500 mt-1">{o.phone || '-'}</p>
              {o.specialization && (
                <p className="text-xs text-slate-500 mt-1.5">{o.specialization}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DutyScheduleView({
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
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState({
    date: new Date().toISOString().slice(0, 10),
    category: 'Jumat' as DutyScheduleRecord['category'],
    prayerOrSession: 'Salat Jumat',
    imamId: state.officers.find((o) => o.type === 'Imam')?.id || '',
    muazinId: state.officers.find((o) => o.type === 'Muazin')?.id || '',
    khateebId: state.officers.find((o) => o.type === 'Khatib')?.id || '',
    speakerId: '',
    notes: '',
  });

  const getName = (id?: string) => state.officers.find((o) => o.id === id)?.fullName || '-';
  const imams = state.officers.filter((o) => o.type === 'Imam' || o.type === 'Khatib');
  const muazins = state.officers.filter((o) => o.type === 'Muazin');
  const khateebs = state.officers.filter((o) => o.type === 'Khatib' || o.type === 'Penceramah');

  function addDuty(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    const rec: DutyScheduleRecord = {
      id: generateId('DUT'),
      ...draft,
      attendanceStatus: 'Dijadwalkan',
      approved: false,
      updatedAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      dutySchedules: [rec, ...prev.dutySchedules],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Jadwal Tugas',
          action: 'Tambah Jadwal',
          detail: `${rec.category} ${rec.date} - ${rec.prayerOrSession}`,
        },
        ...prev.auditLogs,
      ],
    }));
    setFormOpen(false);
  }

  function updateDuty(id: string, patch: Partial<DutyScheduleRecord>, actionLabel: string) {
    if (!canEdit) return;
    onUpdateState((prev) => ({
      ...prev,
      dutySchedules: prev.dutySchedules.map((d) =>
        d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
      ),
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Jadwal Tugas',
          action: actionLabel,
          detail: `Jadwal ${id}`,
        },
        ...prev.auditLogs,
      ],
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Jadwal Tugas & Penggantian Imam</h2>
          <p className="text-sm text-slate-600">
            Hanya petugas yang sudah disetujui yang otomatis ditampilkan pada layar TV masjid.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Buat Jadwal Baru</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={addDuty} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  setDraft({ ...draft, category: e.target.value as DutyScheduleRecord['category'] })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Harian">Harian</option>
                <option value="Jumat">Jumat</option>
                <option value="Tarawih">Tarawih</option>
                <option value="Kajian">Kajian</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Sesi / Waktu
              <input
                required
                value={draft.prayerOrSession}
                onChange={(e) => setDraft({ ...draft, prayerOrSession: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Imam
              <select
                value={draft.imamId}
                onChange={(e) => setDraft({ ...draft, imamId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- Pilih Imam --</option>
                {imams.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Muazin
              <select
                value={draft.muazinId}
                onChange={(e) => setDraft({ ...draft, muazinId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- Pilih Muazin --</option>
                {muazins.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Khatib / Penceramah
              <select
                value={draft.khateebId}
                onChange={(e) => setDraft({ ...draft, khateebId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- Opsional --</option>
                {khateebs.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.fullName}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
            >
              Simpan Jadwal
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
            <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
              <th className="p-3.5 text-left">Tanggal / Sesi</th>
              <th className="p-3.5 text-left">Imam Utama</th>
              <th className="p-3.5 text-left">Imam Pengganti</th>
              <th className="p-3.5 text-left">Muazin</th>
              <th className="p-3.5 text-left">Kehadiran</th>
              <th className="p-3.5 text-left">Persetujuan TV</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.dutySchedules.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="p-3.5">
                  <div className="font-mono text-xs text-slate-500">{d.date} · {d.category}</div>
                  <div className="font-medium text-slate-900">{d.prayerOrSession}</div>
                </td>
                <td className="p-3.5">{getName(d.imamId)}</td>
                <td className="p-3.5">
                  {canEdit ? (
                    <select
                      aria-label={`Imam pengganti untuk ${d.prayerOrSession}`}
                      value={d.substituteImamId || ''}
                      onChange={(e) =>
                        updateDuty(
                          d.id,
                          {
                            substituteImamId: e.target.value || undefined,
                            attendanceStatus: e.target.value ? 'Digantikan' : 'Dijadwalkan',
                          },
                          'Penunjukan Imam Pengganti'
                        )
                      }
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                    >
                      <option value="">Tidak digantikan</option>
                      {imams.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.fullName}
                        </option>
                      ))}
                    </select>
                  ) : (
                    getName(d.substituteImamId)
                  )}
                </td>
                <td className="p-3.5">{getName(d.muazinId)}</td>
                <td className="p-3.5 text-xs text-slate-700">{d.attendanceStatus}</td>
                <td className="p-3.5">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => updateDuty(d.id, { approved: !d.approved }, 'Ubah Persetujuan TV')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      d.approved
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{d.approved ? 'Disetujui' : 'Draft'}</span>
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
