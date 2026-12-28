'use client';

import React, { useState } from 'react';
import { Tv, Lock, ArrowRight } from 'lucide-react';
import { getDemoHintPassword } from '@/lib/store';
import type { RoleName } from '@/lib/types';

const DEMO_ACCOUNTS: Array<{ username: string; role: RoleName; label: string }> = [
  { username: 'admin', role: 'Super Admin', label: 'Super Admin' },
  { username: 'ketua', role: 'Ketua DKM', label: 'Ketua DKM' },
  { username: 'bendahara', role: 'Bendahara', label: 'Bendahara' },
  { username: 'operatortv', role: 'Operator TV', label: 'Operator TV' },
  { username: 'jamaah', role: 'Viewer', label: 'Viewer Jamaah' },
];

export function LoginView({
  mosqueName,
  onLogin,
  onOpenTv,
}: {
  mosqueName: string;
  onLogin: (username: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  onOpenTv: () => void;
}) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState(getDemoHintPassword('admin'));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await onLogin(username, password);
      if (!res.ok) setError(res.message || 'Login gagal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#F6F9F7]">
      {/* Left Architectural Showcase */}
      <div className="relative lg:col-span-7 hidden lg:flex flex-col justify-between p-12 text-white overflow-hidden bg-[#064E3B]">
        <img
          src="/images/mosque-hero.jpg"
          alt="Arsitektur Masjid Nurul Hidayah Jakarta"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#04241D]/95 via-[#04241D]/55 to-[#04241D]/45" />
        <div className="absolute inset-0 islamic-lattice opacity-35" />

        <div className="relative z-10 flex items-center gap-3.5">
          <img
            src="/images/mosque-logo.jpg"
            alt="Logo Masjid Nurul Hidayah"
            referrerPolicy="no-referrer"
            className="h-12 w-12 rounded-xl object-cover ring-1 ring-[#C59B27]/60"
          />
          <div>
            <div className="font-display text-lg font-bold tracking-tight">SMART MOSQUE</div>
            <div className="text-xs text-[#E2C25F]">{mosqueName}</div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="font-display text-4xl xl:text-5xl font-bold leading-tight text-balance">
            Pusat Informasi Digital & Administrasi DKM Terintegrasi
          </h1>
          <p className="mt-4 text-base text-emerald-100/90 leading-relaxed">
            Jadwal salat astronomis metode Muhammadiyah, countdown azan dan iqomah otomatis,
            keuangan multi-dana transparan, serta tampilan digital signage siap pakai untuk Android TV.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-emerald-100/80 border-t border-white/15 pt-6">
          <span>Jakarta, Indonesia · Asia/Jakarta (WIB)</span>
          <span>Kompatibel Google Apps Script & Google Sheets</span>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="lg:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-14 bg-white">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img
              src="/images/mosque-logo.jpg"
              alt="Logo Masjid Nurul Hidayah"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-lg object-cover"
            />
            <div>
              <div className="font-display text-base font-bold text-[#064E3B]">SMART MOSQUE</div>
              <div className="text-xs text-slate-600">{mosqueName}</div>
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold text-slate-900">Masuk Dashboard DKM</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Gunakan akun pengurus untuk mengelola jadwal, keuangan, dan tampilan TV masjid.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-sm font-medium text-slate-700">
                Username
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#064E3B] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Memeriksa...' : 'Masuk ke Sistem'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-xs font-medium text-slate-500 mb-2.5">
              Pilih cepat akun pengujian (ter-hash SHA-256 + salt):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword(getDemoHintPassword(acc.username));
                    setError('');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-[#047857]/50 hover:bg-emerald-50 hover:text-[#064E3B] whitespace-nowrap"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={onOpenTv}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#C59B27]/60 bg-[#FFFDF6] px-4 py-2.5 text-sm font-semibold text-[#7A5B0B] transition hover:bg-[#FEF8E2]"
            >
              <Tv className="h-4 w-4" aria-hidden="true" />
              <span>Buka Layar Android TV (?view=tv)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
