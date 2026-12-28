import type { IqomahSettings, MandatoryPrayer, PrayerName, PrayerSettings } from './types';

export interface DailyPrayerTimes {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  Imsak: string;
  Subuh: string;
  Syuruq: string;
  Zuhur: string;
  Asar: string;
  Magrib: string;
  Isya: string;
  minutes: Record<PrayerName, number>;
  methodLabel: string;
}

export interface NextPrayerInfo {
  prayer: MandatoryPrayer;
  timeStr: string;
  targetTimestamp: number;
  remainingSec: number;
  phase: 'pre_azan' | 'azan' | 'iqomah_countdown' | 'iqomah_now' | 'sholat';
  phaseLabel: string;
  iqomahRemainingSec: number;
  iqomahTargetTimestamp: number | null;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function dsin(d: number): number {
  return Math.sin(d * DEG_TO_RAD);
}

function dcos(d: number): number {
  return Math.cos(d * DEG_TO_RAD);
}

function dtan(d: number): number {
  return Math.tan(d * DEG_TO_RAD);
}

function darccos(x: number): number {
  const clamped = Math.max(-1, Math.min(1, x));
  return Math.acos(clamped) * RAD_TO_DEG;
}

function darctan2(y: number, x: number): number {
  return Math.atan2(y, x) * RAD_TO_DEG;
}

function darccot(x: number): number {
  return Math.atan(1 / x) * RAD_TO_DEG;
}

function darcsin(x: number): number {
  const clamped = Math.max(-1, Math.min(1, x));
  return Math.asin(clamped) * RAD_TO_DEG;
}

function fixAngle(a: number): number {
  return ((a % 360) + 360) % 360;
}

function fixHour(a: number): number {
  return ((a % 24) + 24) % 24;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; equationOfTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqT = q / 15 - fixHour(RA);
  const decl = darcsin(dsin(e) * dsin(L));
  return { declination: decl, equationOfTime: eqT };
}

function hourAngle(angle: number, latitude: number, declination: number): number {
  const cosH =
    (dsin(angle) - dsin(latitude) * dsin(declination)) /
    (dcos(latitude) * dcos(declination));
  return darccos(cosH) / 15;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDurationHHMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const DAY_NAMES_ID = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/**
 * Menghitung jadwal salat menggunakan astronomi posisi matahari (Jean Meeus)
 * dengan kriteria default Majelis Tarjih & Tajdid Muhammadiyah:
 * - Subuh: ketinggian matahari -18°
 * - Isya: ketinggian matahari -18°
 * - Syuruq / Magrib: -0.833° (koreksi refraksi atmosfer & semi-diameter matahari)
 * - Asar: Syafi'i (panjang bayangan = 1 + cot|lat-decl|) atau Hanafi (2)
 * - Imsak: 10 menit sebelum Subuh
 * - Ihtiyat: +2 menit (default, dapat diatur)
 */
export function calculateDailyPrayerTimes(
  year: number,
  month: number,
  day: number,
  settings: PrayerSettings
): DailyPrayerTimes {
  const jd = julianDate(year, month, day) - settings.longitude / (15 * 24);
  const { declination, equationOfTime } = sunPosition(jd + 0.5);

  const solarNoonHours = 12 + settings.timezoneOffsetHours - settings.longitude / 15 - equationOfTime;

  const fajrAngle = settings.fajrAngle ?? (settings.method === 'Muhammadiyah' ? -18 : -20);
  const ishaAngle = settings.ishaAngle ?? -18;
  const sunHorizon = -0.833;
  const shadowFactor = settings.asrMethod === 'Hanafi' ? 2 : 1;

  const asrAlt = darccot(shadowFactor + Math.abs(dtan(settings.latitude - declination)));
  const fajrDiff = hourAngle(fajrAngle, settings.latitude, declination);
  const sunriseDiff = hourAngle(sunHorizon, settings.latitude, declination);
  const asrDiff = hourAngle(asrAlt, settings.latitude, declination);
  const maghribDiff = hourAngle(sunHorizon, settings.latitude, declination);
  const ishaDiff = hourAngle(ishaAngle, settings.latitude, declination);

  const ihtiyat = Number.isFinite(settings.ihtiyatMinutes) ? settings.ihtiyatMinutes : 2;
  const corr = settings.corrections;

  const subuhMin = Math.ceil((solarNoonHours - fajrDiff) * 60) + ihtiyat + (corr.Subuh || 0);
  const imsakMin = subuhMin - 10 + (corr.Imsak || 0);
  const syuruqMin = Math.floor((solarNoonHours - sunriseDiff) * 60) + (corr.Syuruq || 0);
  const zuhurMin = Math.ceil(solarNoonHours * 60) + ihtiyat + (corr.Zuhur || 0);
  const asarMin = Math.ceil((solarNoonHours + asrDiff) * 60) + ihtiyat + (corr.Asar || 0);
  const magribMin = Math.ceil((solarNoonHours + maghribDiff) * 60) + ihtiyat + (corr.Magrib || 0);
  const isyaMin = Math.ceil((solarNoonHours + ishaDiff) * 60) + ihtiyat + (corr.Isya || 0);

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = DAY_NAMES_ID[dateObj.getUTCDay()];
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    date: isoDate,
    dayOfWeek,
    Imsak: formatMinutesToHHMM(imsakMin),
    Subuh: formatMinutesToHHMM(subuhMin),
    Syuruq: formatMinutesToHHMM(syuruqMin),
    Zuhur: formatMinutesToHHMM(zuhurMin),
    Asar: formatMinutesToHHMM(asarMin),
    Magrib: formatMinutesToHHMM(magribMin),
    Isya: formatMinutesToHHMM(isyaMin),
    minutes: {
      Imsak: imsakMin,
      Subuh: subuhMin,
      Syuruq: syuruqMin,
      Zuhur: zuhurMin,
      Asar: asarMin,
      Magrib: magribMin,
      Isya: isyaMin,
    },
    methodLabel:
      settings.method === 'Muhammadiyah'
        ? `Muhammadiyah (Subuh ${Math.abs(fajrAngle)}° / Isya ${Math.abs(ishaAngle)}° / Ihtiyat +${ihtiyat}m)`
        : `Kemenag RI (Subuh ${Math.abs(fajrAngle)}° / Isya ${Math.abs(ishaAngle)}° / Ihtiyat +${ihtiyat}m)`,
  };
}

export function generateMonthlyPrayerSchedule(
  year: number,
  month: number,
  settings: PrayerSettings
): DailyPrayerTimes[] {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const rows: DailyPrayerTimes[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    rows.push(calculateDailyPrayerTimes(year, month, d, settings));
  }
  return rows;
}

export function getJakartaDateParts(date: Date, offsetHours = 7): {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMinutes: number;
  totalSeconds: number;
  weekdayIndex: number;
} {
  const shiftedMs = date.getTime() + offsetHours * 3600 * 1000;
  const d = new Date(shiftedMs);
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const seconds = d.getUTCSeconds();
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hours,
    minutes,
    seconds,
    totalMinutes: hours * 60 + minutes,
    totalSeconds: hours * 3600 + minutes * 60 + seconds,
    weekdayIndex: d.getUTCDay(),
  };
}

export function resolveNextPrayerAndState(
  now: Date,
  prayerSettings: PrayerSettings,
  iqomahSettings: IqomahSettings
): NextPrayerInfo {
  const offset = prayerSettings.timezoneOffsetHours;
  const parts = getJakartaDateParts(now, offset);
  const todaySchedule = calculateDailyPrayerTimes(parts.year, parts.month, parts.day, prayerSettings);

  const ordered: MandatoryPrayer[] = ['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya'];

  // Manual admin override for TV display testing or live mosque control
  if (
    iqomahSettings.manualOverrideMode !== 'auto' &&
    iqomahSettings.manualOverridePrayer &&
    (!iqomahSettings.manualOverrideEndsAt || iqomahSettings.manualOverrideEndsAt > now.getTime())
  ) {
    const p = iqomahSettings.manualOverridePrayer;
    const remainSec = iqomahSettings.manualOverrideEndsAt
      ? Math.max(0, Math.floor((iqomahSettings.manualOverrideEndsAt - now.getTime()) / 1000))
      : iqomahSettings.delays[p] * 60;

    const labelMap: Record<IqomahSettings['manualOverrideMode'], string> = {
      auto: 'Menuju Azan',
      pre_azan: `Menuju Azan ${p}`,
      azan: `Waktu Azan ${p}`,
      iqomah_countdown: `Menuju Iqomah ${p}`,
      iqomah_now: `Iqomah ${p} Telah Tiba`,
      sholat: `Pelaksanaan Salat ${p}`,
    };

    return {
      prayer: p,
      timeStr: todaySchedule[p],
      targetTimestamp: now.getTime() + remainSec * 1000,
      remainingSec: remainSec,
      phase: iqomahSettings.manualOverrideMode,
      phaseLabel: labelMap[iqomahSettings.manualOverrideMode],
      iqomahRemainingSec: remainSec,
      iqomahTargetTimestamp: iqomahSettings.manualOverrideEndsAt,
    };
  }

  // Check active azan / iqomah / sholat window first
  const nowSec = parts.totalSeconds;
  const azanSec = iqomahSettings.azanDurationSec || 180;
  const sholatSec = iqomahSettings.prayerScreenDurationSec || 480;

  for (const prayer of ordered) {
    const startSec = todaySchedule.minutes[prayer] * 60;
    const iqomahDelaySec = (iqomahSettings.delays[prayer] || 10) * 60;
    const elapsed = nowSec - startSec;

    if (elapsed >= 0 && elapsed < azanSec) {
      const rem = iqomahDelaySec - elapsed;
      return {
        prayer,
        timeStr: todaySchedule[prayer],
        targetTimestamp: now.getTime() + rem * 1000,
        remainingSec: Math.max(0, azanSec - elapsed),
        phase: 'azan',
        phaseLabel: `Waktu Azan ${prayer}`,
        iqomahRemainingSec: Math.max(0, rem),
        iqomahTargetTimestamp: now.getTime() + Math.max(0, rem) * 1000,
      };
    }

    if (elapsed >= azanSec && elapsed < iqomahDelaySec) {
      const rem = iqomahDelaySec - elapsed;
      return {
        prayer,
        timeStr: todaySchedule[prayer],
        targetTimestamp: now.getTime() + rem * 1000,
        remainingSec: rem,
        phase: 'iqomah_countdown',
        phaseLabel: `Menuju Iqomah ${prayer}`,
        iqomahRemainingSec: rem,
        iqomahTargetTimestamp: now.getTime() + rem * 1000,
      };
    }

    if (elapsed >= iqomahDelaySec && elapsed < iqomahDelaySec + 45) {
      return {
        prayer,
        timeStr: todaySchedule[prayer],
        targetTimestamp: now.getTime(),
        remainingSec: 0,
        phase: 'iqomah_now',
        phaseLabel: `Iqomah ${prayer} Telah Tiba`,
        iqomahRemainingSec: 0,
        iqomahTargetTimestamp: now.getTime(),
      };
    }

    if (elapsed >= iqomahDelaySec + 45 && elapsed < iqomahDelaySec + sholatSec) {
      const rem = iqomahDelaySec + sholatSec - elapsed;
      return {
        prayer,
        timeStr: todaySchedule[prayer],
        targetTimestamp: now.getTime() + rem * 1000,
        remainingSec: rem,
        phase: 'sholat',
        phaseLabel: `Pelaksanaan Salat ${prayer}`,
        iqomahRemainingSec: 0,
        iqomahTargetTimestamp: null,
      };
    }
  }

  // Otherwise find next upcoming prayer today
  for (const prayer of ordered) {
    const startSec = todaySchedule.minutes[prayer] * 60;
    if (startSec > nowSec) {
      const remainingSec = startSec - nowSec;
      return {
        prayer,
        timeStr: todaySchedule[prayer],
        targetTimestamp: now.getTime() + remainingSec * 1000,
        remainingSec,
        phase: 'pre_azan',
        phaseLabel: `Menuju Azan ${prayer}`,
        iqomahRemainingSec: iqomahSettings.delays[prayer] * 60,
        iqomahTargetTimestamp: null,
      };
    }
  }

  // After Isya -> Subuh tomorrow
  const tomorrow = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  const tomorrowSchedule = calculateDailyPrayerTimes(
    tomorrow.getUTCFullYear(),
    tomorrow.getUTCMonth() + 1,
    tomorrow.getUTCDate(),
    prayerSettings
  );
  const remainingSec = 86400 - nowSec + tomorrowSchedule.minutes.Subuh * 60;
  return {
    prayer: 'Subuh',
    timeStr: tomorrowSchedule.Subuh,
    targetTimestamp: now.getTime() + remainingSec * 1000,
    remainingSec,
    phase: 'pre_azan',
    phaseLabel: 'Menuju Azan Subuh',
    iqomahRemainingSec: iqomahSettings.delays.Subuh * 60,
    iqomahTargetTimestamp: null,
  };
}
