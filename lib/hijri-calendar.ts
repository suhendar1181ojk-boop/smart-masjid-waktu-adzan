export interface HijriDate {
  day: number;
  month: number; // 1..12
  year: number;
  monthName: string;
  formatted: string;
}

export interface HijriCalendarDay {
  gregorianDate: string; // YYYY-MM-DD
  gregorianDay: number;
  weekdayIndex: number; // 0=Sun..6=Sat
  hijri: HijriDate;
  sunnahFasting: string[];
}

export const HIJRI_MONTHS_ID = [
  'Muharram',
  'Safar',
  'Rabiulawal',
  'Rabiulakhir',
  'Jumadilawal',
  'Jumadilakhir',
  'Rajab',
  'Syakban',
  'Ramadan',
  'Syawal',
  'Zulkaidah',
  'Zulhijah',
];

export const GREGORIAN_MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const WEEKDAYS_ID = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function gregorianToJDN(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Konversi Masehi ke Hijriah (algoritma Kuwaiti/Tabular yang dikalibrasi)
 * Mendukung koreksi hari (+/-) agar sesuai penetapan KHGT Muhammadiyah atau Pemerintah.
 */
export function gregorianToHijri(
  year: number,
  month: number,
  day: number,
  offsetDays = 0
): HijriDate {
  const jd = gregorianToJDN(year, month, day) + offsetDays;
  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hMonth = Math.floor((24 * l3) / 709);
  const hDay = l3 - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;
  const monthName = HIJRI_MONTHS_ID[hMonth - 1] || 'Muharram';

  return {
    day: hDay,
    month: hMonth,
    year: hYear,
    monthName,
    formatted: `${hDay} ${monthName} ${hYear} H`,
  };
}

export function formatGregorianLong(year: number, month: number, day: number): string {
  const d = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAYS_ID[d.getUTCDay()];
  const monthName = GREGORIAN_MONTHS_ID[month - 1] || '';
  return `${weekday}, ${day} ${monthName} ${year}`;
}

export function getSunnahFastingLabels(weekdayIndex: number, hijri: HijriDate): string[] {
  const labels: string[] = [];
  if (weekdayIndex === 1) labels.push('Puasa Senin');
  if (weekdayIndex === 4) labels.push('Puasa Kamis');
  if ([13, 14, 15].includes(hijri.day) && hijri.month !== 9 && !(hijri.month === 12 && hijri.day === 13)) {
    labels.push('Ayyamul Bidh');
  }
  if (hijri.month === 12 && hijri.day === 9) {
    labels.push('Puasa Arafah');
  }
  if (hijri.month === 1 && hijri.day === 9) {
    labels.push('Puasa Tasua');
  }
  if (hijri.month === 1 && hijri.day === 10) {
    labels.push('Puasa Asyura');
  }
  return labels;
}

export function buildMonthlyHijriCalendar(
  year: number,
  month: number,
  offsetDays = 0
): HijriCalendarDay[] {
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days: HijriCalendarDay[] = [];
  for (let d = 1; d <= totalDays; d++) {
    const dt = new Date(Date.UTC(year, month - 1, d));
    const weekdayIndex = dt.getUTCDay();
    const hijri = gregorianToHijri(year, month, d, offsetDays);
    days.push({
      gregorianDate: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      gregorianDay: d,
      weekdayIndex,
      hijri,
      sunnahFasting: getSunnahFastingLabels(weekdayIndex, hijri),
    });
  }
  return days;
}
