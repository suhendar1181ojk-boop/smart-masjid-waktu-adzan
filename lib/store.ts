'use client';

import { generateSalt, hashPasswordWithSalt } from './auth-security';
import { createInitialSeedState } from './seed-data';
import { MAX_CUSTOM_WALLPAPERS, isValidWallpaperImageUrl } from './tv-themes';
import type { RoleName, SmartMosqueState, UserRecord } from './types';

export const STORAGE_KEY = 'smart_mosque_nurul_hidayah_v1';
export const SESSION_KEY = 'smart_mosque_session_v1';

export interface ActiveSession {
  token: string;
  userId: string;
  username: string;
  fullName: string;
  role: RoleName;
  email: string;
  loggedInAt: string;
}

const DEFAULT_DEMO_PASSWORDS: Record<string, string> = {
  admin: 'NurulHidayah2026!',
  ketua: 'KetuaDKM2026!',
  sekretaris: 'Sekretaris2026!',
  bendahara: 'Bendahara2026!',
  operatortv: 'OperatorTV2026!',
  pengurus: 'Pengurus2026!',
  jamaah: 'Jamaah2026!',
};

export function getDemoHintPassword(username: string): string {
  return DEFAULT_DEMO_PASSWORDS[username] || '';
}

export async function ensureSeedHashes(state: SmartMosqueState): Promise<SmartMosqueState> {
  let modified = false;
  const users = await Promise.all(
    state.users.map(async (u) => {
      if (!u.passwordHash && DEFAULT_DEMO_PASSWORDS[u.username]) {
        modified = true;
        const hash = await hashPasswordWithSalt(DEFAULT_DEMO_PASSWORDS[u.username], u.salt);
        return { ...u, passwordHash: hash };
      }
      return u;
    })
  );
  if (!modified) return state;
  return { ...state, users };
}

export function loadMosqueState(): SmartMosqueState {
  if (typeof window === 'undefined') {
    return createInitialSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<SmartMosqueState>;
    if (!parsed || !parsed.mosqueSettings || !parsed.prayerSettings) {
      const seed = createInitialSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    // Merge with defaults in case schema grows
    const fallback = createInitialSeedState();
    return {
      ...fallback,
      ...parsed,
      mosqueSettings: {
        ...fallback.mosqueSettings,
        ...parsed.mosqueSettings,
        tvShowDailyDoa:
          typeof parsed.mosqueSettings.tvShowDailyDoa === 'boolean'
            ? parsed.mosqueSettings.tvShowDailyDoa
            : fallback.mosqueSettings.tvShowDailyDoa,
        tvLayout: parsed.mosqueSettings.tvLayout || fallback.mosqueSettings.tvLayout,
        tvWallpaperMode:
          parsed.mosqueSettings.tvWallpaperMode || fallback.mosqueSettings.tvWallpaperMode,
        tvWallpaperOpacity:
          typeof parsed.mosqueSettings.tvWallpaperOpacity === 'number' &&
          Number.isFinite(parsed.mosqueSettings.tvWallpaperOpacity)
            ? parsed.mosqueSettings.tvWallpaperOpacity
            : fallback.mosqueSettings.tvWallpaperOpacity,
        tvCustomWallpapers: Array.isArray(parsed.mosqueSettings.tvCustomWallpapers)
          ? parsed.mosqueSettings.tvCustomWallpapers
              .filter(
                (w) =>
                  w &&
                  typeof w.id === 'string' &&
                  typeof w.imageUrl === 'string' &&
                  isValidWallpaperImageUrl(w.imageUrl)
              )
              .slice(0, MAX_CUSTOM_WALLPAPERS)
          : fallback.mosqueSettings.tvCustomWallpapers,
        tvCustomWallpaperActiveId:
          typeof parsed.mosqueSettings.tvCustomWallpaperActiveId === 'string'
            ? parsed.mosqueSettings.tvCustomWallpaperActiveId
            : '',
        tvDoaVideoEnabled:
          typeof parsed.mosqueSettings.tvDoaVideoEnabled === 'boolean'
            ? parsed.mosqueSettings.tvDoaVideoEnabled
            : fallback.mosqueSettings.tvDoaVideoEnabled,
        tvDoaVideoAutoPlay:
          typeof parsed.mosqueSettings.tvDoaVideoAutoPlay === 'boolean'
            ? parsed.mosqueSettings.tvDoaVideoAutoPlay
            : fallback.mosqueSettings.tvDoaVideoAutoPlay,
        tvDoaVideoVoice:
          parsed.mosqueSettings.tvDoaVideoVoice || fallback.mosqueSettings.tvDoaVideoVoice,
        tvDoaVideoCategory:
          parsed.mosqueSettings.tvDoaVideoCategory || fallback.mosqueSettings.tvDoaVideoCategory,
        tvDoaVideoDurationSec:
          typeof parsed.mosqueSettings.tvDoaVideoDurationSec === 'number' &&
          Number.isFinite(parsed.mosqueSettings.tvDoaVideoDurationSec)
            ? parsed.mosqueSettings.tvDoaVideoDurationSec
            : fallback.mosqueSettings.tvDoaVideoDurationSec,
        tvDoaVideoShowLatin:
          typeof parsed.mosqueSettings.tvDoaVideoShowLatin === 'boolean'
            ? parsed.mosqueSettings.tvDoaVideoShowLatin
            : fallback.mosqueSettings.tvDoaVideoShowLatin,
        tvDoaVideoDisplayMode:
          parsed.mosqueSettings.tvDoaVideoDisplayMode ||
          fallback.mosqueSettings.tvDoaVideoDisplayMode,
      },
      prayerSettings: {
        ...fallback.prayerSettings,
        ...parsed.prayerSettings,
        corrections: {
          ...fallback.prayerSettings.corrections,
          ...(parsed.prayerSettings.corrections || {}),
        },
      },
      iqomahSettings: {
        ...fallback.iqomahSettings,
        ...parsed.iqomahSettings,
        delays: {
          ...fallback.iqomahSettings.delays,
          ...(parsed.iqomahSettings?.delays || {}),
        },
        alarmTone: parsed.iqomahSettings?.alarmTone || fallback.iqomahSettings.alarmTone,
        alarmEnabled:
          typeof parsed.iqomahSettings?.alarmEnabled === 'boolean'
            ? parsed.iqomahSettings.alarmEnabled
            : fallback.iqomahSettings.alarmEnabled,
        azanAlarmDurationSec:
          typeof parsed.iqomahSettings?.azanAlarmDurationSec === 'number' &&
          Number.isFinite(parsed.iqomahSettings.azanAlarmDurationSec)
            ? parsed.iqomahSettings.azanAlarmDurationSec
            : fallback.iqomahSettings.azanAlarmDurationSec,
        iqomahAlarmDurationSec:
          typeof parsed.iqomahSettings?.iqomahAlarmDurationSec === 'number' &&
          Number.isFinite(parsed.iqomahSettings.iqomahAlarmDurationSec)
            ? parsed.iqomahSettings.iqomahAlarmDurationSec
            : fallback.iqomahSettings.iqomahAlarmDurationSec,
        iqomahCountdownBeep:
          typeof parsed.iqomahSettings?.iqomahCountdownBeep === 'boolean'
            ? parsed.iqomahSettings.iqomahCountdownBeep
            : fallback.iqomahSettings.iqomahCountdownBeep,
        alarmVolume:
          typeof parsed.iqomahSettings?.alarmVolume === 'number' &&
          Number.isFinite(parsed.iqomahSettings.alarmVolume)
            ? parsed.iqomahSettings.alarmVolume
            : fallback.iqomahSettings.alarmVolume,
        blankScreenDuringSholat:
          typeof parsed.iqomahSettings?.blankScreenDuringSholat === 'boolean'
            ? parsed.iqomahSettings.blankScreenDuringSholat
            : fallback.iqomahSettings.blankScreenDuringSholat,
      },
    };
  } catch {
    return createInitialSeedState();
  }
}

export function saveMosqueState(state: SmartMosqueState): void {
  if (typeof window === 'undefined') return;
  try {
    const next: SmartMosqueState = {
      ...state,
      lastSyncedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage quota or private mode fallback: fail silently in UI
  }
}

export function loadSession(): ActiveSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSession;
    if (!parsed?.token || !parsed?.userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: ActiveSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage error
  }
}

export function generateId(prefix: string): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

export async function createUserRecord(params: {
  username: string;
  fullName: string;
  email: string;
  role: RoleName;
  password: string;
}): Promise<UserRecord> {
  const salt = generateSalt();
  const passwordHash = await hashPasswordWithSalt(params.password, salt);
  return {
    id: generateId('USR'),
    username: params.username.trim().toLowerCase(),
    fullName: params.fullName.trim(),
    email: params.email.trim(),
    role: params.role,
    salt,
    passwordHash,
    active: true,
    createdAt: new Date().toISOString(),
  };
}
