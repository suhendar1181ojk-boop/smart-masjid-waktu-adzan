import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailyPrayerTimes,
  generateMonthlyPrayerSchedule,
  resolveNextPrayerAndState,
  formatDurationHHMMSS,
} from './prayer-times';
import {
  gregorianToHijri,
  buildMonthlyHijriCalendar,
  getSunnahFastingLabels,
} from './hijri-calendar';
import {
  computeFinancialSummary,
  buildMonthlyCashflowSeries,
  transactionsToCsv,
  formatRupiah,
} from './finance-utils';
import { canAccessRoute, canVerifyFinance, hashPasswordWithSalt } from './auth-security';
import { createInitialSeedState } from './seed-data';
import {
  ALARM_TONES,
  ALARM_TONE_IDS,
  clampAlarmDuration,
  clampAlarmVolume,
  getAlarmTone,
  resolveAlarmEventKey,
  shouldTriggerCountdownBeep,
} from './alarm-audio';

test('calculates realistic Muhammadiyah prayer times for Jakarta', () => {
  const seed = createInitialSeedState();
  const times = calculateDailyPrayerTimes(2026, 6, 15, seed.prayerSettings);
  assert.equal(times.date, '2026-06-15');
  assert.ok(times.minutes.Imsak < times.minutes.Subuh);
  assert.ok(times.minutes.Subuh < times.minutes.Syuruq);
  assert.ok(times.minutes.Syuruq < times.minutes.Zuhur);
  assert.ok(times.minutes.Zuhur < times.minutes.Asar);
  assert.ok(times.minutes.Asar < times.minutes.Magrib);
  assert.ok(times.minutes.Magrib < times.minutes.Isya);
  assert.match(times.Subuh, /^04:\d{2}$/);
  assert.match(times.Zuhur, /^(11|12):\d{2}$/);
  assert.match(times.Magrib, /^(17|18):\d{2}$/);
  assert.ok(times.methodLabel.includes('Muhammadiyah'));
});

test('generates full monthly prayer schedule with accurate day counts', () => {
  const seed = createInitialSeedState();
  const feb2026 = generateMonthlyPrayerSchedule(2026, 2, seed.prayerSettings);
  assert.equal(feb2026.length, 28);
  const jun2026 = generateMonthlyPrayerSchedule(2026, 6, seed.prayerSettings);
  assert.equal(jun2026.length, 30);
});

test('resolves manual override iqomah countdown and formats duration', () => {
  const seed = createInitialSeedState();
  const now = new Date('2026-06-15T05:00:00Z');
  seed.iqomahSettings.manualOverrideMode = 'iqomah_countdown';
  seed.iqomahSettings.manualOverridePrayer = 'Zuhur';
  seed.iqomahSettings.manualOverrideEndsAt = now.getTime() + 185 * 1000;

  const state = resolveNextPrayerAndState(now, seed.prayerSettings, seed.iqomahSettings);
  assert.equal(state.phase, 'iqomah_countdown');
  assert.equal(state.prayer, 'Zuhur');
  assert.equal(state.iqomahRemainingSec, 185);
  assert.equal(formatDurationHHMMSS(185), '00:03:05');
});

test('converts Gregorian to Hijri and supports offset adjustment', () => {
  const base = gregorianToHijri(2026, 6, 16, 0);
  const plusOne = gregorianToHijri(2026, 6, 16, 1);
  assert.ok(base.year >= 1447 && base.year <= 1448);
  assert.ok(base.month >= 1 && base.month <= 12);
  assert.notEqual(base.formatted, plusOne.formatted);

  const cal = buildMonthlyHijriCalendar(2026, 6, 0);
  assert.equal(cal.length, 30);
});

test('identifies Sunnah fasting labels accurately', () => {
  const mondayAyyam = getSunnahFastingLabels(1, {
    day: 13,
    month: 2,
    year: 1448,
    monthName: 'Safar',
    formatted: '13 Safar 1448 H',
  });
  assert.ok(mondayAyyam.includes('Puasa Senin'));
  assert.ok(mondayAyyam.includes('Ayyamul Bidh'));

  const arafah = getSunnahFastingLabels(2, {
    day: 9,
    month: 12,
    year: 1447,
    monthName: 'Zulhijah',
    formatted: '9 Zulhijah 1447 H',
  });
  assert.ok(arafah.includes('Puasa Arafah'));
});

test('computes multi-fund financial ending balance accurately', () => {
  const seed = createInitialSeedState();
  const summary = computeFinancialSummary(seed.transactions, seed.openingBalances, {
    includeUnverified: true,
  });
  assert.equal(
    summary.endingBalance,
    summary.openingBalance + summary.totalIncome - summary.totalExpense
  );
  const verifiedOnly = computeFinancialSummary(seed.transactions, seed.openingBalances, {
    includeUnverified: false,
  });
  assert.ok(verifiedOnly.totalIncome < summary.totalIncome);
  assert.equal(formatRupiah(1250000), 'Rp 1.250.000');

  const series = buildMonthlyCashflowSeries(seed.transactions, new Date().getUTCFullYear());
  assert.equal(series.labels.length, 12);
  assert.equal(series.income.length, 12);
});

test('escapes spreadsheet formula injection characters in CSV export', () => {
  const seed = createInitialSeedState();
  const malicious = {
    ...seed.transactions[0],
    description: '=SUM(A1:A5)',
  };
  const csv = transactionsToCsv([malicious]);
  assert.ok(csv.includes("'=SUM(A1:A5)"));
});

test('enforces role-based permissions and salted SHA-256 hashing', async () => {
  assert.equal(canAccessRoute('Super Admin', 'users'), true);
  assert.equal(canAccessRoute('Viewer', 'users'), false);
  assert.equal(canAccessRoute('Operator TV', 'tv-settings'), true);
  assert.equal(canAccessRoute('Operator TV', 'income'), false);
  assert.equal(canVerifyFinance('Bendahara'), true);
  assert.equal(canVerifyFinance('Pengurus'), false);

  const h1 = await hashPasswordWithSalt('secret123', 'saltA');
  const h2 = await hashPasswordWithSalt('secret123', 'saltB');
  const h1Repeat = await hashPasswordWithSalt('secret123', 'saltA');
  assert.equal(h1, h1Repeat);
  assert.notEqual(h1, h2);
  assert.equal(h1.length, 64);
});

test('supports 5 alarm tones, event key deduplication, countdown beep window, and volume=0', () => {
  assert.equal(ALARM_TONES.length, 5);
  assert.equal(new Set(ALARM_TONE_IDS).size, 5);
  assert.equal(getAlarmTone('invalid').id, 'bedug_masjid');
  assert.equal(clampAlarmVolume(0), 0);
  assert.equal(clampAlarmVolume(150), 100);
  assert.equal(clampAlarmVolume(-10), 0);
  assert.equal(clampAlarmDuration(2, 5, 30, 12), 5);
  assert.equal(clampAlarmDuration(99, 5, 30, 12), 30);

  // Deduplication keys
  assert.equal(resolveAlarmEventKey('2026-12-28', 'Zuhur', 'pre_azan', null), null);
  assert.equal(resolveAlarmEventKey('2026-12-28', 'Zuhur', 'iqomah_countdown', null), null);
  assert.equal(resolveAlarmEventKey('2026-12-28', 'Zuhur', 'sholat', null), null);
  assert.equal(
    resolveAlarmEventKey('2026-12-28', 'Zuhur', 'azan', null),
    'auto:2026-12-28:Zuhur:azan'
  );
  assert.equal(
    resolveAlarmEventKey('2026-12-28', 'Zuhur', 'iqomah_now', 123456),
    'manual:Zuhur:iqomah_now:123456'
  );

  // Final 10s countdown beep logic
  assert.equal(shouldTriggerCountdownBeep('iqomah_countdown', 11, null, true), false);
  assert.equal(shouldTriggerCountdownBeep('iqomah_countdown', 10, null, true), true);
  assert.equal(shouldTriggerCountdownBeep('iqomah_countdown', 10, 10, true), false);
  assert.equal(shouldTriggerCountdownBeep('iqomah_countdown', 9, 10, true), true);
  assert.equal(shouldTriggerCountdownBeep('iqomah_countdown', 0, 1, true), false);
  assert.equal(shouldTriggerCountdownBeep('iqomah_countdown', 5, null, false), false);
  assert.equal(shouldTriggerCountdownBeep('azan', 5, null, true), false);
});

test('supports custom uploaded wallpapers validation, naming, and slide resolution', async () => {
  const { isValidWallpaperImageUrl, resolveWallpaperSequence, TV_WALLPAPER_IDS } = await import(
    './tv-themes.ts'
  );
  const { validateWallpaperFileMeta, deriveWallpaperName, estimateDataUrlBytes } = await import(
    './wallpaper-upload.ts'
  );

  assert.ok(TV_WALLPAPER_IDS.includes('custom'));
  assert.equal(
    validateWallpaperFileMeta({ type: 'image/jpeg', size: 120000, name: 'kubah.jpg' }).ok,
    true
  );
  assert.equal(
    validateWallpaperFileMeta({ type: 'image/svg+xml', size: 5000, name: 'evil.svg' }).ok,
    false
  );
  assert.equal(
    validateWallpaperFileMeta({ type: 'image/png', size: 15 * 1024 * 1024, name: 'big.png' }).ok,
    false
  );
  assert.equal(deriveWallpaperName('foto_masjid-subuh_2026.jpeg'), 'Foto masjid subuh 2026');

  const sampleDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal(isValidWallpaperImageUrl(sampleDataUrl), true);
  assert.equal(isValidWallpaperImageUrl('javascript:alert(1)'), false);
  assert.ok(estimateDataUrlBytes(sampleDataUrl) > 0);

  const customList = [
    { id: 'WP-1', name: 'Masjid Pagi', imageUrl: sampleDataUrl },
    { id: 'WP-2', name: 'Invalid', imageUrl: 'http://insecure.example/x.jpg' },
    { id: 'WP-3', name: 'Drive Photo', imageUrl: 'https://drive.google.com/uc?export=view&id=abc' },
  ];

  assert.equal(resolveWallpaperSequence('slide', customList).length, 7);
  assert.equal(resolveWallpaperSequence('custom', customList).length, 2);
  const singleCustom = resolveWallpaperSequence('custom', customList, 'WP-3');
  assert.equal(singleCustom.length, 1);
  assert.equal(singleCustom[0].id, 'WP-3');
  assert.equal(resolveWallpaperSequence('custom', []).length, 5);
  assert.equal(resolveWallpaperSequence('none', customList).length, 0);
});

