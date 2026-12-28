'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { generateId } from '@/lib/store';
import { formatRupiah } from '@/lib/finance-utils';
import type { DocumentRecord, InventoryRecord, MaintenanceRecord, SmartMosqueState } from '@/lib/types';

export function InventoryView({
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
    itemCode: '',
    name: '',
    category: 'Audio & Multimedia',
    quantity: 1,
    unit: 'Unit',
    condition: 'Baik' as InventoryRecord['condition'],
    location: 'Ruang Utama',
    loanedTo: '',
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft.name.trim()) return;
    const rec: InventoryRecord = {
      id: generateId('INV'),
      ...draft,
      itemCode: draft.itemCode.trim() || `BRG-${state.inventory.length + 1}`,
      updatedAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      inventory: [rec, ...prev.inventory],
      auditLogs: [
        {
          id: generateId('LOG'),
          timestamp: new Date().toISOString(),
          user: actorName,
          role: actorRole,
          module: 'Inventaris',
          action: 'Tambah Inventaris',
          detail: `${rec.itemCode} ${rec.name}`,
        },
        ...prev.auditLogs,
      ],
    }));
    setDraft({ ...draft, itemCode: '', name: '', loanedTo: '' });
    setFormOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Inventaris & Peminjaman</h2>
          <p className="text-sm text-slate-600">Pendataan aset tetap, kondisi barang, dan status peminjaman</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Barang</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input required placeholder="Nama barang" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input placeholder="Kode (opsional)" value={draft.itemCode} onChange={(e) => setDraft({ ...draft, itemCode: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          <input placeholder="Lokasi" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input type="number" min={1} value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          <select value={draft.condition} onChange={(e) => setDraft({ ...draft, condition: e.target.value as InventoryRecord['condition'] })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option>Baik</option>
            <option>Perlu Perbaikan</option>
            <option>Rusak</option>
          </select>
          <button type="submit" className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white">Simpan</button>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">Kode / Nama Barang</th>
              <th className="p-3.5 text-left">Kategori</th>
              <th className="p-3.5 text-right">Jumlah</th>
              <th className="p-3.5 text-left">Kondisi</th>
              <th className="p-3.5 text-left">Lokasi / Peminjam</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.inventory.map((i) => (
              <tr key={i.id} className="hover:bg-slate-50">
                <td className="p-3.5">
                  <div className="font-mono text-xs text-slate-500">{i.itemCode}</div>
                  <div className="font-medium text-slate-900">{i.name}</div>
                </td>
                <td className="p-3.5 text-xs text-slate-600">{i.category}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{i.quantity} {i.unit}</td>
                <td className="p-3.5 text-xs font-medium text-slate-800">{i.condition}</td>
                <td className="p-3.5 text-xs text-slate-600">
                  {i.location}
                  {i.loanedTo ? ` · Dipinjam: ${i.loanedTo}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MaintenanceView({
  state,
  canEdit,
  onUpdateState,
}: {
  state: SmartMosqueState;
  canEdit: boolean;
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState({
    title: '',
    assetName: '',
    date: new Date().toISOString().slice(0, 10),
    cost: 0,
    vendorOrPic: '',
    notes: '',
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft.title.trim()) return;
    const rec: MaintenanceRecord = {
      id: generateId('MNT'),
      ...draft,
      status: 'Dijadwalkan',
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({ ...prev, maintenance: [rec, ...prev.maintenance] }));
    setDraft({ ...draft, title: '', assetName: '', cost: 0, vendorOrPic: '', notes: '' });
    setFormOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Pemeliharaan Sarana Masjid</h2>
          <p className="text-sm text-slate-600">Jadwal servis, perbaikan fasilitas, dan estimasi biaya</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Jadwal</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input required placeholder="Judul pekerjaan" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input placeholder="Nama fasilitas / aset" value={draft.assetName} onChange={(e) => setDraft({ ...draft, assetName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input type="number" placeholder="Biaya (Rp)" value={draft.cost} onChange={(e) => setDraft({ ...draft, cost: Number(e.target.value) })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input placeholder="Vendor / PIC" value={draft.vendorOrPic} onChange={(e) => setDraft({ ...draft, vendorOrPic: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white">Simpan</button>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">Pekerjaan & Aset</th>
              <th className="p-3.5 text-left">Tanggal</th>
              <th className="p-3.5 text-left">Vendor / PIC</th>
              <th className="p-3.5 text-right">Biaya</th>
              <th className="p-3.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.maintenance.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <td className="p-3.5">
                  <div className="font-medium text-slate-900">{m.title}</div>
                  <div className="text-xs text-slate-500">{m.assetName}</div>
                </td>
                <td className="p-3.5 font-mono text-xs">{m.date}</td>
                <td className="p-3.5 text-xs text-slate-700">{m.vendorOrPic}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatRupiah(m.cost)}</td>
                <td className="p-3.5 text-xs font-semibold text-slate-800">{m.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DkmAdminView({ state }: { state: SmartMosqueState }) {
  const pengurus = state.officers.filter((o) => o.type === 'Pengurus' || o.type === 'Marbot');
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Struktur & Administrasi DKM</h2>
        <p className="text-sm text-slate-600">{state.mosqueSettings.mosqueName} · {state.mosqueSettings.city}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pengurus.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-[#8B6B12] font-semibold">{p.title}</div>
            <div className="font-display text-lg font-bold text-slate-900 mt-1">{p.fullName}</div>
            <div className="text-xs text-slate-500 mt-1">{p.specialization}</div>
            <div className="text-xs font-mono text-slate-600 mt-2">{p.phone}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DocumentsView({
  state,
  canEdit,
  onUpdateState,
}: {
  state: SmartMosqueState;
  canEdit: boolean;
  onUpdateState: (updater: (prev: SmartMosqueState) => SmartMosqueState) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState({
    docNumber: '',
    kind: 'Surat Keluar' as DocumentRecord['kind'],
    date: new Date().toISOString().slice(0, 10),
    subject: '',
    counterparty: '',
    summary: '',
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft.subject.trim()) return;
    const rec: DocumentRecord = {
      id: generateId('DOC'),
      ...draft,
      docNumber: draft.docNumber.trim() || `DOC/${state.documents.length + 1}/2026`,
      status: 'Arsip',
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({ ...prev, documents: [rec, ...prev.documents] }));
    setDraft({ ...draft, docNumber: '', subject: '', counterparty: '', summary: '' });
    setFormOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Surat, Notulen & Pengaduan</h2>
          <p className="text-sm text-slate-600">Arsip surat masuk, surat keluar, notulen rapat, dokumentasi, dan masukan jamaah</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Catat Dokumen</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as DocumentRecord['kind'] })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option>Surat Masuk</option>
            <option>Surat Keluar</option>
            <option>Notulen Rapat</option>
            <option>Pengaduan Jamaah</option>
            <option>Dokumentasi</option>
          </select>
          <input placeholder="Nomor Surat" value={draft.docNumber} onChange={(e) => setDraft({ ...draft, docNumber: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input required placeholder="Perihal / Subjek" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
          <input placeholder="Pengirim / Tujuan" value={draft.counterparty} onChange={(e) => setDraft({ ...draft, counterparty: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <textarea rows={2} placeholder="Ringkasan isi" value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3" />
          <button type="submit" className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white w-fit">Simpan</button>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">Nomor & Jenis</th>
              <th className="p-3.5 text-left">Perihal</th>
              <th className="p-3.5 text-left">Pihak Terkait</th>
              <th className="p-3.5 text-left">Tanggal</th>
              <th className="p-3.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.documents.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="p-3.5 whitespace-nowrap">
                  <div className="font-mono text-xs text-slate-500">{d.docNumber}</div>
                  <div className="text-xs font-medium text-slate-800">{d.kind}</div>
                </td>
                <td className="p-3.5">
                  <div className="font-medium text-slate-900">{d.subject}</div>
                  <div className="text-xs text-slate-500">{d.summary}</div>
                </td>
                <td className="p-3.5 text-xs text-slate-700">{d.counterparty}</td>
                <td className="p-3.5 font-mono text-xs whitespace-nowrap">{d.date}</td>
                <td className="p-3.5 text-xs font-semibold text-slate-800">{d.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AuditLogsView({ state }: { state: SmartMosqueState }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Audit Log Aktivitas Sistem</h2>
        <p className="text-sm text-slate-600">Rekam jejak seluruh perubahan data sensitif dan hak akses</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="p-3.5 text-left">Waktu</th>
              <th className="p-3.5 text-left">Pengguna / Role</th>
              <th className="p-3.5 text-left">Modul / Aksi</th>
              <th className="p-3.5 text-left">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.auditLogs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-mono text-xs whitespace-nowrap text-slate-600">
                  {new Date(l.timestamp).toLocaleString('id-ID')}
                </td>
                <td className="p-3.5 whitespace-nowrap">
                  <div className="font-medium text-slate-900">{l.user}</div>
                  <div className="text-xs text-slate-500">{l.role}</div>
                </td>
                <td className="p-3.5 whitespace-nowrap">
                  <div className="text-xs font-semibold text-[#064E3B]">{l.module}</div>
                  <div className="text-xs text-slate-700">{l.action}</div>
                </td>
                <td className="p-3.5 text-xs text-slate-600">{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
