import type { AppRoute, RoleName } from './types';

const ROUTE_PERMISSIONS: Record<RoleName, AppRoute[] | 'ALL'> = {
  'Super Admin': 'ALL',
  'Ketua DKM': [
    'dashboard',
    'tv',
    'prayer-schedule',
    'iqomah',
    'doa-zikir',
    'officers',
    'duty-schedule',
    'hijri-calendar',
    'income',
    'expenses',
    'financial-report',
    'activities',
    'announcements',
    'inventory',
    'maintenance',
    'dkm-admin',
    'documents',
    'audit-logs',
    'mosque-settings',
    'tv-settings',
    'gas-export',
  ],
  Sekretaris: [
    'dashboard',
    'tv',
    'prayer-schedule',
    'doa-zikir',
    'officers',
    'duty-schedule',
    'hijri-calendar',
    'financial-report',
    'activities',
    'announcements',
    'inventory',
    'maintenance',
    'dkm-admin',
    'documents',
    'gas-export',
  ],
  Bendahara: [
    'dashboard',
    'tv',
    'prayer-schedule',
    'doa-zikir',
    'hijri-calendar',
    'income',
    'expenses',
    'financial-report',
    'maintenance',
    'gas-export',
  ],
  'Operator TV': [
    'dashboard',
    'tv',
    'prayer-schedule',
    'iqomah',
    'doa-zikir',
    'duty-schedule',
    'hijri-calendar',
    'announcements',
    'tv-settings',
  ],
  Pengurus: [
    'dashboard',
    'tv',
    'prayer-schedule',
    'doa-zikir',
    'officers',
    'duty-schedule',
    'hijri-calendar',
    'activities',
    'announcements',
    'inventory',
    'maintenance',
  ],
  Viewer: ['dashboard', 'tv', 'prayer-schedule', 'doa-zikir', 'hijri-calendar', 'financial-report', 'activities'],
};

export function canAccessRoute(role: RoleName, route: AppRoute): boolean {
  const allowed = ROUTE_PERMISSIONS[role];
  if (allowed === 'ALL') return true;
  return allowed.includes(route);
}

export function canVerifyFinance(role: RoleName): boolean {
  return role === 'Super Admin' || role === 'Ketua DKM' || role === 'Bendahara';
}

export function canManageFinance(role: RoleName): boolean {
  return role === 'Super Admin' || role === 'Bendahara' || role === 'Ketua DKM';
}

export function canManageUsers(role: RoleName): boolean {
  return role === 'Super Admin';
}

export function canControlIqomah(role: RoleName): boolean {
  return role === 'Super Admin' || role === 'Ketua DKM' || role === 'Operator TV';
}

export function canManageSettings(role: RoleName): boolean {
  return role === 'Super Admin' || role === 'Ketua DKM' || role === 'Operator TV';
}

export async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  return sha256Hex(`${salt}:${password}:smart-mosque-nh`);
}

export function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
