'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { generateId } from '@/lib/store';
import type { ActivityRecord, AnnouncementRecord, SmartMosqueState } from '@/lib/types';

export function ActivitiesView({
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
    title: '',
    category: 'Kajian Rutin' as ActivityRecord['category'],
    date: new Date().toISOString().slice(0, 10),
    time: '18:30 WIB',
    speaker: '',
    pic: actorName,
    location: 'Ruang Utama Masjid',
    description: '',
  });

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft.title.trim()) return;
    const rec: ActivityRecord = {
      id: generateId('ACT'),
      ...draft,
      title: draft.title.trim(),
      status: 'Terjadwal',
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      activities: [rec, ...prev.activities],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Kegiatan',
          action: 'Tambah Kegiatan',
          detail: rec.title,
        },
        ...prev.auditLogs,
      ],
    }));
    setDraft({ ...draft, title: '', speaker: '', description: '' });
    setFormOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Kegiatan & Kajian Masjid</h2>
          <p className="text-sm text-slate-600">
            Kajian rutin, Subuh, Jumat, Ramadan, Tarawih, tadarus, sosial, zakat fitrah, dan kurban
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Kegiatan</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={handleSave} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Nama / Tema Kegiatan
              <input
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Kategori
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as ActivityRecord['category'] })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {[
                  'Kajian Rutin',
                  'Kajian Subuh',
                  'Kajian Jumat',
                  'Ramadan',
                  'Tarawih',
                  'Tadarus',
                  'PHBI',
                  'Sosial',
                  'Zakat Fitrah',
                  'Kurban',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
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
              Waktu
              <input
                value={draft.time}
                onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Penceramah / Pemateri
              <input
                value={draft.speaker}
                onChange={(e) => setDraft({ ...draft, speaker: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-3">
              Deskripsi
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.activities.map((a) => (
          <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500">
                  {a.category} · {a.status} · {a.date} · {a.time}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 mt-1">{a.title}</h3>
              </div>
              {canEdit && (
                <button
                  type="button"
                  aria-label={`Hapus ${a.title}`}
                  onClick={() => {
                    if (window.confirm(`Hapus kegiatan "${a.title}"?`)) {
                      onUpdateState((prev) => ({
                        ...prev,
                        activities: prev.activities.filter((x) => x.id !== a.id),
                      }));
                    }
                  }}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <p className="text-sm text-slate-600">{a.description}</p>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
              <span>Penceramah: <strong className="text-slate-700">{a.speaker || '-'}</strong></span>
              <span>Lokasi: {a.location}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnnouncementsView({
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
    title: '',
    content: '',
    category: 'Running Text' as AnnouncementRecord['category'],
    priority: 'Tinggi' as AnnouncementRecord['priority'],
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '2027-12-31',
    durationSec: 12,
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft.title.trim()) return;
    const rec: AnnouncementRecord = {
      id: generateId('ANN'),
      ...draft,
      active: true,
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      announcements: [rec, ...prev.announcements],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Pengumuman',
          action: 'Tambah Pengumuman',
          detail: `${rec.priority} - ${rec.title}`,
        },
        ...prev.auditLogs,
      ],
    }));
    setDraft({ ...draft, title: '', content: '' });
    setFormOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Pengumuman & Running Text TV
          </h2>
          <p className="text-sm text-slate-600">
            Pengumuman berprioritas Tinggi otomatis muncul di awal teks berjalan layar Android TV.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Buat Pengumuman</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Judul
              <input
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Kategori
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as AnnouncementRecord['category'] })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {[
                  'Running Text',
                  'Kegiatan',
                  'Jumat',
                  'Donasi',
                  'Kehilangan',
                  'Sosial',
                  'Ramadan',
                  'Idulfitri',
                  'Iduladha',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Prioritas
              <select
                value={draft.priority}
                onChange={(e) =>
                  setDraft({ ...draft, priority: e.target.value as AnnouncementRecord['priority'] })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Tinggi">Tinggi</option>
                <option value="Sedang">Sedang</option>
                <option value="Rendah">Rendah</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-4">
              Isi Pengumuman
              <textarea
                required
                rows={2}
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Mulai Tampil
              <input
                type="date"
                value={draft.startDate}
                onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Berakhir
              <input
                type="date"
                value={draft.endDate}
                onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
            >
              Terbitkan ke TV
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
              <th className="p-3.5 text-left">Judul & Isi</th>
              <th className="p-3.5 text-left">Kategori / Prioritas</th>
              <th className="p-3.5 text-left">Periode Tampil</th>
              <th className="p-3.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.announcements.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="p-3.5 max-w-lg">
                  <div className="font-semibold text-slate-900">{a.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{a.content}</div>
                </td>
                <td className="p-3.5 whitespace-nowrap">
                  <div className="text-xs font-medium text-slate-800">{a.category}</div>
                  <div className="text-xs text-slate-500">Prioritas {a.priority}</div>
                </td>
                <td className="p-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                  {a.startDate} s/d {a.endDate}
                </td>
                <td className="p-3.5 whitespace-nowrap">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        announcements: prev.announcements.map((x) =>
                          x.id === a.id ? { ...x, active: !x.active } : x
                        ),
                      }))
                    }
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold border ${
                      a.active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {a.active ? 'Aktif' : 'Nonaktif'}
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
