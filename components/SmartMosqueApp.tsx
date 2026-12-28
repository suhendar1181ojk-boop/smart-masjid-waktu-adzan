'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Tv,
  Clock,
  Timer,
  Sparkles,
  Users,
  CalendarClock,
  Calendar,
  TrendingUp,
  TrendingDown,
  FileBarChart2,
  CalendarDays,
  Megaphone,
  Package,
  Wrench,
  Building2,
  FileText,
  History,
  Settings,
  MonitorCog,
  UserCog,
  FileCode2,
  LogOut,
  Menu,
  X,
  WifiOff,
} from 'lucide-react';
import {
  canAccessRoute,
  canControlIqomah,
  canManageFinance,
  canManageSettings,
  canManageUsers,
  canVerifyFinance,
  hashPasswordWithSalt,
} from '@/lib/auth-security';
import {
  ensureSeedHashes,
  loadMosqueState,
  loadSession,
  saveMosqueState,
  saveSession,
  STORAGE_KEY,
  type ActiveSession,
} from '@/lib/store';
import type { AppRoute, SmartMosqueState } from '@/lib/types';
import { LoginView } from './LoginView';
import { MasjidTvDisplay } from './MasjidTvDisplay';
import { DashboardView } from './modules/DashboardView';
import { IqomahControlView, PrayerScheduleView } from './modules/PrayerModule';
import { DoaZikirView } from './modules/DoaZikirModule';
import { DutyScheduleView, OfficersView } from './modules/OfficersModule';
import { HijriCalendarView } from './modules/HijriModule';
import { FinanceLedgerView, FinancialReportView } from './modules/FinanceModule';
import { ActivitiesView, AnnouncementsView } from './modules/CommunityModule';
import {
  AuditLogsView,
  DkmAdminView,
  DocumentsView,
  InventoryView,
  MaintenanceView,
} from './modules/AdminOpsModule';
import { MosqueSettingsView, UsersManagementView } from './modules/SettingsModule';
import { GasExportView } from './modules/GasExportModule';

interface NavGroup {
  label: string;
  items: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Utama',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'tv', label: 'Masjid TV', icon: Tv },
      { id: 'prayer-schedule', label: 'Jadwal Salat', icon: Clock },
      { id: 'iqomah', label: 'Azan & Iqomah', icon: Timer },
      { id: 'doa-zikir', label: 'Doa & Zikir', icon: Sparkles },
      { id: 'hijri-calendar', label: 'Kalender Hijriah', icon: Calendar },
    ],
  },
  {
    label: 'Petugas & Jamaah',
    items: [
      { id: 'officers', label: 'Imam & Petugas', icon: Users },
      { id: 'duty-schedule', label: 'Jadwal Tugas', icon: CalendarClock },
      { id: 'activities', label: 'Kegiatan & Kajian', icon: CalendarDays },
      { id: 'announcements', label: 'Pengumuman TV', icon: Megaphone },
    ],
  },
  {
    label: 'Keuangan Masjid',
    items: [
      { id: 'income', label: 'Pemasukan', icon: TrendingUp },
      { id: 'expenses', label: 'Pengeluaran', icon: TrendingDown },
      { id: 'financial-report', label: 'Laporan Keuangan', icon: FileBarChart2 },
    ],
  },
  {
    label: 'Administrasi DKM',
    items: [
      { id: 'inventory', label: 'Inventaris', icon: Package },
      { id: 'maintenance', label: 'Pemeliharaan', icon: Wrench },
      { id: 'dkm-admin', label: 'Struktur DKM', icon: Building2 },
      { id: 'documents', label: 'Surat & Notulen', icon: FileText },
      { id: 'audit-logs', label: 'Audit Log', icon: History },
    ],
  },
  {
    label: 'Sistem & Deploy',
    items: [
      { id: 'mosque-settings', label: 'Profil Masjid', icon: Settings },
      { id: 'tv-settings', label: 'Pengaturan TV', icon: MonitorCog },
      { id: 'users', label: 'Pengguna & Role', icon: UserCog },
      { id: 'gas-export', label: 'Google Apps Script', icon: FileCode2 },
    ],
  },
];

export function SmartMosqueApp({ initialViewParam }: { initialViewParam?: string }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<SmartMosqueState>(() => loadMosqueState());
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isTvMode, setIsTvMode] = useState(initialViewParam === 'tv');
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const viewParam = (params.get('view') || '').toLowerCase();
    const autostart = params.get('autostart') === '1';
    const loadedState = loadMosqueState();

    ensureSeedHashes(loadedState).then((readyState) => {
      if (!active) return;
      if (viewParam === 'tv') {
        setIsTvMode(true);
      }
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
      setState(readyState);
      saveMosqueState(readyState);

      const savedSess = loadSession();
      if (savedSess) {
        setSession(savedSess);
      } else if (autostart && readyState.users[0]) {
        const u = readyState.users[0];
        const autoSess: ActiveSession = {
          token: `auto_${Date.now()}`,
          userId: u.id,
          username: u.username,
          fullName: u.fullName,
          role: u.role,
          email: u.email,
          loggedInAt: new Date().toISOString(),
        };
        setSession(autoSess);
        saveSession(autoSess);
      }
      setHydrated(true);
    });

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY) {
        setState(loadMosqueState());
      }
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updateState = useCallback((updater: (prev: SmartMosqueState) => SmartMosqueState) => {
    setState((prev) => {
      const next = updater(prev);
      saveMosqueState(next);
      return next;
    });
  }, []);

  async function handleLogin(
    username: string,
    password: string
  ): Promise<{ ok: boolean; message?: string }> {
    const clean = username.trim().toLowerCase();
    const user = state.users.find((u) => u.username.toLowerCase() === clean);
    if (!user) return { ok: false, message: 'Pengguna tidak ditemukan.' };
    if (!user.active) return { ok: false, message: 'Akun sedang dinonaktifkan.' };

    const computed = await hashPasswordWithSalt(password, user.salt);
    if (computed !== user.passwordHash) {
      return { ok: false, message: 'Password tidak sesuai.' };
    }

    const newSess: ActiveSession = {
      token: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      email: user.email,
      loggedInAt: new Date().toISOString(),
    };
    setSession(newSess);
    saveSession(newSess);
    setRoute('dashboard');
    return { ok: true };
  }

  function handleLogout() {
    setSession(null);
    saveSession(null);
    setMobileMenuOpen(false);
  }

  function openTvView() {
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'tv');
    window.history.pushState({}, '', url.toString());
    setIsTvMode(true);
  }

  function handleNavigate(target: AppRoute) {
    if (target === 'tv') {
      openTvView();
      return;
    }
    setRoute(target);
    setMobileMenuOpen(false);
  }

  // Wait minimal paint on hydration so TV doesn't flicker login screen
  if (!hydrated && isTvMode) {
    return (
      <div className="h-screen w-screen bg-[#04241D] text-white flex items-center justify-center font-display text-xl">
        Memuat Masjid TV...
      </div>
    );
  }

  if (isTvMode) {
    return <MasjidTvDisplay state={state} isOnline={isOnline} />;
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center text-sm text-slate-600">
        Menyiapkan SMART MOSQUE Masjid Nurul Hidayah...
      </div>
    );
  }

  if (!session) {
    return (
      <LoginView
        mosqueName={state.mosqueSettings.mosqueName}
        onLogin={handleLogin}
        onOpenTv={openTvView}
      />
    );
  }

  const role = session.role;
  const activePageTitle =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === route)?.label || 'Dashboard';

  return (
    <div className="min-h-screen w-full flex bg-[#F6F9F7] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 bg-[#064E3B] text-emerald-50 border-r border-[#053D2E] sticky top-0 h-screen overflow-y-auto">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <img
            src="/images/mosque-logo.jpg"
            alt="Logo Masjid Nurul Hidayah"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg object-cover ring-1 ring-[#C59B27]/50 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-white truncate">
              SMART MOSQUE
            </div>
            <div className="text-[11px] text-[#E2C25F] truncate">
              {state.mosqueSettings.mosqueName}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-5" aria-label="Menu utama">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canAccessRoute(role, item.id));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <div className="px-3 mb-1.5 text-[11px] font-medium text-emerald-200/70">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition whitespace-nowrap ${
                          active
                            ? 'bg-white/15 font-semibold text-white'
                            : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="px-3 py-2 mb-1">
            <div className="text-xs font-semibold text-white truncate">{session.fullName}</div>
            <div className="text-[11px] text-[#E2C25F] truncate">{session.role}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-emerald-100 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-[#064E3B] text-emerald-50 h-full overflow-y-auto">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="font-display text-sm font-bold text-white">SMART MOSQUE</div>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1.5 text-emerald-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-4">
              {NAV_GROUPS.map((group) => {
                const visibleItems = group.items.filter((item) => canAccessRoute(role, item.id));
                if (visibleItems.length === 0) return null;
                return (
                  <div key={group.label}>
                    <div className="px-3 mb-1 text-[11px] font-medium text-emerald-200/70">
                      {group.label}
                    </div>
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm ${
                            route === item.id ? 'bg-white/15 font-semibold text-white' : 'text-emerald-100'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-emerald-100 hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {activePageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                <WifiOff className="h-4 w-4" aria-hidden="true" />
                <span>Mode Offline</span>
              </span>
            )}
            <button
              type="button"
              onClick={openTvView}
              className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#064E3B] whitespace-nowrap shrink-0"
            >
              <Tv className="h-4 w-4" aria-hidden="true" />
              <span>Layar TV</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {route === 'dashboard' && (
            <DashboardView state={state} onNavigate={handleNavigate} />
          )}
          {route === 'prayer-schedule' && (
            <PrayerScheduleView
              state={state}
              canEdit={canManageSettings(role)}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'iqomah' && (
            <IqomahControlView
              state={state}
              canControl={canControlIqomah(role)}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
              onOpenTv={openTvView}
            />
          )}
          {route === 'doa-zikir' && <DoaZikirView state={state} />}
          {route === 'officers' && (
            <OfficersView
              state={state}
              canEdit={role !== 'Viewer' && role !== 'Bendahara'}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'duty-schedule' && (
            <DutyScheduleView
              state={state}
              canEdit={role !== 'Viewer' && role !== 'Bendahara'}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'hijri-calendar' && (
            <HijriCalendarView
              state={state}
              canEdit={canManageSettings(role)}
              onUpdateState={updateState}
            />
          )}
          {route === 'income' && (
            <FinanceLedgerView
              kind="income"
              state={state}
              canManage={canManageFinance(role)}
              canVerify={canVerifyFinance(role)}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'expenses' && (
            <FinanceLedgerView
              kind="expense"
              state={state}
              canManage={canManageFinance(role)}
              canVerify={canVerifyFinance(role)}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'financial-report' && <FinancialReportView state={state} />}
          {route === 'activities' && (
            <ActivitiesView
              state={state}
              canEdit={role !== 'Viewer' && role !== 'Bendahara'}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'announcements' && (
            <AnnouncementsView
              state={state}
              canEdit={role !== 'Viewer' && role !== 'Bendahara'}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'inventory' && (
            <InventoryView
              state={state}
              canEdit={role !== 'Viewer'}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'maintenance' && (
            <MaintenanceView
              state={state}
              canEdit={role !== 'Viewer'}
              onUpdateState={updateState}
            />
          )}
          {route === 'dkm-admin' && <DkmAdminView state={state} />}
          {route === 'documents' && (
            <DocumentsView
              state={state}
              canEdit={role !== 'Viewer'}
              onUpdateState={updateState}
            />
          )}
          {route === 'audit-logs' && <AuditLogsView state={state} />}
          {route === 'mosque-settings' && (
            <MosqueSettingsView
              state={state}
              mode="mosque"
              canEdit={canManageSettings(role)}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'tv-settings' && (
            <MosqueSettingsView
              state={state}
              mode="tv"
              canEdit={canManageSettings(role)}
              actorName={session.fullName}
              actorRole={role}
              onUpdateState={updateState}
            />
          )}
          {route === 'users' && (
            <UsersManagementView
              state={state}
              canManage={canManageUsers(role)}
              onUpdateState={updateState}
            />
          )}
          {route === 'gas-export' && <GasExportView />}
        </main>
      </div>
    </div>
  );
}
