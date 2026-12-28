/**
 * ============================================================================
 * SMART MOSQUE - MASJID NURUL HIDAYAH (JAKARTA, INDONESIA)
 * Integrated Mosque Management System & Android TV Digital Signage
 * Backend Google Apps Script (Code.gs) - AUDITED FINAL EDITION
 * ============================================================================
 * Database : Google Sheets (24 Sheets otomatis via initializeDatabase())
 * Storage  : Google Drive (optional lampiran bukti / dokumentasi)
 * Timezone : Asia/Jakarta (WIB, UTC+7)
 * Metode   : Muhammadiyah (Subuh -18°, Isya -18°, Syafi'i Asar, Ihtiyat +2m)
 * Keamanan : SHA-256 + per-user random salt, session token CacheService,
 *            RBAC server-side, LockService, AuditLog, Formula-injection guard
 */

var SHEET_NAMES = {
  SETTINGS: 'Settings',
  USERS: 'Users',
  ROLES: 'Roles',
  PRAYER_SETTINGS: 'PrayerSettings',
  PRAYER_SCHEDULE: 'PrayerSchedule',
  IQOMAH_SETTINGS: 'IqomahSettings',
  IMAM: 'Imam',
  MUAZIN: 'Muazin',
  KHATEEB: 'Khateeb',
  SPEAKERS: 'Speakers',
  DUTY_SCHEDULE: 'DutySchedule',
  HIJRI_CALENDAR: 'HijriCalendar',
  ISLAMIC_EVENTS: 'IslamicEvents',
  INCOME: 'Income',
  EXPENSES: 'Expenses',
  DONATIONS: 'Donations',
  CASH_BALANCE: 'CashBalance',
  ACTIVITIES: 'Activities',
  ANNOUNCEMENTS: 'Announcements',
  INVENTORY: 'Inventory',
  MAINTENANCE: 'Maintenance',
  ATTENDANCE: 'Attendance',
  DOCUMENTS: 'Documents',
  AUDIT_LOGS: 'AuditLogs'
};

var ROLE_PERMISSIONS = {
  'Super Admin': ['*'],
  'Ketua DKM': [
    'dashboard', 'tv', 'prayer', 'iqomah', 'officers', 'duty', 'hijri',
    'finance', 'finance_read', 'finance_verify', 'activities', 'announcements',
    'inventory', 'maintenance', 'documents', 'settings', 'tv_settings', 'audit'
  ],
  'Sekretaris': [
    'dashboard', 'tv', 'prayer', 'officers', 'duty', 'hijri',
    'finance_read', 'activities', 'announcements', 'inventory', 'maintenance', 'documents'
  ],
  'Bendahara': [
    'dashboard', 'tv', 'prayer', 'hijri', 'finance', 'finance_read', 'finance_verify', 'maintenance'
  ],
  'Operator TV': [
    'dashboard', 'tv', 'prayer', 'iqomah', 'duty', 'hijri', 'announcements', 'tv_settings'
  ],
  'Pengurus': [
    'dashboard', 'tv', 'prayer', 'officers', 'duty', 'hijri', 'activities',
    'announcements', 'inventory', 'maintenance'
  ],
  'Viewer': ['dashboard', 'tv', 'prayer', 'hijri', 'finance_read', 'activities']
};

var ALL_FUNDS = ['Operasional', 'Zakat', 'Wakaf', 'Sosial', 'Amanah'];
var MANDATORY_PRAYERS = ['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya'];
var ALL_PRAYERS = ['Imsak', 'Subuh', 'Syuruq', 'Zuhur', 'Asar', 'Magrib', 'Isya'];
var APP_SALT_PEPPER = 'SMART_MOSQUE_NURUL_HIDAYAH_JAKARTA_V2';
var SESSION_TTL_SEC = 21600; // 6 jam (batas maksimum CacheService)
var DEFAULT_QUOTES = [
  {
    id: 'QUT-01',
    kind: 'Ayat',
    arabic: 'إِنَّمَا يَعْمُرُ مَسَاجِدَ اللَّهِ مَنْ آمَنَ بِاللَّهِ وَالْيَوْمِ الْآخِرِ',
    translation: 'Sesungguhnya yang memakmurkan masjid-masjid Allah hanyalah orang-orang yang beriman kepada Allah dan hari kemudian.',
    source: 'QS. At-Taubah: 18'
  },
  {
    id: 'QUT-02',
    kind: 'Ayat',
    arabic: 'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا',
    translation: 'Sesungguhnya salat itu adalah fardu yang ditentukan waktunya atas orang-orang yang beriman.',
    source: 'QS. An-Nisa: 103'
  },
  {
    id: 'QUT-03',
    kind: 'Hadis',
    arabic: 'مَنْ بَنَى لِلَّهِ مَسْجِدًا بَنَى اللَّهُ لَهُ بَيْتًا فِي الْجَنَّةِ',
    translation: 'Barangsiapa membangun masjid karena Allah, niscaya Allah membangunkan baginya rumah di surga.',
    source: 'HR. Bukhari & Muslim'
  },
  {
    id: 'QUT-04',
    kind: 'Hadis',
    arabic: 'الدُّعَاءُ بَيْنَ الْأَذَانِ وَالْإِقَامَةِ لَا يُرَدُّ',
    translation: 'Doa di antara azan dan iqomah tidak akan ditolak.',
    source: 'HR. Abu Dawud & Tirmidzi'
  }
];

var DEFAULT_DAILY_DOA = [
  {
    id: 'DOA-001',
    group: 'doa',
    title: 'Doa Masuk Masjid',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    latin: 'Allahummaftah lii abwaaba rahmatik.',
    translation: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.',
    source: 'HR. Muslim',
    repeatCount: 1
  },
  {
    id: 'DOA-002',
    group: 'doa',
    title: 'Doa Keluar Masjid',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    latin: 'Allahumma innii as-aluka min fadhlika.',
    translation: 'Ya Allah, sesungguhnya aku memohon kepada-Mu sebagian dari karunia-Mu.',
    source: 'HR. Muslim',
    repeatCount: 1
  },
  {
    id: 'DOA-003',
    group: 'doa',
    title: 'Doa Setelah Mendengar Azan',
    arabic: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    latin: "Allahumma rabba haadzihid-da'watit-taammah wash-shalaatil-qaa-imah, aati Muhammadanil-wasiilata wal-fadhiilah, wab'atshu maqaaman mahmuudanilladzii wa'adtah.",
    translation: 'Ya Allah, Tuhan pemilik panggilan yang sempurna ini dan salat yang akan didirikan. Berikanlah kepada Muhammad al-wasilah dan keutamaan.',
    source: 'HR. Bukhari',
    repeatCount: 1
  },
  {
    id: 'DOA-004',
    group: 'doa',
    title: 'Doa Kebaikan Dunia & Akhirat',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    latin: "Rabbanaa aatinaa fid-dunyaa hasanatan wa fil-aakhirati hasanatan wa qinaa 'adzaaban-naar.",
    translation: 'Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.',
    source: 'QS. Al-Baqarah: 201',
    repeatCount: 1
  },
  {
    id: 'DOA-005',
    group: 'doa',
    title: 'Doa Memohon Ilmu, Rezeki & Amal',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
    latin: "Allahumma innii as-aluka 'ilman naafi'an wa rizqan thayyiban wa 'amalan mutaqabbalan.",
    translation: 'Ya Allah, sungguh aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang halal lagi baik, dan amal yang diterima.',
    source: 'HR. Ibnu Majah',
    repeatCount: 1
  }
];

var DEFAULT_ZIKIR = [
  {
    id: 'ZPG-001',
    group: 'pagi',
    title: 'Sayyidul Istighfar',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ',
    latin: "Allahumma anta rabbii laa ilaaha illaa anta khalaqtanii wa anaa 'abduka...",
    translation: 'Ya Allah, Engkau adalah Rabbku, tiada sesembahan selain Engkau. Engkau menciptakanku dan aku adalah hamba-Mu.',
    source: 'HR. Bukhari',
    repeatCount: 1
  },
  {
    id: 'ZPG-002',
    group: 'pagi',
    title: 'Zikir Memasuki Waktu Pagi',
    arabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    latin: 'Ashbahnaa wa ashbahal-mulku lillaahi walhamdulillaahi laa ilaaha illallaahu wahdahu laa syariika lah.',
    translation: 'Kami telah memasuki waktu pagi dan kerajaan hanya milik Allah, segala puji bagi Allah.',
    source: 'HR. Muslim',
    repeatCount: 1
  },
  {
    id: 'ZPG-003',
    group: 'pagi',
    title: 'Perlindungan Dari Segala Bahaya',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    latin: "Bismillaahilladzii laa yadhurru ma'asmihi syai-un fil-ardhi wa laa fis-samaa-i wa huwas-samii'ul-'aliim.",
    translation: 'Dengan menyebut nama Allah yang bersama nama-Nya tidak ada sesuatu pun yang membahayakan di bumi maupun di langit.',
    source: 'HR. Abu Dawud & Tirmidzi',
    repeatCount: 3
  },
  {
    id: 'ZPG-004',
    group: 'pagi',
    title: 'Tasbih & Tahmid Pagi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    latin: 'Subhaanallaahi wa bihamdih.',
    translation: 'Mahasuci Allah dan segala puji hanya bagi-Nya.',
    source: 'HR. Muslim',
    repeatCount: 33
  },
  {
    id: 'ZPT-001',
    group: 'petang',
    title: 'Zikir Memasuki Waktu Petang',
    arabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    latin: 'Amsaynaa wa amsal-mulku lillaahi walhamdulillaahi laa ilaaha illallaahu wahdahu laa syariika lah.',
    translation: 'Kami telah memasuki waktu petang dan kerajaan hanya milik Allah, segala puji bagi Allah.',
    source: 'HR. Muslim',
    repeatCount: 1
  },
  {
    id: 'ZPT-002',
    group: 'petang',
    title: 'Perlindungan Malam Hari',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    latin: "A'uudzu bikalimaatillaahit-taammaati min syarri maa khalaq.",
    translation: 'Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari keburukan apa yang Dia ciptakan.',
    source: 'HR. Muslim',
    repeatCount: 3
  },
  {
    id: 'ZPT-003',
    group: 'petang',
    title: 'Doa Kesehatan Jasmani & Indra',
    arabic: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي اللَّهُمَّ عَافِنِي فِي سَمْعِي اللَّهُمَّ عَافِنِي فِي بَصَرِي لَا إِلَٰهَ إِلَّا أَنْتَ',
    latin: "Allahumma 'aafinii fii badanii, allahumma 'aafinii fii sam'ii, allahumma 'aafinii fii basharii.",
    translation: 'Ya Allah, sehatkanlah badanku, pendengaranku, dan penglihatanku. Tiada Tuhan selain Engkau.',
    source: 'HR. Abu Dawud',
    repeatCount: 3
  },
  {
    id: 'ZPT-004',
    group: 'petang',
    title: 'Tasbih & Tahmid Petang',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    latin: 'Subhaanallaahi wa bihamdih.',
    translation: 'Mahasuci Allah dan segala puji hanya bagi-Nya.',
    source: 'HR. Muslim',
    repeatCount: 33
  }
];

var VALID_TV_THEMES = ['emerald', 'navy', 'charcoal', 'teal', 'burgundy', 'bronze', 'slate', 'violet', 'forest', 'ivory'];
var VALID_TV_LAYOUTS = ['classic', 'centered', 'sidebar', 'cinema', 'video_doa'];
var VALID_TV_WALLPAPERS = ['slide', 'hero', 'dawn', 'courtyard', 'interior', 'night', 'custom', 'none'];
var MAX_CUSTOM_WALLPAPERS = 8;
var VALID_TV_VOICES = ['Charon', 'Zephyr', 'Kore', 'Puck'];
var VALID_TV_DOA_CATS = ['auto', 'doa', 'pagi', 'petang'];
var VALID_TV_DOA_MODES = ['integrated', 'fullscreen_video'];

/* -------------------------------------------------------------------------- */
/* ENTRY POINT WEB APP                                                        */
/* -------------------------------------------------------------------------- */

function doGet(e) {
  var view = (e && e.parameter && e.parameter.view) ? String(e.parameter.view).toLowerCase() : 'app';
  var template = HtmlService.createTemplateFromFile('index');
  template.initialView = view === 'tv' ? 'tv' : 'app';
  template.mosqueName = 'Masjid Nurul Hidayah';
  template.serverTimeIso = new Date().toISOString();

  return template
    .evaluate()
    .setTitle(template.initialView === 'tv' ? 'Masjid TV - Nurul Hidayah' : 'SMART MOSQUE - Masjid Nurul Hidayah')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/* -------------------------------------------------------------------------- */
/* UTILITAS KONVERSI, VALIDASI, SPREADSHEET, LOCK & CACHE                     */
/* -------------------------------------------------------------------------- */

function toBool_(val, fallback) {
  if (val === true || val === 1) return true;
  if (val === false || val === 0) return false;
  if (val === '' || val === null || val === undefined) return fallback === true;
  var s = String(val).trim().toLowerCase();
  if (s === 'true' || s === '1' || s === 'yes' || s === 'ya' || s === 'aktif') return true;
  if (s === 'false' || s === '0' || s === 'no' || s === 'tidak' || s === 'nonaktif') return false;
  return fallback === true;
}

function toNum_(val, fallback) {
  if (val === '' || val === null || val === undefined) return fallback;
  var n = Number(val);
  return isFinite(n) ? n : fallback;
}

function safeJsonParse_(raw, fallback) {
  if (typeof raw === 'object' && raw !== null) return raw;
  try {
    return JSON.parse(String(raw || ''));
  } catch (e) {
    return fallback;
  }
}

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SMART_MOSQUE_SPREADSHEET_ID');
  if (ssId) {
    try {
      return SpreadsheetApp.openById(ssId);
    } catch (err) {
      // ID tidak valid atau terhapus; lanjut fallback
    }
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty('SMART_MOSQUE_SPREADSHEET_ID', active.getId());
    return active;
  }
  var created = SpreadsheetApp.create('DB_SMART_MOSQUE_NURUL_HIDAYAH');
  props.setProperty('SMART_MOSQUE_SPREADSHEET_ID', created.getId());
  return created;
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#064E3B')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sheetToObjects_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var results = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row[0] === '' || row[0] === null) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var val = row[j];
      if (val instanceof Date) {
        obj[headers[j]] = Utilities.formatDate(val, 'Asia/Jakarta', 'yyyy-MM-dd');
      } else {
        obj[headers[j]] = val;
      }
    }
    results.push(obj);
  }
  return results;
}

function appendRowObject_(sheetName, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Sheet tidak ditemukan: ' + sheetName + '. Jalankan initializeDatabase().');
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var row = headers.map(function (h) {
    return Object.prototype.hasOwnProperty.call(obj, h) ? obj[h] : '';
  });
  sheet.appendRow(row);
  return obj;
}

function upsertRowById_(sheetName, idField, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Sheet tidak ditemukan: ' + sheetName + '. Jalankan initializeDatabase().');
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var idIdx = headers.indexOf(idField);
  if (idIdx === -1) throw new Error('Kolom ID tidak ditemukan: ' + idField);

  var rowValues = headers.map(function (h) {
    return Object.prototype.hasOwnProperty.call(obj, h) ? obj[h] : '';
  });

  if (lastRow > 1) {
    var ids = sheet.getRange(2, idIdx + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(obj[idField])) {
        sheet.getRange(i + 2, 1, 1, lastCol).setValues([rowValues]);
        return obj;
      }
    }
  }
  sheet.appendRow(rowValues);
  return obj;
}

function deleteRowById_(sheetName, idField, idVal) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return false;
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idIdx = headers.indexOf(idField);
  if (idIdx === -1) return false;
  var ids = sheet.getRange(2, idIdx + 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(idVal)) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function newId_(prefix) {
  var ts = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMddHHmmss');
  var rnd = Math.floor(100 + Math.random() * 900);
  return prefix + '-' + ts + '-' + rnd;
}

function nowIso_() {
  return new Date().toISOString();
}

function todayJakartaStr_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function clearAppCache_() {
  var cache = CacheService.getScriptCache();
  cache.removeAll(['TV_DATA_CACHE', 'DASH_CACHE', 'PRAYER_TODAY_CACHE']);
}

/* -------------------------------------------------------------------------- */
/* INISIALISASI 24 SHEET DATABASE & DEFAULT SETTINGS (IDEMPOTENT)             */
/* -------------------------------------------------------------------------- */

function initializeDatabase() {
  return withLock_(function () {
    var ss = getSpreadsheet_();

    getOrCreateSheet_(ss, SHEET_NAMES.SETTINGS, [
      'id', 'mosqueName', 'appName', 'address', 'city', 'phone', 'email', 'chairmanName',
      'bankName', 'bankAccount', 'bankHolder', 'qrisNote', 'tvSlideIntervalSec',
      'tvRunningTextSpeedSec', 'tvShowDonation', 'tvShowVerses', 'tvShowActivities',
      'tvShowDailyDoa', 'tvTheme', 'tvLayout', 'tvWallpaperMode', 'tvWallpaperOpacity',
      'tvCustomWallpapersJson', 'tvCustomWallpaperActiveId',
      'tvDoaVideoEnabled', 'tvDoaVideoAutoPlay', 'tvDoaVideoVoice', 'tvDoaVideoCategory',
      'tvDoaVideoDurationSec', 'tvDoaVideoShowLatin', 'tvDoaVideoDisplayMode', 'updatedAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.USERS, [
      'id', 'username', 'fullName', 'email', 'role', 'salt', 'passwordHash', 'active', 'lastLogin', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.ROLES, ['role', 'permissionsJson', 'description', 'status']);
    getOrCreateSheet_(ss, SHEET_NAMES.PRAYER_SETTINGS, [
      'id', 'latitude', 'longitude', 'timezoneOffsetHours', 'timezoneName', 'method',
      'fajrAngle', 'ishaAngle', 'asrMethod', 'ihtiyatMinutes', 'correctionsJson', 'hijriOffsetDays', 'updatedAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.PRAYER_SCHEDULE, [
      'id', 'date', 'imsak', 'subuh', 'syuruq', 'zuhur', 'asar', 'magrib', 'isya', 'method', 'updatedAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.IQOMAH_SETTINGS, [
      'id', 'subuh', 'zuhur', 'asar', 'magrib', 'isya', 'azanDurationSec',
      'prayerScreenDurationSec', 'autoTransition', 'alarmTone', 'alarmEnabled',
      'azanAlarmDurationSec', 'iqomahAlarmDurationSec', 'iqomahCountdownBeep', 'alarmVolume',
      'blankScreenDuringSholat',
      'manualOverrideMode', 'manualOverridePrayer', 'manualOverrideEndsAt', 'updatedAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.IMAM, ['id', 'fullName', 'title', 'phone', 'specialization', 'status', 'notes', 'createdAt']);
    getOrCreateSheet_(ss, SHEET_NAMES.MUAZIN, ['id', 'fullName', 'title', 'phone', 'specialization', 'status', 'notes', 'createdAt']);
    getOrCreateSheet_(ss, SHEET_NAMES.KHATEEB, ['id', 'fullName', 'title', 'phone', 'specialization', 'status', 'notes', 'createdAt']);
    getOrCreateSheet_(ss, SHEET_NAMES.SPEAKERS, ['id', 'fullName', 'title', 'phone', 'specialization', 'status', 'notes', 'createdAt']);
    getOrCreateSheet_(ss, SHEET_NAMES.DUTY_SCHEDULE, [
      'id', 'date', 'category', 'prayerOrSession', 'imamId', 'muazinId', 'khateebId', 'speakerId',
      'substituteImamId', 'attendanceStatus', 'approved', 'notes', 'updatedAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.HIJRI_CALENDAR, ['id', 'gregorianDate', 'hijriDay', 'hijriMonth', 'hijriYear', 'hijriLabel', 'notes']);
    getOrCreateSheet_(ss, SHEET_NAMES.ISLAMIC_EVENTS, [
      'id', 'title', 'hijriMonth', 'hijriDay', 'hijriDateLabel', 'estimatedGregorianDate',
      'category', 'description', 'verifiedOfficial', 'verificationSource'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.INCOME, [
      'id', 'date', 'category', 'fund', 'description', 'amount', 'recordedBy',
      'receiptRef', 'status', 'verifiedBy', 'verifiedAt', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.EXPENSES, [
      'id', 'date', 'category', 'fund', 'description', 'amount', 'recordedBy',
      'receiptRef', 'status', 'verifiedBy', 'verifiedAt', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.DONATIONS, [
      'id', 'date', 'program', 'donorName', 'amount', 'fund', 'method', 'status', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.CASH_BALANCE, ['id', 'fund', 'openingAmount', 'asOfDate', 'updatedAt']);
    getOrCreateSheet_(ss, SHEET_NAMES.ACTIVITIES, [
      'id', 'title', 'category', 'date', 'time', 'speaker', 'pic', 'location', 'description', 'status', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.ANNOUNCEMENTS, [
      'id', 'title', 'content', 'category', 'priority', 'startDate', 'endDate', 'active', 'durationSec', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.INVENTORY, [
      'id', 'itemCode', 'name', 'category', 'quantity', 'unit', 'condition', 'location', 'loanedTo', 'updatedAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.MAINTENANCE, [
      'id', 'title', 'assetName', 'date', 'cost', 'vendorOrPic', 'status', 'notes', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.ATTENDANCE, ['id', 'dutyId', 'officerId', 'status', 'notes', 'recordedAt']);
    getOrCreateSheet_(ss, SHEET_NAMES.DOCUMENTS, [
      'id', 'docNumber', 'kind', 'date', 'subject', 'counterparty', 'summary', 'driveUrl', 'status', 'createdAt'
    ]);
    getOrCreateSheet_(ss, SHEET_NAMES.AUDIT_LOGS, ['id', 'timestamp', 'user', 'role', 'module', 'action', 'detail']);

    setupDefaultSettings();
    clearAppCache_();
    return {
      ok: true,
      spreadsheetId: ss.getId(),
      spreadsheetUrl: ss.getUrl(),
      sheetCount: Object.keys(SHEET_NAMES).length
    };
  });
}

function setupDefaultSettings() {
  var now = nowIso_();
  var today = todayJakartaStr_();
  var yearStr = today.substring(0, 4);

  if (sheetToObjects_(SHEET_NAMES.SETTINGS).length === 0) {
    appendRowObject_(SHEET_NAMES.SETTINGS, {
      id: 'SET-001',
      mosqueName: 'Masjid Nurul Hidayah',
      appName: 'SMART MOSQUE',
      address: 'Jl. Kemang Raya No. 48, Jakarta Selatan',
      city: 'Jakarta, Indonesia',
      phone: '(021) 719-4821',
      email: 'dkm@masjidnurulhidayah.or.id',
      chairmanName: 'H. Ahmad Fauzi Rahman, M.Ag.',
      bankName: 'Bank Syariah Indonesia (BSI)',
      bankAccount: '7148 2094 5510',
      bankHolder: 'DKM Masjid Nurul Hidayah',
      qrisNote: 'Scan QRIS di serambi utama untuk infak, sedekah, dan wakaf.',
      tvSlideIntervalSec: 12,
      tvRunningTextSpeedSec: 36,
      tvShowDonation: true,
      tvShowVerses: true,
      tvShowActivities: true,
      tvShowDailyDoa: true,
      tvTheme: 'emerald',
      tvLayout: 'classic',
      tvWallpaperMode: 'slide',
      tvWallpaperOpacity: 28,
      tvCustomWallpapersJson: '[]',
      tvCustomWallpaperActiveId: '',
      tvDoaVideoEnabled: true,
      tvDoaVideoAutoPlay: true,
      tvDoaVideoVoice: 'Charon',
      tvDoaVideoCategory: 'auto',
      tvDoaVideoDurationSec: 22,
      tvDoaVideoShowLatin: true,
      tvDoaVideoDisplayMode: 'integrated',
      updatedAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.PRAYER_SETTINGS).length === 0) {
    appendRowObject_(SHEET_NAMES.PRAYER_SETTINGS, {
      id: 'PRY-001',
      latitude: -6.2088,
      longitude: 106.8456,
      timezoneOffsetHours: 7,
      timezoneName: 'Asia/Jakarta (WIB)',
      method: 'Muhammadiyah',
      fajrAngle: -18,
      ishaAngle: -18,
      asrMethod: 'Syafii',
      ihtiyatMinutes: 2,
      correctionsJson: JSON.stringify({ Imsak: 0, Subuh: 0, Syuruq: 0, Zuhur: 0, Asar: 0, Magrib: 0, Isya: 0 }),
      hijriOffsetDays: 0,
      updatedAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.IQOMAH_SETTINGS).length === 0) {
    appendRowObject_(SHEET_NAMES.IQOMAH_SETTINGS, {
      id: 'IQM-001',
      subuh: 15,
      zuhur: 10,
      asar: 10,
      magrib: 5,
      isya: 10,
      azanDurationSec: 180,
      prayerScreenDurationSec: 480,
      autoTransition: true,
      alarmTone: 'bedug_masjid',
      alarmEnabled: true,
      azanAlarmDurationSec: 12,
      iqomahAlarmDurationSec: 6,
      iqomahCountdownBeep: true,
      alarmVolume: 85,
      blankScreenDuringSholat: true,
      manualOverrideMode: 'auto',
      manualOverridePrayer: '',
      manualOverrideEndsAt: '',
      updatedAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.ROLES).length === 0) {
    Object.keys(ROLE_PERMISSIONS).forEach(function (roleName) {
      appendRowObject_(SHEET_NAMES.ROLES, {
        role: roleName,
        permissionsJson: JSON.stringify(ROLE_PERMISSIONS[roleName]),
        description: 'Hak akses standar ' + roleName,
        status: 'Aktif'
      });
    });
  }

  if (sheetToObjects_(SHEET_NAMES.USERS).length === 0) {
    var seedUsers = [
      { username: 'admin', fullName: 'H. Suhendar Pratama', email: 'admin@nurulhidayah.or.id', role: 'Super Admin', pass: 'NurulHidayah2026!' },
      { username: 'ketua', fullName: 'H. Ahmad Fauzi Rahman', email: 'ketua@nurulhidayah.or.id', role: 'Ketua DKM', pass: 'KetuaDKM2026!' },
      { username: 'sekretaris', fullName: 'Drs. Bambang Suryanto', email: 'sekretaris@nurulhidayah.or.id', role: 'Sekretaris', pass: 'Sekretaris2026!' },
      { username: 'bendahara', fullName: 'Hj. Siti Aminah', email: 'bendahara@nurulhidayah.or.id', role: 'Bendahara', pass: 'Bendahara2026!' },
      { username: 'operatortv', fullName: 'Rizky Maulana', email: 'tv@nurulhidayah.or.id', role: 'Operator TV', pass: 'OperatorTV2026!' },
      { username: 'pengurus', fullName: 'Fajar Nugroho', email: 'pengurus@nurulhidayah.or.id', role: 'Pengurus', pass: 'Pengurus2026!' },
      { username: 'jamaah', fullName: 'Tamu Jamaah', email: 'viewer@nurulhidayah.or.id', role: 'Viewer', pass: 'Jamaah2026!' }
    ];
    seedUsers.forEach(function (u) {
      var salt = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
      appendRowObject_(SHEET_NAMES.USERS, {
        id: newId_('USR'),
        username: u.username,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        salt: salt,
        passwordHash: hashPassword_(u.pass, salt),
        active: true,
        lastLogin: '',
        createdAt: now
      });
    });
  }

  if (sheetToObjects_(SHEET_NAMES.CASH_BALANCE).length === 0) {
    var funds = [
      { fund: 'Operasional', openingAmount: 42500000 },
      { fund: 'Zakat', openingAmount: 18200000 },
      { fund: 'Wakaf', openingAmount: 95000000 },
      { fund: 'Sosial', openingAmount: 14750000 },
      { fund: 'Amanah', openingAmount: 6500000 }
    ];
    funds.forEach(function (f) {
      appendRowObject_(SHEET_NAMES.CASH_BALANCE, {
        id: newId_('BAL'),
        fund: f.fund,
        openingAmount: f.openingAmount,
        asOfDate: yearStr + '-01-01',
        updatedAt: now
      });
    });
  }

  if (sheetToObjects_(SHEET_NAMES.IMAM).length === 0) {
    appendRowObject_(SHEET_NAMES.IMAM, { id: 'OFC-IM-01', fullName: 'Ust. H. Abdul Malik Al-Hafiz', title: 'Imam Besar', phone: '0812-8841-2201', specialization: 'Qiraat Hafs, Tafsir', status: 'Aktif', notes: 'Hafiz 30 Juz', createdAt: now });
    appendRowObject_(SHEET_NAMES.IMAM, { id: 'OFC-IM-02', fullName: 'Ust. Muhammad Iqbal, Lc.', title: 'Imam Rawatib', phone: '0813-7720-4108', specialization: 'Fiqih Ibadah', status: 'Aktif', notes: '', createdAt: now });
  }
  if (sheetToObjects_(SHEET_NAMES.MUAZIN).length === 0) {
    appendRowObject_(SHEET_NAMES.MUAZIN, { id: 'OFC-MZ-01', fullName: 'Bpk. Hasan Basri', title: 'Muazin Utama', phone: '0815-9920-3411', specialization: 'Hijaz & Nahawand', status: 'Aktif', notes: '', createdAt: now });
    appendRowObject_(SHEET_NAMES.MUAZIN, { id: 'OFC-MZ-02', fullName: 'Sdr. Farhan Hakim', title: 'Muazin Cadangan', phone: '0817-6612-8942', specialization: 'Bilal Jumat', status: 'Aktif', notes: '', createdAt: now });
  }
  if (sheetToObjects_(SHEET_NAMES.KHATEEB).length === 0) {
    appendRowObject_(SHEET_NAMES.KHATEEB, { id: 'OFC-KH-01', fullName: 'Dr. H. Rahmat Hidayat, M.A.', title: 'Khatib Jumat', phone: '0811-8834-5520', specialization: 'Akidah & Muamalah', status: 'Aktif', notes: '', createdAt: now });
  }
  if (sheetToObjects_(SHEET_NAMES.SPEAKERS).length === 0) {
    appendRowObject_(SHEET_NAMES.SPEAKERS, { id: 'OFC-SP-01', fullName: 'Ust. Dr. Zainuddin Anwar', title: 'Penceramah Kajian', phone: '0812-3309-7821', specialization: 'Sirah Nabawiyah', status: 'Aktif', notes: '', createdAt: now });
  }

  if (sheetToObjects_(SHEET_NAMES.DUTY_SCHEDULE).length === 0) {
    appendRowObject_(SHEET_NAMES.DUTY_SCHEDULE, {
      id: 'DUT-001',
      date: today,
      category: 'Harian',
      prayerOrSession: 'Subuh - Isya (Rawatib)',
      imamId: 'OFC-IM-01',
      muazinId: 'OFC-MZ-01',
      khateebId: 'OFC-KH-01',
      speakerId: 'OFC-SP-01',
      substituteImamId: '',
      attendanceStatus: 'Dijadwalkan',
      approved: true,
      notes: 'Jadwal resmi harian',
      updatedAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.INCOME).length === 0) {
    appendRowObject_(SHEET_NAMES.INCOME, {
      id: 'INC-SEED-01', date: today, category: 'Infak Jumat', fund: 'Operasional',
      description: 'Kotak infak salat Jumat pekan ini', amount: 6450000, recordedBy: 'Hj. Siti Aminah',
      receiptRef: 'KW-JMT-01', status: 'Terverifikasi', verifiedBy: 'H. Ahmad Fauzi Rahman', verifiedAt: now, createdAt: now
    });
    appendRowObject_(SHEET_NAMES.INCOME, {
      id: 'INC-SEED-02', date: today, category: 'Wakaf', fund: 'Wakaf',
      description: 'Wakaf kanopi tempat wudu jamaah putri', amount: 15000000, recordedBy: 'Hj. Siti Aminah',
      receiptRef: 'KW-WKF-08', status: 'Terverifikasi', verifiedBy: 'H. Ahmad Fauzi Rahman', verifiedAt: now, createdAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.EXPENSES).length === 0) {
    appendRowObject_(SHEET_NAMES.EXPENSES, {
      id: 'EXP-SEED-01', date: today, category: 'Listrik', fund: 'Operasional',
      description: 'Tagihan listrik PLN gedung utama & AC', amount: 2950000, recordedBy: 'Hj. Siti Aminah',
      receiptRef: 'INV-PLN-12', status: 'Terverifikasi', verifiedBy: 'H. Ahmad Fauzi Rahman', verifiedAt: now, createdAt: now
    });
    appendRowObject_(SHEET_NAMES.EXPENSES, {
      id: 'EXP-SEED-02', date: today, category: 'Honor Petugas', fund: 'Operasional',
      description: 'Bisyaarah imam rawatib, muazin, dan marbot', amount: 5400000, recordedBy: 'Hj. Siti Aminah',
      receiptRef: 'SLIP-HR-12', status: 'Menunggu', verifiedBy: '', verifiedAt: '', createdAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.ACTIVITIES).length === 0) {
    appendRowObject_(SHEET_NAMES.ACTIVITIES, {
      id: 'ACT-001', title: 'Kajian Subuh Ahad: Tafsir Surah Al-Baqarah', category: 'Kajian Subuh',
      date: today, time: '05:00 WIB', speaker: 'Ust. Dr. Zainuddin Anwar', pic: 'Drs. Bambang Suryanto',
      location: 'Ruang Utama Masjid Nurul Hidayah', description: 'Kajian rutin dilanjutkan sarapan bersama jamaah.',
      status: 'Terjadwal', createdAt: now
    });
    appendRowObject_(SHEET_NAMES.ACTIVITIES, {
      id: 'ACT-002', title: 'Kajian Tematik Fiqih Muamalah', category: 'Kajian Rutin',
      date: today, time: '18:30 WIB', speaker: 'Dr. H. Rahmat Hidayat, M.A.', pic: 'Fajar Nugroho',
      location: 'Ruang Utama Lantai 1', description: 'Prinsip transaksi syariah bebas riba masa kini.',
      status: 'Terjadwal', createdAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.ANNOUNCEMENTS).length === 0) {
    appendRowObject_(SHEET_NAMES.ANNOUNCEMENTS, {
      id: 'ANN-001',
      title: 'Khatib Jumat Pekan Ini',
      content: 'Salat Jumat insyaallah diimami Ust. H. Abdul Malik Al-Hafiz dan khutbah oleh Dr. H. Rahmat Hidayat, M.A. Mohon datang lebih awal.',
      category: 'Jumat',
      priority: 'Tinggi',
      startDate: today,
      endDate: '2030-12-31',
      active: true,
      durationSec: 12,
      createdAt: now
    });
    appendRowObject_(SHEET_NAMES.ANNOUNCEMENTS, {
      id: 'ANN-002',
      title: 'Himbauan Kekhusyukan Salat',
      content: 'Mohon menonaktifkan atau mengheningkan ponsel sebelum memasuki ruang salat. Luruskan dan rapatkan saf.',
      category: 'Running Text',
      priority: 'Tinggi',
      startDate: today,
      endDate: '2030-12-31',
      active: true,
      durationSec: 10,
      createdAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.INVENTORY).length === 0) {
    appendRowObject_(SHEET_NAMES.INVENTORY, {
      id: 'INV-001', itemCode: 'TV-01', name: 'Smart Android TV 55 Inch 4K', category: 'Audio & Multimedia',
      quantity: 2, unit: 'Unit', condition: 'Baik', location: 'Dinding Depan & Serambi', loanedTo: '', updatedAt: now
    });
    appendRowObject_(SHEET_NAMES.INVENTORY, {
      id: 'INV-002', itemCode: 'SND-01', name: 'Mixer Audio Digital 16 Channel', category: 'Audio & Multimedia',
      quantity: 1, unit: 'Unit', condition: 'Baik', location: 'Ruang Operator TV', loanedTo: '', updatedAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.MAINTENANCE).length === 0) {
    appendRowObject_(SHEET_NAMES.MAINTENANCE, {
      id: 'MNT-001', title: 'Servis & Cuci AC Ruang Utama', assetName: 'AC Standing 5 PK',
      date: today, cost: 1200000, vendorOrPic: 'CV Sejuk Mandiri', status: 'Dijadwalkan',
      notes: 'Persiapan kapasitas jamaah Jumat.', createdAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.DOCUMENTS).length === 0) {
    appendRowObject_(SHEET_NAMES.DOCUMENTS, {
      id: 'DOC-001', docNumber: '014/DKM-NH/XII/2026', kind: 'Surat Keluar', date: today,
      subject: 'Undangan Khatib Salat Jumat', counterparty: 'Dr. H. Rahmat Hidayat, M.A.',
      summary: 'Undangan resmi menjadi khatib Jumat pekan ini.', driveUrl: '', status: 'Selesai', createdAt: now
    });
  }

  if (sheetToObjects_(SHEET_NAMES.ISLAMIC_EVENTS).length === 0) {
    var events = [
      { id: 'EVT-01', title: 'Tahun Baru Islam 1448 H', hijriMonth: 1, hijriDay: 1, hijriDateLabel: '1 Muharram 1448 H', estimatedGregorianDate: '2026-06-16', category: 'Hari Besar', description: 'Peringatan Hijrah Nabi Muhammad SAW', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' },
      { id: 'EVT-02', title: 'Puasa Asyura', hijriMonth: 1, hijriDay: 10, hijriDateLabel: '10 Muharram 1448 H', estimatedGregorianDate: '2026-06-25', category: 'Puasa Sunnah', description: 'Puasa sunnah 10 Muharram', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' },
      { id: 'EVT-03', title: 'Maulid Nabi Muhammad SAW', hijriMonth: 3, hijriDay: 12, hijriDateLabel: '12 Rabiulawal 1448 H', estimatedGregorianDate: '2026-08-25', category: 'Hari Besar', description: 'Kajian keteladanan akhlak Rasulullah SAW', verifiedOfficial: true, verificationSource: 'SKB & KHGT' },
      { id: 'EVT-04', title: 'Isra Mikraj Nabi Muhammad SAW', hijriMonth: 7, hijriDay: 27, hijriDateLabel: '27 Rajab 1448 H', estimatedGregorianDate: '2027-01-05', category: 'Hari Besar', description: 'Peringatan perintah salat lima waktu', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' },
      { id: 'EVT-05', title: 'Nisfu Syaban', hijriMonth: 8, hijriDay: 15, hijriDateLabel: '15 Syakban 1448 H', estimatedGregorianDate: '2027-01-23', category: 'Peringatan', description: 'Pengingat persiapan bulan suci Ramadan', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' },
      { id: 'EVT-06', title: 'Awal Ramadan 1448 H', hijriMonth: 9, hijriDay: 1, hijriDateLabel: '1 Ramadan 1448 H', estimatedGregorianDate: '2027-02-08', category: 'Hari Besar', description: 'Awal ibadah puasa Ramadan & Tarawih', verifiedOfficial: false, verificationSource: 'Menunggu penetapan resmi' },
      { id: 'EVT-07', title: 'Nuzulul Quran', hijriMonth: 9, hijriDay: 17, hijriDateLabel: '17 Ramadan 1448 H', estimatedGregorianDate: '2027-02-24', category: 'Peringatan', description: 'Peringatan turunnya Al-Qur\'an', verifiedOfficial: false, verificationSource: 'Perkiraan kalender' },
      { id: 'EVT-08', title: 'Hari Raya Idulfitri 1448 H', hijriMonth: 10, hijriDay: 1, hijriDateLabel: '1 Syawal 1448 H', estimatedGregorianDate: '2027-03-10', category: 'Hari Besar', description: 'Salat Idulfitri berjamaah', verifiedOfficial: false, verificationSource: 'Menunggu penetapan resmi' },
      { id: 'EVT-09', title: 'Puasa Arafah', hijriMonth: 12, hijriDay: 9, hijriDateLabel: '9 Zulhijah 1447 H', estimatedGregorianDate: '2026-05-26', category: 'Puasa Sunnah', description: 'Puasa sunnah 9 Zulhijah', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' },
      { id: 'EVT-10', title: 'Hari Raya Iduladha 1447 H', hijriMonth: 12, hijriDay: 10, hijriDateLabel: '10 Zulhijah 1447 H', estimatedGregorianDate: '2026-05-27', category: 'Hari Besar', description: 'Salat Iduladha dan kurban', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' },
      { id: 'EVT-11', title: 'Hari Tasyrik', hijriMonth: 12, hijriDay: 11, hijriDateLabel: '11-13 Zulhijah 1447 H', estimatedGregorianDate: '2026-05-28', category: 'Peringatan', description: 'Diharamkan berpuasa pada hari Tasyrik', verifiedOfficial: true, verificationSource: 'KHGT Muhammadiyah' }
    ];
    events.forEach(function (ev) { appendRowObject_(SHEET_NAMES.ISLAMIC_EVENTS, ev); });
  }
}

/* -------------------------------------------------------------------------- */
/* KEAMANAN: HASHING, TOKEN SESI, RBAC, AUDIT LOG                             */
/* -------------------------------------------------------------------------- */

function hashPassword_(plainPassword, salt) {
  var raw = String(salt) + ':' + String(plainPassword) + ':' + APP_SALT_PEPPER;
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function logAudit_(user, role, moduleName, action, detail) {
  try {
    appendRowObject_(SHEET_NAMES.AUDIT_LOGS, {
      id: newId_('LOG'),
      timestamp: nowIso_(),
      user: user || 'System',
      role: role || 'System',
      module: moduleName,
      action: action,
      detail: String(detail || '').substring(0, 500)
    });
  } catch (err) {
    // Jangan ganggu proses utama
  }
}

function requireSession_(token, requiredPerm) {
  if (!token) throw new Error('Sesi tidak valid. Silakan login kembali.');
  var raw = CacheService.getScriptCache().get('SESS_' + String(token));
  if (!raw) throw new Error('Sesi telah berakhir. Silakan login kembali.');
  var session = JSON.parse(raw);
  if (requiredPerm) {
    var perms = ROLE_PERMISSIONS[session.role] || [];
    if (perms.indexOf('*') === -1 && perms.indexOf(requiredPerm) === -1) {
      throw new Error('Akses ditolak untuk role: ' + session.role);
    }
  }
  return session;
}

function validateSession(token) {
  try {
    var sess = requireSession_(token, null);
    return { ok: true, session: sess, permissions: ROLE_PERMISSIONS[sess.role] || [] };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

function authenticateUser(username, password) {
  var cleanUser = String(username || '').trim().toLowerCase();
  var cleanPass = String(password || '');
  if (!cleanUser || !cleanPass) return { ok: false, message: 'Username dan password wajib diisi.' };

  var users = sheetToObjects_(SHEET_NAMES.USERS);
  for (var i = 0; i < users.length; i++) {
    var u = users[i];
    if (String(u.username).trim().toLowerCase() === cleanUser) {
      if (!toBool_(u.active, true)) return { ok: false, message: 'Akun sedang dinonaktifkan.' };
      if (hashPassword_(cleanPass, u.salt) !== String(u.passwordHash)) {
        logAudit_(cleanUser, u.role, 'Auth', 'Login Gagal', 'Password salah');
        return { ok: false, message: 'Password tidak sesuai.' };
      }
      var token = Utilities.getUuid().replace(/-/g, '') + '_' + new Date().getTime();
      var session = {
        token: token,
        userId: u.id,
        username: u.username,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        permissions: ROLE_PERMISSIONS[u.role] || [],
        loggedInAt: nowIso_()
      };
      CacheService.getScriptCache().put('SESS_' + token, JSON.stringify(session), SESSION_TTL_SEC);
      u.lastLogin = nowIso_();
      upsertRowById_(SHEET_NAMES.USERS, 'id', u);
      logAudit_(u.fullName, u.role, 'Auth', 'Login', 'Login berhasil');
      return { ok: true, session: session };
    }
  }
  return { ok: false, message: 'Pengguna tidak ditemukan.' };
}

function login(username, password) {
  return authenticateUser(username, password);
}

function logout(token) {
  if (token) {
    try {
      var sess = requireSession_(token, null);
      logAudit_(sess.fullName, sess.role, 'Auth', 'Logout', 'Keluar dari sistem');
    } catch (e) {}
    CacheService.getScriptCache().remove('SESS_' + String(token));
  }
  return { ok: true };
}

function changePassword(token, oldPassword, newPassword) {
  var sess = requireSession_(token, null);
  if (!newPassword || String(newPassword).length < 8) {
    throw new Error('Password baru minimal 8 karakter.');
  }
  return withLock_(function () {
    var users = sheetToObjects_(SHEET_NAMES.USERS);
    var target = users.filter(function (u) { return String(u.id) === String(sess.userId); })[0];
    if (!target) throw new Error('User tidak ditemukan.');
    if (hashPassword_(oldPassword, target.salt) !== String(target.passwordHash)) {
      throw new Error('Password lama tidak sesuai.');
    }
    var newSalt = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
    target.salt = newSalt;
    target.passwordHash = hashPassword_(newPassword, newSalt);
    upsertRowById_(SHEET_NAMES.USERS, 'id', target);
    logAudit_(sess.fullName, sess.role, 'Auth', 'Ganti Password', 'Password diperbarui');
    return { ok: true };
  });
}

function getUsers(token) {
  var sess = requireSession_(token, null);
  if (sess.role !== 'Super Admin' && sess.role !== 'Ketua DKM') {
    throw new Error('Hanya Super Admin atau Ketua DKM yang dapat melihat daftar pengguna.');
  }
  return sheetToObjects_(SHEET_NAMES.USERS).map(function (u) {
    return {
      id: u.id, username: u.username, fullName: u.fullName, email: u.email,
      role: u.role, active: toBool_(u.active, true), lastLogin: u.lastLogin, createdAt: u.createdAt
    };
  });
}

function saveUser(token, payload) {
  var sess = requireSession_(token, null);
  if (sess.role !== 'Super Admin') throw new Error('Hanya Super Admin yang dapat mengelola pengguna.');
  var username = String(payload.username || '').trim().toLowerCase();
  var fullName = String(payload.fullName || '').trim();
  var role = String(payload.role || 'Pengurus');
  if (!username || !fullName) throw new Error('Username dan nama lengkap wajib diisi.');
  if (!ROLE_PERMISSIONS[role]) throw new Error('Role tidak valid.');

  return withLock_(function () {
    var users = sheetToObjects_(SHEET_NAMES.USERS);
    var existing = payload.id
      ? users.filter(function (u) { return String(u.id) === String(payload.id); })[0]
      : users.filter(function (u) { return String(u.username).toLowerCase() === username; })[0];

    if (!existing) {
      if (!payload.password || String(payload.password).length < 8) {
        throw new Error('Password awal minimal 8 karakter.');
      }
      var salt = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
      var rec = {
        id: newId_('USR'),
        username: username,
        fullName: fullName,
        email: String(payload.email || '').trim(),
        role: role,
        salt: salt,
        passwordHash: hashPassword_(payload.password, salt),
        active: toBool_(payload.active, true),
        lastLogin: '',
        createdAt: nowIso_()
      };
      appendRowObject_(SHEET_NAMES.USERS, rec);
      logAudit_(sess.fullName, sess.role, 'Users', 'Tambah Pengguna', rec.username + ' (' + rec.role + ')');
      return { ok: true, id: rec.id };
    }

    existing.fullName = fullName;
    existing.email = String(payload.email || existing.email || '').trim();
    existing.role = role;
    existing.active = toBool_(payload.active, true);
    if (payload.password && String(payload.password).length >= 8) {
      var newSalt = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
      existing.salt = newSalt;
      existing.passwordHash = hashPassword_(payload.password, newSalt);
    }
    upsertRowById_(SHEET_NAMES.USERS, 'id', existing);
    logAudit_(sess.fullName, sess.role, 'Users', 'Update Pengguna', existing.username + ' (' + existing.role + ')');
    return { ok: true, id: existing.id };
  });
}

/* -------------------------------------------------------------------------- */
/* PENGATURAN MASJID & TV                                                     */
/* -------------------------------------------------------------------------- */

function getMosqueSettings() {
  var rows = sheetToObjects_(SHEET_NAMES.SETTINGS);
  var raw = rows.length > 0 ? rows[0] : {
    id: 'SET-001',
    mosqueName: 'Masjid Nurul Hidayah',
    appName: 'SMART MOSQUE',
    address: 'Jl. Kemang Raya No. 48, Jakarta Selatan',
    city: 'Jakarta, Indonesia',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccount: '7148 2094 5510',
    bankHolder: 'DKM Masjid Nurul Hidayah',
    qrisNote: 'Scan QRIS di serambi utama untuk infak, sedekah, dan wakaf.',
    tvSlideIntervalSec: 12,
    tvRunningTextSpeedSec: 36,
    tvShowDonation: true,
    tvShowVerses: true,
    tvShowActivities: true,
    tvShowDailyDoa: true,
    tvTheme: 'emerald',
    tvLayout: 'classic',
    tvWallpaperMode: 'slide',
    tvWallpaperOpacity: 28,
    tvCustomWallpapersJson: '[]',
    tvCustomWallpaperActiveId: '',
    tvDoaVideoEnabled: true,
    tvDoaVideoAutoPlay: true,
    tvDoaVideoVoice: 'Charon',
    tvDoaVideoCategory: 'auto',
    tvDoaVideoDurationSec: 22,
    tvDoaVideoShowLatin: true,
    tvDoaVideoDisplayMode: 'integrated'
  };
  var parsedCustomWalls = safeJsonParse_(raw.tvCustomWallpapersJson, []);
  if (!Array.isArray(parsedCustomWalls)) parsedCustomWalls = [];
  parsedCustomWalls = parsedCustomWalls.filter(function (w) {
    return w && w.id && isValidWallpaperUrl_(w.imageUrl);
  }).slice(0, MAX_CUSTOM_WALLPAPERS);
  return Object.assign({}, raw, {
    tvSlideIntervalSec: Math.max(5, toNum_(raw.tvSlideIntervalSec, 12)),
    tvRunningTextSpeedSec: Math.max(15, toNum_(raw.tvRunningTextSpeedSec, 36)),
    tvShowDonation: toBool_(raw.tvShowDonation, true),
    tvShowVerses: toBool_(raw.tvShowVerses, true),
    tvShowActivities: toBool_(raw.tvShowActivities, true),
    tvShowDailyDoa: toBool_(raw.tvShowDailyDoa, true),
    tvTheme: VALID_TV_THEMES.indexOf(raw.tvTheme) !== -1 ? raw.tvTheme : 'emerald',
    tvLayout: VALID_TV_LAYOUTS.indexOf(raw.tvLayout) !== -1 ? raw.tvLayout : 'classic',
    tvWallpaperMode: VALID_TV_WALLPAPERS.indexOf(raw.tvWallpaperMode) !== -1 ? raw.tvWallpaperMode : 'slide',
    tvWallpaperOpacity: Math.max(0, Math.min(75, toNum_(raw.tvWallpaperOpacity, 28))),
    tvCustomWallpapers: parsedCustomWalls,
    tvCustomWallpaperActiveId: raw.tvCustomWallpaperActiveId ? String(raw.tvCustomWallpaperActiveId) : '',
    tvDoaVideoEnabled: toBool_(raw.tvDoaVideoEnabled, true),
    tvDoaVideoAutoPlay: toBool_(raw.tvDoaVideoAutoPlay, true),
    tvDoaVideoVoice: VALID_TV_VOICES.indexOf(raw.tvDoaVideoVoice) !== -1 ? raw.tvDoaVideoVoice : 'Charon',
    tvDoaVideoCategory: VALID_TV_DOA_CATS.indexOf(raw.tvDoaVideoCategory) !== -1 ? raw.tvDoaVideoCategory : 'auto',
    tvDoaVideoDurationSec: Math.max(10, Math.min(120, toNum_(raw.tvDoaVideoDurationSec, 22))),
    tvDoaVideoShowLatin: toBool_(raw.tvDoaVideoShowLatin, true),
    tvDoaVideoDisplayMode: VALID_TV_DOA_MODES.indexOf(raw.tvDoaVideoDisplayMode) !== -1 ? raw.tvDoaVideoDisplayMode : 'integrated'
  });
}

function isValidWallpaperUrl_(url) {
  if (typeof url !== 'string') return false;
  var t = url.trim();
  if (!t) return false;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(t)) return true;
  if (/^https:\/\/[^\s"'<>]+$/i.test(t)) return true;
  return false;
}

function getWallpaperFolder_() {
  var name = 'SMART_MOSQUE_WALLPAPERS';
  var folders = DriveApp.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(name);
}

function uploadCustomWallpaper(token, payload) {
  var sess = requireSession_(token, null);
  var perms = ROLE_PERMISSIONS[sess.role] || [];
  if (perms.indexOf('*') === -1 && perms.indexOf('settings') === -1 && perms.indexOf('tv_settings') === -1) {
    throw new Error('Akses ditolak untuk mengunggah wallpaper.');
  }
  payload = payload || {};
  var dataUrl = String(payload.dataUrl || '').trim();
  var match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw new Error('Format gambar tidak valid. Gunakan JPG, PNG, atau WebP.');
  }
  var mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  var base64Data = match[2];
  var rawName = String(payload.name || 'Foto Masjid').trim().substring(0, 42) || 'Foto Masjid';

  return withLock_(function () {
    var existing = getMosqueSettings();
    var list = Array.isArray(existing.tvCustomWallpapers) ? existing.tvCustomWallpapers.slice() : [];
    if (list.length >= MAX_CUSTOM_WALLPAPERS) {
      throw new Error('Maksimal ' + MAX_CUSTOM_WALLPAPERS + ' gambar unggahan tercapai.');
    }

    var id = newId_('WP');
    var ext = mimeType === 'image/png' ? 'png' : (mimeType === 'image/webp' ? 'webp' : 'jpg');
    var bytes = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(bytes, mimeType, id + '.' + ext);
    var imageUrl = dataUrl;
    var driveFileId = '';

    try {
      var folder = getWallpaperFolder_();
      var file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      driveFileId = file.getId();
      imageUrl = 'https://drive.google.com/uc?export=view&id=' + driveFileId;
    } catch (driveErr) {
      if (bytes.length > 350000) {
        throw new Error('Gagal menyimpan ke Google Drive: ' + (driveErr.message || driveErr));
      }
    }

    var item = {
      id: id,
      name: rawName,
      imageUrl: imageUrl,
      driveFileId: driveFileId,
      sizeBytes: bytes.length,
      uploadedAt: nowIso_()
    };
    list.push(item);

    var rowToSave = Object.assign({}, existing, {
      id: existing.id || 'SET-001',
      tvCustomWallpapersJson: JSON.stringify(list),
      tvCustomWallpaperActiveId: existing.tvWallpaperMode === 'none' ? id : (existing.tvCustomWallpaperActiveId || ''),
      tvWallpaperMode: existing.tvWallpaperMode === 'none' ? 'custom' : (existing.tvWallpaperMode || 'slide'),
      updatedAt: nowIso_()
    });
    delete rowToSave.tvCustomWallpapers;
    upsertRowById_(SHEET_NAMES.SETTINGS, 'id', rowToSave);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Pengaturan TV', 'Upload Wallpaper', rawName);
    return { ok: true, item: item, wallList: list };
  });
}

function deleteCustomWallpaper(token, wallpaperId) {
  var sess = requireSession_(token, null);
  var perms = ROLE_PERMISSIONS[sess.role] || [];
  if (perms.indexOf('*') === -1 && perms.indexOf('settings') === -1 && perms.indexOf('tv_settings') === -1) {
    throw new Error('Akses ditolak untuk menghapus wallpaper.');
  }
  return withLock_(function () {
    var existing = getMosqueSettings();
    var list = Array.isArray(existing.tvCustomWallpapers) ? existing.tvCustomWallpapers.slice() : [];
    var removed = null;
    var nextList = list.filter(function (w) {
      if (w.id === wallpaperId) {
        removed = w;
        return false;
      }
      return true;
    });
    if (removed && removed.driveFileId) {
      try {
        DriveApp.getFileById(removed.driveFileId).setTrashed(true);
      } catch (ignore) {}
    }
    var nextActive = existing.tvCustomWallpaperActiveId === wallpaperId ? '' : (existing.tvCustomWallpaperActiveId || '');
    var nextMode = (existing.tvWallpaperMode === 'custom' && nextList.length === 0) ? 'slide' : existing.tvWallpaperMode;
    var rowToSave = Object.assign({}, existing, {
      id: existing.id || 'SET-001',
      tvCustomWallpapersJson: JSON.stringify(nextList),
      tvCustomWallpaperActiveId: nextActive,
      tvWallpaperMode: nextMode,
      updatedAt: nowIso_()
    });
    delete rowToSave.tvCustomWallpapers;
    upsertRowById_(SHEET_NAMES.SETTINGS, 'id', rowToSave);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Pengaturan TV', 'Hapus Wallpaper', removed ? removed.name : wallpaperId);
    return { ok: true, wallList: nextList, tvWallpaperMode: nextMode, tvCustomWallpaperActiveId: nextActive };
  });
}

function getDoaZikirData() {
  return {
    doa: DEFAULT_DAILY_DOA,
    pagi: DEFAULT_ZIKIR.filter(function (z) { return z.group === 'pagi'; }),
    petang: DEFAULT_ZIKIR.filter(function (z) { return z.group === 'petang'; }),
    quotes: DEFAULT_QUOTES
  };
}

function saveMosqueSettings(token, payload) {
  var sess = requireSession_(token, null);
  var perms = ROLE_PERMISSIONS[sess.role] || [];
  if (perms.indexOf('*') === -1 && perms.indexOf('settings') === -1 && perms.indexOf('tv_settings') === -1) {
    throw new Error('Akses ditolak untuk mengubah pengaturan.');
  }
  return withLock_(function () {
    var existing = getMosqueSettings();
    var nextCustomList = Array.isArray(payload.tvCustomWallpapers)
      ? payload.tvCustomWallpapers.filter(function (w) { return w && w.id && isValidWallpaperUrl_(w.imageUrl); }).slice(0, MAX_CUSTOM_WALLPAPERS)
      : (existing.tvCustomWallpapers || []);
    var merged = Object.assign({}, existing, payload, {
      id: existing.id || 'SET-001',
      tvSlideIntervalSec: Math.max(5, toNum_(payload.tvSlideIntervalSec, existing.tvSlideIntervalSec)),
      tvRunningTextSpeedSec: Math.max(15, toNum_(payload.tvRunningTextSpeedSec, existing.tvRunningTextSpeedSec)),
      tvShowDonation: toBool_(payload.tvShowDonation, existing.tvShowDonation),
      tvShowVerses: toBool_(payload.tvShowVerses, existing.tvShowVerses),
      tvShowActivities: toBool_(payload.tvShowActivities, existing.tvShowActivities),
      tvShowDailyDoa: toBool_(payload.tvShowDailyDoa, existing.tvShowDailyDoa),
      tvTheme: VALID_TV_THEMES.indexOf(payload.tvTheme) !== -1 ? payload.tvTheme : (existing.tvTheme || 'emerald'),
      tvLayout: VALID_TV_LAYOUTS.indexOf(payload.tvLayout) !== -1 ? payload.tvLayout : (existing.tvLayout || 'classic'),
      tvWallpaperMode: VALID_TV_WALLPAPERS.indexOf(payload.tvWallpaperMode) !== -1 ? payload.tvWallpaperMode : (existing.tvWallpaperMode || 'slide'),
      tvWallpaperOpacity: Math.max(0, Math.min(75, toNum_(payload.tvWallpaperOpacity, existing.tvWallpaperOpacity))),
      tvCustomWallpapersJson: JSON.stringify(nextCustomList),
      tvCustomWallpaperActiveId: payload.tvCustomWallpaperActiveId !== undefined
        ? String(payload.tvCustomWallpaperActiveId || '')
        : (existing.tvCustomWallpaperActiveId || ''),
      tvDoaVideoEnabled: toBool_(payload.tvDoaVideoEnabled, existing.tvDoaVideoEnabled),
      tvDoaVideoAutoPlay: toBool_(payload.tvDoaVideoAutoPlay, existing.tvDoaVideoAutoPlay),
      tvDoaVideoVoice: VALID_TV_VOICES.indexOf(payload.tvDoaVideoVoice) !== -1 ? payload.tvDoaVideoVoice : (existing.tvDoaVideoVoice || 'Charon'),
      tvDoaVideoCategory: VALID_TV_DOA_CATS.indexOf(payload.tvDoaVideoCategory) !== -1 ? payload.tvDoaVideoCategory : (existing.tvDoaVideoCategory || 'auto'),
      tvDoaVideoDurationSec: Math.max(10, Math.min(120, toNum_(payload.tvDoaVideoDurationSec, existing.tvDoaVideoDurationSec))),
      tvDoaVideoShowLatin: toBool_(payload.tvDoaVideoShowLatin, existing.tvDoaVideoShowLatin),
      tvDoaVideoDisplayMode: VALID_TV_DOA_MODES.indexOf(payload.tvDoaVideoDisplayMode) !== -1 ? payload.tvDoaVideoDisplayMode : (existing.tvDoaVideoDisplayMode || 'integrated'),
      updatedAt: nowIso_()
    });
    delete merged.tvCustomWallpapers;
    upsertRowById_(SHEET_NAMES.SETTINGS, 'id', merged);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Pengaturan', 'Simpan Pengaturan', merged.mosqueName);
    return { ok: true, data: getMosqueSettings() };
  });
}

/* -------------------------------------------------------------------------- */
/* PERHITUNGAN JADWAL SALAT (MUHAMMADIYAH) & KONTROL IQOMAH                   */
/* -------------------------------------------------------------------------- */

function d2r_(d) { return d * Math.PI / 180; }
function r2d_(r) { return r * 180 / Math.PI; }
function fixAngle_(a) { return ((a % 360) + 360) % 360; }
function fixHour_(h) { return ((h % 24) + 24) % 24; }
function fmtHHMM_(mins) {
  var w = ((Math.round(mins) % 1440) + 1440) % 1440;
  var hh = Math.floor(w / 60);
  var mm = w % 60;
  return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
}

function getPrayerSettings() {
  var rows = sheetToObjects_(SHEET_NAMES.PRAYER_SETTINGS);
  var raw = rows.length > 0 ? rows[0] : {
    id: 'PRY-001',
    latitude: -6.2088,
    longitude: 106.8456,
    timezoneOffsetHours: 7,
    timezoneName: 'Asia/Jakarta (WIB)',
    method: 'Muhammadiyah',
    fajrAngle: -18,
    ishaAngle: -18,
    asrMethod: 'Syafii',
    ihtiyatMinutes: 2,
    correctionsJson: JSON.stringify({ Imsak: 0, Subuh: 0, Syuruq: 0, Zuhur: 0, Asar: 0, Magrib: 0, Isya: 0 }),
    hijriOffsetDays: 0
  };
  var corr = safeJsonParse_(raw.correctionsJson, {});
  return {
    id: raw.id || 'PRY-001',
    latitude: toNum_(raw.latitude, -6.2088),
    longitude: toNum_(raw.longitude, 106.8456),
    timezoneOffsetHours: toNum_(raw.timezoneOffsetHours, 7),
    timezoneName: raw.timezoneName || 'Asia/Jakarta (WIB)',
    method: raw.method || 'Muhammadiyah',
    fajrAngle: toNum_(raw.fajrAngle, -18),
    ishaAngle: toNum_(raw.ishaAngle, -18),
    asrMethod: raw.asrMethod === 'Hanafi' ? 'Hanafi' : 'Syafii',
    ihtiyatMinutes: toNum_(raw.ihtiyatMinutes, 2),
    corrections: {
      Imsak: toNum_(corr.Imsak, 0),
      Subuh: toNum_(corr.Subuh, 0),
      Syuruq: toNum_(corr.Syuruq, 0),
      Zuhur: toNum_(corr.Zuhur, 0),
      Asar: toNum_(corr.Asar, 0),
      Magrib: toNum_(corr.Magrib, 0),
      Isya: toNum_(corr.Isya, 0)
    },
    correctionsJson: JSON.stringify({
      Imsak: toNum_(corr.Imsak, 0),
      Subuh: toNum_(corr.Subuh, 0),
      Syuruq: toNum_(corr.Syuruq, 0),
      Zuhur: toNum_(corr.Zuhur, 0),
      Asar: toNum_(corr.Asar, 0),
      Magrib: toNum_(corr.Magrib, 0),
      Isya: toNum_(corr.Isya, 0)
    }),
    hijriOffsetDays: toNum_(raw.hijriOffsetDays, 0),
    updatedAt: raw.updatedAt || ''
  };
}

function savePrayerSettings(token, payload) {
  var sess = requireSession_(token, 'prayer');
  return withLock_(function () {
    var current = getPrayerSettings();
    var corr = payload.corrections ? payload.corrections : current.corrections;
    var method = payload.method === 'Kemenag' ? 'Kemenag' : 'Muhammadiyah';
    var next = {
      id: current.id || 'PRY-001',
      latitude: toNum_(payload.latitude, current.latitude),
      longitude: toNum_(payload.longitude, current.longitude),
      timezoneOffsetHours: toNum_(payload.timezoneOffsetHours, current.timezoneOffsetHours),
      timezoneName: payload.timezoneName || current.timezoneName,
      method: method,
      fajrAngle: toNum_(payload.fajrAngle, method === 'Muhammadiyah' ? -18 : -20),
      ishaAngle: toNum_(payload.ishaAngle, -18),
      asrMethod: payload.asrMethod === 'Hanafi' ? 'Hanafi' : 'Syafii',
      ihtiyatMinutes: Math.max(0, Math.min(15, toNum_(payload.ihtiyatMinutes, current.ihtiyatMinutes))),
      correctionsJson: JSON.stringify({
        Imsak: toNum_(corr.Imsak, 0),
        Subuh: toNum_(corr.Subuh, 0),
        Syuruq: toNum_(corr.Syuruq, 0),
        Zuhur: toNum_(corr.Zuhur, 0),
        Asar: toNum_(corr.Asar, 0),
        Magrib: toNum_(corr.Magrib, 0),
        Isya: toNum_(corr.Isya, 0)
      }),
      hijriOffsetDays: Math.max(-3, Math.min(3, toNum_(payload.hijriOffsetDays, current.hijriOffsetDays))),
      updatedAt: nowIso_()
    };
    upsertRowById_(SHEET_NAMES.PRAYER_SETTINGS, 'id', next);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Jadwal Salat', 'Update Pengaturan', method + ' Lat ' + next.latitude + ' Lon ' + next.longitude + ' Ihtiyat +' + next.ihtiyatMinutes + 'm');
    return { ok: true, data: getPrayerSettings() };
  });
}

function calculatePrayerTimes(year, month, day, settings) {
  var s = settings || getPrayerSettings();
  var lat = toNum_(s.latitude, -6.2088);
  var lon = toNum_(s.longitude, 106.8456);
  var tz = toNum_(s.timezoneOffsetHours, 7);
  var fajrA = toNum_(s.fajrAngle, s.method === 'Kemenag' ? -20 : -18);
  var ishaA = toNum_(s.ishaAngle, -18);
  var ihtiyat = toNum_(s.ihtiyatMinutes, 2);
  var corr = s.corrections ? s.corrections : safeJsonParse_(s.correctionsJson, {});

  var y = Number(year), m = Number(month), d = Number(day);
  if (m <= 2) { y -= 1; m += 12; }
  var A = Math.floor(y / 100);
  var B = 2 - A + Math.floor(A / 4);
  var jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 - lon / (15 * 24) + 0.5;
  var D = jd - 2451545.0;
  var g = fixAngle_(357.529 + 0.98560028 * D);
  var q = fixAngle_(280.459 + 0.98564736 * D);
  var L = fixAngle_(q + 1.915 * Math.sin(d2r_(g)) + 0.02 * Math.sin(d2r_(2 * g)));
  var e = 23.439 - 0.00000036 * D;
  var RA = r2d_(Math.atan2(Math.cos(d2r_(e)) * Math.sin(d2r_(L)), Math.cos(d2r_(L)))) / 15;
  var eqT = q / 15 - fixHour_(RA);
  var decl = r2d_(Math.asin(Math.sin(d2r_(e)) * Math.sin(d2r_(L))));

  function ha(angle) {
    var c = (Math.sin(d2r_(angle)) - Math.sin(d2r_(lat)) * Math.sin(d2r_(decl))) / (Math.cos(d2r_(lat)) * Math.cos(d2r_(decl)));
    return r2d_(Math.acos(Math.max(-1, Math.min(1, c)))) / 15;
  }

  var noon = 12 + tz - lon / 15 - eqT;
  var shadow = s.asrMethod === 'Hanafi' ? 2 : 1;
  var asrAlt = r2d_(Math.atan(1 / (shadow + Math.abs(Math.tan(d2r_(lat - decl))))));

  var subuhMin = Math.ceil((noon - ha(fajrA)) * 60) + ihtiyat + toNum_(corr.Subuh, 0);
  var imsakMin = subuhMin - 10 + toNum_(corr.Imsak, 0);
  var syuruqMin = Math.floor((noon - ha(-0.833)) * 60) + toNum_(corr.Syuruq, 0);
  var zuhurMin = Math.ceil(noon * 60) + ihtiyat + toNum_(corr.Zuhur, 0);
  var asarMin = Math.ceil((noon + ha(asrAlt)) * 60) + ihtiyat + toNum_(corr.Asar, 0);
  var magribMin = Math.ceil((noon + ha(-0.833)) * 60) + ihtiyat + toNum_(corr.Magrib, 0);
  var isyaMin = Math.ceil((noon + ha(ishaA)) * 60) + ihtiyat + toNum_(corr.Isya, 0);

  return {
    date: year + '-' + (month < 10 ? '0' : '') + month + '-' + (day < 10 ? '0' : '') + day,
    Imsak: fmtHHMM_(imsakMin),
    Subuh: fmtHHMM_(subuhMin),
    Syuruq: fmtHHMM_(syuruqMin),
    Zuhur: fmtHHMM_(zuhurMin),
    Asar: fmtHHMM_(asarMin),
    Magrib: fmtHHMM_(magribMin),
    Isya: fmtHHMM_(isyaMin),
    minutes: { Imsak: imsakMin, Subuh: subuhMin, Syuruq: syuruqMin, Zuhur: zuhurMin, Asar: asarMin, Magrib: magribMin, Isya: isyaMin },
    method: s.method || 'Muhammadiyah'
  };
}

function getPrayerSchedule(year, month) {
  var now = new Date();
  var y = toNum_(year, Number(Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy')));
  var m = toNum_(month, Number(Utilities.formatDate(now, 'Asia/Jakarta', 'MM')));
  var s = getPrayerSettings();
  var daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  var list = [];
  for (var d = 1; d <= daysInMonth; d++) {
    list.push(calculatePrayerTimes(y, m, d, s));
  }
  return list;
}

function getIqomahSettings() {
  var raw = sheetToObjects_(SHEET_NAMES.IQOMAH_SETTINGS)[0] || {};
  var validTones = ['bedug_masjid', 'chime_harmoni', 'sirine_lembut', 'beep_klasik', 'nasyid_lonceng'];
  var tone = validTones.indexOf(raw.alarmTone) !== -1 ? raw.alarmTone : 'bedug_masjid';
  var volRaw = (raw.alarmVolume === '' || raw.alarmVolume === undefined || raw.alarmVolume === null)
    ? 85
    : Number(raw.alarmVolume);
  var alarmVol = isFinite(volRaw) ? Math.max(0, Math.min(100, Math.round(volRaw))) : 85;
  return {
    id: raw.id || 'IQM-001',
    subuh: Math.max(1, toNum_(raw.subuh, 15)),
    zuhur: Math.max(1, toNum_(raw.zuhur, 10)),
    asar: Math.max(1, toNum_(raw.asar, 10)),
    magrib: Math.max(1, toNum_(raw.magrib, 5)),
    isya: Math.max(1, toNum_(raw.isya, 10)),
    azanDurationSec: Math.max(30, toNum_(raw.azanDurationSec, 180)),
    prayerScreenDurationSec: Math.max(60, toNum_(raw.prayerScreenDurationSec, 480)),
    autoTransition: toBool_(raw.autoTransition, true),
    alarmTone: tone,
    alarmEnabled: toBool_(raw.alarmEnabled, true),
    azanAlarmDurationSec: Math.max(5, Math.min(30, toNum_(raw.azanAlarmDurationSec, 12))),
    iqomahAlarmDurationSec: Math.max(3, Math.min(20, toNum_(raw.iqomahAlarmDurationSec, 6))),
    iqomahCountdownBeep: toBool_(raw.iqomahCountdownBeep, true),
    alarmVolume: alarmVol,
    blankScreenDuringSholat: toBool_(raw.blankScreenDuringSholat, true),
    manualOverrideMode: raw.manualOverrideMode || 'auto',
    manualOverridePrayer: raw.manualOverridePrayer || '',
    manualOverrideEndsAt: raw.manualOverrideEndsAt ? Number(raw.manualOverrideEndsAt) : null,
    updatedAt: raw.updatedAt || ''
  };
}

function saveIqomahSettings(token, payload) {
  var sess = requireSession_(token, 'iqomah');
  return withLock_(function () {
    var cur = getIqomahSettings();
    var validTones = ['bedug_masjid', 'chime_harmoni', 'sirine_lembut', 'beep_klasik', 'nasyid_lonceng'];
    var reqTone = payload && payload.alarmTone ? String(payload.alarmTone) : cur.alarmTone;
    var nextTone = validTones.indexOf(reqTone) !== -1 ? reqTone : cur.alarmTone;
    var nextVol = (payload && payload.alarmVolume !== undefined && payload.alarmVolume !== null && payload.alarmVolume !== '')
      ? Math.max(0, Math.min(100, Math.round(Number(payload.alarmVolume))))
      : cur.alarmVolume;
    if (!isFinite(nextVol)) nextVol = cur.alarmVolume;
    var next = {
      id: cur.id || 'IQM-001',
      subuh: Math.max(1, Math.min(60, toNum_(payload.subuh, cur.subuh))),
      zuhur: Math.max(1, Math.min(60, toNum_(payload.zuhur, cur.zuhur))),
      asar: Math.max(1, Math.min(60, toNum_(payload.asar, cur.asar))),
      magrib: Math.max(1, Math.min(60, toNum_(payload.magrib, cur.magrib))),
      isya: Math.max(1, Math.min(60, toNum_(payload.isya, cur.isya))),
      azanDurationSec: Math.max(30, toNum_(payload.azanDurationSec, cur.azanDurationSec)),
      prayerScreenDurationSec: Math.max(60, toNum_(payload.prayerScreenDurationSec, cur.prayerScreenDurationSec)),
      autoTransition: toBool_(payload.autoTransition, cur.autoTransition),
      alarmTone: nextTone,
      alarmEnabled: payload.alarmEnabled !== undefined ? toBool_(payload.alarmEnabled, cur.alarmEnabled) : cur.alarmEnabled,
      azanAlarmDurationSec: Math.max(5, Math.min(30, toNum_(payload.azanAlarmDurationSec, cur.azanAlarmDurationSec))),
      iqomahAlarmDurationSec: Math.max(3, Math.min(20, toNum_(payload.iqomahAlarmDurationSec, cur.iqomahAlarmDurationSec))),
      iqomahCountdownBeep: payload.iqomahCountdownBeep !== undefined ? toBool_(payload.iqomahCountdownBeep, cur.iqomahCountdownBeep) : cur.iqomahCountdownBeep,
      alarmVolume: nextVol,
      blankScreenDuringSholat: payload.blankScreenDuringSholat !== undefined ? toBool_(payload.blankScreenDuringSholat, cur.blankScreenDuringSholat) : cur.blankScreenDuringSholat,
      manualOverrideMode: cur.manualOverrideMode || 'auto',
      manualOverridePrayer: cur.manualOverridePrayer || '',
      manualOverrideEndsAt: cur.manualOverrideEndsAt || '',
      updatedAt: nowIso_()
    };
    upsertRowById_(SHEET_NAMES.IQOMAH_SETTINGS, 'id', next);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Iqomah', 'Simpan Jeda & Alarm', 'Subuh ' + next.subuh + 'm, Nada ' + next.alarmTone + ', Vol ' + next.alarmVolume + '%');
    return { ok: true, data: getIqomahSettings() };
  });
}

function setIqomahOverride(token, mode, prayer, durationSec) {
  var sess = requireSession_(token, 'iqomah');
  var allowed = ['auto', 'azan', 'iqomah_countdown', 'iqomah_now', 'sholat'];
  if (allowed.indexOf(mode) === -1) throw new Error('Mode override tidak valid.');
  return withLock_(function () {
    var cur = getIqomahSettings();
    var p = mode === 'auto' ? '' : (prayer || 'Zuhur');
    var endsAt = mode === 'auto' ? '' : (Date.now() + Math.max(15, toNum_(durationSec, 300)) * 1000);
    var next = Object.assign({}, cur, {
      manualOverrideMode: mode,
      manualOverridePrayer: p,
      manualOverrideEndsAt: endsAt,
      updatedAt: nowIso_()
    });
    upsertRowById_(SHEET_NAMES.IQOMAH_SETTINGS, 'id', next);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Iqomah', 'Kontrol Manual TV', mode + (p ? ' - ' + p : ''));
    return { ok: true, data: getIqomahSettings() };
  });
}

function getNextPrayer() {
  var now = new Date();
  var nowMs = now.getTime();
  var y = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy'));
  var m = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'MM'));
  var d = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'dd'));
  var hh = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'HH'));
  var mm = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'mm'));
  var ss = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'ss'));
  var nowSec = hh * 3600 + mm * 60 + ss;

  var ps = getPrayerSettings();
  var iq = getIqomahSettings();
  var today = calculatePrayerTimes(y, m, d, ps);

  // 1. Cek override manual admin terlebih dahulu
  if (
    iq.manualOverrideMode &&
    iq.manualOverrideMode !== 'auto' &&
    iq.manualOverridePrayer &&
    (!iq.manualOverrideEndsAt || iq.manualOverrideEndsAt > nowMs)
  ) {
    var op = iq.manualOverridePrayer;
    var rem = iq.manualOverrideEndsAt ? Math.max(0, Math.floor((iq.manualOverrideEndsAt - nowMs) / 1000)) : 300;
    var lbl = {
      azan: 'Waktu Azan ' + op,
      iqomah_countdown: 'Menuju Iqomah ' + op,
      iqomah_now: 'Iqomah ' + op + ' Telah Tiba',
      sholat: 'Salat ' + op + ' Sedang Berlangsung'
    };
    return {
      prayer: op,
      time: today[op] || '',
      remainingSec: rem,
      iqomahRemainingSec: rem,
      targetTimestamp: nowMs + rem * 1000,
      phase: iq.manualOverrideMode,
      phaseLabel: lbl[iq.manualOverrideMode] || ('Menuju Azan ' + op),
      today: today
    };
  }

  // 2. Cek jendela otomatis azan / countdown iqomah / iqomah tiba / sedang salat
  for (var i = 0; i < MANDATORY_PRAYERS.length; i++) {
    var name = MANDATORY_PRAYERS[i];
    var startSec = today.minutes[name] * 60;
    var delayMin = iq[name.toLowerCase()] || 10;
    var iqomahSec = delayMin * 60;
    var elapsed = nowSec - startSec;

    if (elapsed >= 0 && elapsed < iq.azanDurationSec) {
      var rIq = Math.max(0, iqomahSec - elapsed);
      return {
        prayer: name, time: today[name],
        remainingSec: Math.max(0, iq.azanDurationSec - elapsed),
        iqomahRemainingSec: rIq,
        targetTimestamp: nowMs + rIq * 1000,
        phase: 'azan',
        phaseLabel: 'Waktu Azan ' + name,
        today: today
      };
    }
    if (elapsed >= iq.azanDurationSec && elapsed < iqomahSec) {
      var remIq = iqomahSec - elapsed;
      return {
        prayer: name, time: today[name],
        remainingSec: remIq,
        iqomahRemainingSec: remIq,
        targetTimestamp: nowMs + remIq * 1000,
        phase: 'iqomah_countdown',
        phaseLabel: 'Menuju Iqomah ' + name,
        today: today
      };
    }
    if (elapsed >= iqomahSec && elapsed < iqomahSec + 45) {
      return {
        prayer: name, time: today[name],
        remainingSec: 0,
        iqomahRemainingSec: 0,
        targetTimestamp: nowMs,
        phase: 'iqomah_now',
        phaseLabel: 'Iqomah ' + name + ' Telah Tiba',
        today: today
      };
    }
    if (elapsed >= iqomahSec + 45 && elapsed < iqomahSec + iq.prayerScreenDurationSec) {
      var remSh = iqomahSec + iq.prayerScreenDurationSec - elapsed;
      return {
        prayer: name, time: today[name],
        remainingSec: remSh,
        iqomahRemainingSec: 0,
        targetTimestamp: nowMs + remSh * 1000,
        phase: 'sholat',
        phaseLabel: 'Salat ' + name + ' Sedang Berlangsung',
        today: today
      };
    }
  }

  // 3. Salat wajib berikutnya hari ini
  for (var j = 0; j < MANDATORY_PRAYERS.length; j++) {
    var nextName = MANDATORY_PRAYERS[j];
    var pSec = today.minutes[nextName] * 60;
    if (pSec > nowSec) {
      var remAz = pSec - nowSec;
      return {
        prayer: nextName, time: today[nextName],
        remainingSec: remAz,
        iqomahRemainingSec: (iq[nextName.toLowerCase()] || 10) * 60,
        targetTimestamp: nowMs + remAz * 1000,
        phase: 'pre_azan',
        phaseLabel: 'Menuju Azan ' + nextName,
        today: today
      };
    }
  }

  // 4. Setelah Isya -> Subuh besok
  var tmr = new Date(nowMs + 86400000);
  var tomorrow = calculatePrayerTimes(
    Number(Utilities.formatDate(tmr, 'Asia/Jakarta', 'yyyy')),
    Number(Utilities.formatDate(tmr, 'Asia/Jakarta', 'MM')),
    Number(Utilities.formatDate(tmr, 'Asia/Jakarta', 'dd')),
    ps
  );
  var remSubuh = (86400 - nowSec) + tomorrow.minutes.Subuh * 60;
  return {
    prayer: 'Subuh', time: tomorrow.Subuh,
    remainingSec: remSubuh,
    iqomahRemainingSec: (iq.subuh || 15) * 60,
    targetTimestamp: nowMs + remSubuh * 1000,
    phase: 'pre_azan',
    phaseLabel: 'Menuju Azan Subuh',
    today: today
  };
}

function getCountdownData() {
  return {
    serverTimeIso: nowIso_(),
    serverTimeMs: Date.now(),
    nextPrayer: getNextPrayer(),
    iqomah: getIqomahSettings()
  };
}

/* -------------------------------------------------------------------------- */
/* HIJRIAH & HARI BESAR                                                       */
/* -------------------------------------------------------------------------- */

function gregorianToHijri_(year, month, day, offsetDays) {
  var a = Math.floor((14 - month) / 12);
  var y = year + 4800 - a;
  var m = month + 12 * a - 3;
  var jd = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045 + toNum_(offsetDays, 0);
  var l = jd - 1948440 + 10632;
  var n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  var hMonth = Math.floor((24 * l) / 709);
  var hDay = l - Math.floor((709 * hMonth) / 24);
  var hYear = 30 * n + j - 30;
  var months = ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  return {
    day: hDay, month: hMonth, year: hYear,
    monthName: months[hMonth - 1] || 'Muharram',
    formatted: hDay + ' ' + (months[hMonth - 1] || 'Muharram') + ' ' + hYear + ' H'
  };
}

function getHijriCalendar(year, month) {
  var now = new Date();
  var y = toNum_(year, Number(Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy')));
  var m = toNum_(month, Number(Utilities.formatDate(now, 'Asia/Jakarta', 'MM')));
  var ps = getPrayerSettings();
  var daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  var days = [];
  for (var d = 1; d <= daysInMonth; d++) {
    var wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    var h = gregorianToHijri_(y, m, d, ps.hijriOffsetDays);
    var sunnah = [];
    if (wd === 1) sunnah.push('Puasa Senin');
    if (wd === 4) sunnah.push('Puasa Kamis');
    if ((h.day === 13 || h.day === 14 || h.day === 15) && h.month !== 9 && !(h.month === 12 && h.day === 13)) sunnah.push('Ayyamul Bidh');
    if (h.month === 12 && h.day === 9) sunnah.push('Puasa Arafah');
    if (h.month === 1 && h.day === 10) sunnah.push('Puasa Asyura');
    days.push({
      gregorianDate: y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d,
      weekdayIndex: wd,
      hijri: h,
      sunnahFasting: sunnah
    });
  }
  return days;
}

function getIslamicEvents() {
  return sheetToObjects_(SHEET_NAMES.ISLAMIC_EVENTS).map(function (ev) {
    return Object.assign({}, ev, { verifiedOfficial: toBool_(ev.verifiedOfficial, false) });
  });
}

function toggleIslamicEventVerified(token, id) {
  var sess = requireSession_(token, 'hijri');
  return withLock_(function () {
    var rows = sheetToObjects_(SHEET_NAMES.ISLAMIC_EVENTS);
    var target = rows.filter(function (r) { return String(r.id) === String(id); })[0];
    if (!target) throw new Error('Data hari besar tidak ditemukan.');
    target.verifiedOfficial = !toBool_(target.verifiedOfficial, false);
    upsertRowById_(SHEET_NAMES.ISLAMIC_EVENTS, 'id', target);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Kalender', 'Verifikasi Event', target.title + ' -> ' + target.verifiedOfficial);
    return { ok: true, data: target };
  });
}

/* -------------------------------------------------------------------------- */
/* IMAM, MUAZIN, KHATIB, PENCERAMAH & JADWAL TUGAS                            */
/* -------------------------------------------------------------------------- */

function getOfficerSheetByType_(type) {
  var map = {
    Imam: SHEET_NAMES.IMAM,
    Muazin: SHEET_NAMES.MUAZIN,
    Khatib: SHEET_NAMES.KHATEEB,
    Penceramah: SHEET_NAMES.SPEAKERS
  };
  return map[type] || SHEET_NAMES.IMAM;
}

function getImamList() {
  return {
    imam: sheetToObjects_(SHEET_NAMES.IMAM),
    muazin: sheetToObjects_(SHEET_NAMES.MUAZIN),
    khateeb: sheetToObjects_(SHEET_NAMES.KHATEEB),
    speakers: sheetToObjects_(SHEET_NAMES.SPEAKERS)
  };
}

function saveOfficer(token, type, payload) {
  var sess = requireSession_(token, 'officers');
  var fullName = String(payload.fullName || '').trim();
  if (!fullName) throw new Error('Nama petugas wajib diisi.');
  var sheetName = getOfficerSheetByType_(type);
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('OFC'),
      fullName: fullName,
      title: String(payload.title || type).trim(),
      phone: String(payload.phone || '').trim(),
      specialization: String(payload.specialization || '').trim(),
      status: payload.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      notes: String(payload.notes || '').trim(),
      createdAt: payload.createdAt || nowIso_()
    };
    upsertRowById_(sheetName, 'id', rec);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Petugas', 'Simpan ' + type, rec.fullName);
    return { ok: true, data: rec };
  });
}

function deleteOfficer(token, type, id) {
  var sess = requireSession_(token, 'officers');
  var sheetName = getOfficerSheetByType_(type);
  return withLock_(function () {
    var ok = deleteRowById_(sheetName, 'id', id);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Petugas', 'Hapus ' + type, id);
    return { ok: ok };
  });
}

function getDutySchedule() {
  return sheetToObjects_(SHEET_NAMES.DUTY_SCHEDULE).map(function (d) {
    return Object.assign({}, d, { approved: toBool_(d.approved, false) });
  });
}

function saveDutySchedule(token, payload) {
  var sess = requireSession_(token, 'duty');
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('DUT'),
      date: payload.date || todayJakartaStr_(),
      category: payload.category || 'Harian',
      prayerOrSession: String(payload.prayerOrSession || 'Rawatib').trim(),
      imamId: payload.imamId || '',
      muazinId: payload.muazinId || '',
      khateebId: payload.khateebId || '',
      speakerId: payload.speakerId || '',
      substituteImamId: payload.substituteImamId || '',
      attendanceStatus: payload.attendanceStatus || (payload.substituteImamId ? 'Digantikan' : 'Dijadwalkan'),
      approved: toBool_(payload.approved, false),
      notes: String(payload.notes || '').trim(),
      updatedAt: nowIso_()
    };
    upsertRowById_(SHEET_NAMES.DUTY_SCHEDULE, 'id', rec);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Jadwal Tugas', 'Simpan Jadwal', rec.category + ' ' + rec.date);
    return { ok: true, data: rec };
  });
}

/* -------------------------------------------------------------------------- */
/* KEUANGAN MASJID MULTI-DANA                                                 */
/* -------------------------------------------------------------------------- */

function getFinancialReport(token) {
  requireSession_(token, 'finance_read');
  var income = sheetToObjects_(SHEET_NAMES.INCOME);
  var expenses = sheetToObjects_(SHEET_NAMES.EXPENSES);
  var opening = sheetToObjects_(SHEET_NAMES.CASH_BALANCE);

  var summary = ALL_FUNDS.map(function (f) {
    var openRow = opening.filter(function (o) { return o.fund === f; })[0];
    var openAmt = openRow ? toNum_(openRow.openingAmount, 0) : 0;
    var incAmt = income.filter(function (r) { return r.fund === f && r.status !== 'Ditolak'; })
      .reduce(function (a, b) { return a + toNum_(b.amount, 0); }, 0);
    var expAmt = expenses.filter(function (r) { return r.fund === f && r.status !== 'Ditolak'; })
      .reduce(function (a, b) { return a + toNum_(b.amount, 0); }, 0);
    return {
      fund: f,
      openingBalance: openAmt,
      totalIncome: incAmt,
      totalExpense: expAmt,
      endingBalance: openAmt + incAmt - expAmt
    };
  });

  return {
    income: income,
    expenses: expenses,
    byFund: summary,
    totals: {
      openingBalance: summary.reduce(function (a, b) { return a + b.openingBalance; }, 0),
      totalIncome: summary.reduce(function (a, b) { return a + b.totalIncome; }, 0),
      totalExpense: summary.reduce(function (a, b) { return a + b.totalExpense; }, 0),
      endingBalance: summary.reduce(function (a, b) { return a + b.endingBalance; }, 0)
    }
  };
}

function saveIncome(token, payload) {
  var sess = requireSession_(token, 'finance');
  var amount = Number(payload.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Nominal pemasukan harus lebih dari Rp 0.');
  var desc = String(payload.description || '').trim();
  if (!desc) throw new Error('Keterangan pemasukan wajib diisi.');
  var fund = ALL_FUNDS.indexOf(payload.fund) !== -1 ? payload.fund : 'Operasional';

  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('INC'),
      date: payload.date || todayJakartaStr_(),
      category: String(payload.category || 'Infak Harian').trim(),
      fund: fund,
      description: desc,
      amount: Math.round(amount),
      recordedBy: sess.fullName,
      receiptRef: String(payload.receiptRef || '').trim(),
      status: 'Menunggu',
      verifiedBy: '',
      verifiedAt: '',
      createdAt: nowIso_()
    };
    upsertRowById_(SHEET_NAMES.INCOME, 'id', rec);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Keuangan', 'Catat Pemasukan', rec.id + ' (' + fund + ') Rp ' + rec.amount);
    return { ok: true, data: rec };
  });
}

function saveExpense(token, payload) {
  var sess = requireSession_(token, 'finance');
  var amount = Number(payload.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Nominal pengeluaran harus lebih dari Rp 0.');
  var desc = String(payload.description || '').trim();
  if (!desc) throw new Error('Keterangan pengeluaran wajib diisi.');
  var fund = ALL_FUNDS.indexOf(payload.fund) !== -1 ? payload.fund : 'Operasional';

  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('EXP'),
      date: payload.date || todayJakartaStr_(),
      category: String(payload.category || 'Pemeliharaan').trim(),
      fund: fund,
      description: desc,
      amount: Math.round(amount),
      recordedBy: sess.fullName,
      receiptRef: String(payload.receiptRef || '').trim(),
      status: 'Menunggu',
      verifiedBy: '',
      verifiedAt: '',
      createdAt: nowIso_()
    };
    upsertRowById_(SHEET_NAMES.EXPENSES, 'id', rec);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Keuangan', 'Catat Pengeluaran', rec.id + ' (' + fund + ') Rp ' + rec.amount);
    return { ok: true, data: rec };
  });
}

function verifyTransaction(token, kind, id, status) {
  var sess = requireSession_(token, 'finance_verify');
  if (status !== 'Terverifikasi' && status !== 'Ditolak') {
    throw new Error('Status verifikasi tidak valid.');
  }
  var sheetName = kind === 'expense' ? SHEET_NAMES.EXPENSES : SHEET_NAMES.INCOME;
  return withLock_(function () {
    var rows = sheetToObjects_(sheetName);
    var target = rows.filter(function (r) { return String(r.id) === String(id); })[0];
    if (!target) throw new Error('Transaksi tidak ditemukan.');
    target.status = status;
    target.verifiedBy = sess.fullName;
    target.verifiedAt = nowIso_();
    upsertRowById_(sheetName, 'id', target);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Keuangan', 'Verifikasi ' + status, id);
    return { ok: true, data: target };
  });
}

/* -------------------------------------------------------------------------- */
/* KEGIATAN, PENGUMUMAN, INVENTARIS, PEMELIHARAAN, DOKUMEN                    */
/* -------------------------------------------------------------------------- */

function getActivities() { return sheetToObjects_(SHEET_NAMES.ACTIVITIES); }

function saveActivity(token, payload) {
  var sess = requireSession_(token, 'activities');
  var title = String(payload.title || '').trim();
  if (!title) throw new Error('Judul kegiatan wajib diisi.');
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('ACT'),
      title: title,
      category: String(payload.category || 'Kajian Rutin').trim(),
      date: payload.date || todayJakartaStr_(),
      time: String(payload.time || '18:30 WIB').trim(),
      speaker: String(payload.speaker || '').trim(),
      pic: String(payload.pic || sess.fullName).trim(),
      location: String(payload.location || 'Ruang Utama Masjid').trim(),
      description: String(payload.description || '').trim(),
      status: String(payload.status || 'Terjadwal').trim(),
      createdAt: payload.createdAt || nowIso_()
    };
    upsertRowById_(SHEET_NAMES.ACTIVITIES, 'id', rec);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Kegiatan', 'Simpan Kegiatan', rec.title);
    return { ok: true, data: rec };
  });
}

function deleteActivity(token, id) {
  var sess = requireSession_(token, 'activities');
  return withLock_(function () {
    var ok = deleteRowById_(SHEET_NAMES.ACTIVITIES, 'id', id);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Kegiatan', 'Hapus Kegiatan', id);
    return { ok: ok };
  });
}

function getAnnouncements() {
  return sheetToObjects_(SHEET_NAMES.ANNOUNCEMENTS).map(function (a) {
    return Object.assign({}, a, { active: toBool_(a.active, true) });
  });
}

function saveAnnouncement(token, payload) {
  var sess = requireSession_(token, 'announcements');
  var title = String(payload.title || '').trim();
  var content = String(payload.content || '').trim();
  if (!title || !content) throw new Error('Judul dan isi pengumuman wajib diisi.');
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('ANN'),
      title: title,
      content: content,
      category: String(payload.category || 'Running Text').trim(),
      priority: String(payload.priority || 'Sedang').trim(),
      startDate: payload.startDate || todayJakartaStr_(),
      endDate: payload.endDate || '2030-12-31',
      active: toBool_(payload.active, true),
      durationSec: Math.max(5, toNum_(payload.durationSec, 12)),
      createdAt: payload.createdAt || nowIso_()
    };
    upsertRowById_(SHEET_NAMES.ANNOUNCEMENTS, 'id', rec);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Pengumuman', 'Simpan Pengumuman', rec.title);
    return { ok: true, data: rec };
  });
}

function deleteAnnouncement(token, id) {
  var sess = requireSession_(token, 'announcements');
  return withLock_(function () {
    var ok = deleteRowById_(SHEET_NAMES.ANNOUNCEMENTS, 'id', id);
    clearAppCache_();
    logAudit_(sess.fullName, sess.role, 'Pengumuman', 'Hapus Pengumuman', id);
    return { ok: ok };
  });
}

function getInventory(token) {
  requireSession_(token, 'inventory');
  return sheetToObjects_(SHEET_NAMES.INVENTORY);
}

function saveInventory(token, payload) {
  var sess = requireSession_(token, 'inventory');
  var name = String(payload.name || '').trim();
  if (!name) throw new Error('Nama barang wajib diisi.');
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('INV'),
      itemCode: String(payload.itemCode || newId_('BRG')).trim(),
      name: name,
      category: String(payload.category || 'Umum').trim(),
      quantity: Math.max(0, toNum_(payload.quantity, 1)),
      unit: String(payload.unit || 'Unit').trim(),
      condition: String(payload.condition || 'Baik').trim(),
      location: String(payload.location || 'Ruang Utama').trim(),
      loanedTo: String(payload.loanedTo || '').trim(),
      updatedAt: nowIso_()
    };
    upsertRowById_(SHEET_NAMES.INVENTORY, 'id', rec);
    logAudit_(sess.fullName, sess.role, 'Inventaris', 'Simpan Barang', rec.name);
    return { ok: true, data: rec };
  });
}

function getMaintenance(token) {
  requireSession_(token, 'maintenance');
  return sheetToObjects_(SHEET_NAMES.MAINTENANCE);
}

function saveMaintenance(token, payload) {
  var sess = requireSession_(token, 'maintenance');
  var title = String(payload.title || '').trim();
  if (!title) throw new Error('Judul pemeliharaan wajib diisi.');
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('MNT'),
      title: title,
      assetName: String(payload.assetName || '').trim(),
      date: payload.date || todayJakartaStr_(),
      cost: Math.max(0, toNum_(payload.cost, 0)),
      vendorOrPic: String(payload.vendorOrPic || sess.fullName).trim(),
      status: String(payload.status || 'Dijadwalkan').trim(),
      notes: String(payload.notes || '').trim(),
      createdAt: payload.createdAt || nowIso_()
    };
    upsertRowById_(SHEET_NAMES.MAINTENANCE, 'id', rec);
    logAudit_(sess.fullName, sess.role, 'Pemeliharaan', 'Simpan Jadwal', rec.title);
    return { ok: true, data: rec };
  });
}

function getDocuments(token) {
  requireSession_(token, 'documents');
  return sheetToObjects_(SHEET_NAMES.DOCUMENTS);
}

function saveDocument(token, payload) {
  var sess = requireSession_(token, 'documents');
  var subject = String(payload.subject || '').trim();
  if (!subject) throw new Error('Perihal dokumen wajib diisi.');
  return withLock_(function () {
    var rec = {
      id: payload.id || newId_('DOC'),
      docNumber: String(payload.docNumber || newId_('SRT')).trim(),
      kind: String(payload.kind || 'Surat Keluar').trim(),
      date: payload.date || todayJakartaStr_(),
      subject: subject,
      counterparty: String(payload.counterparty || '').trim(),
      summary: String(payload.summary || '').trim(),
      driveUrl: String(payload.driveUrl || '').trim(),
      status: String(payload.status || 'Arsip').trim(),
      createdAt: payload.createdAt || nowIso_()
    };
    upsertRowById_(SHEET_NAMES.DOCUMENTS, 'id', rec);
    logAudit_(sess.fullName, sess.role, 'Dokumen', 'Simpan Dokumen', rec.docNumber + ' - ' + rec.subject);
    return { ok: true, data: rec };
  });
}

/* -------------------------------------------------------------------------- */
/* DASHBOARD, TV DIGITAL SIGNAGE, EXPORT & AUDIT                              */
/* -------------------------------------------------------------------------- */

function getDashboardData(token) {
  var sess = requireSession_(token, 'dashboard');
  var perms = ROLE_PERMISSIONS[sess.role] || [];
  var canReadFinance = perms.indexOf('*') !== -1 || perms.indexOf('finance_read') !== -1;
  var finance = canReadFinance ? getFinancialReport(token) : null;
  return {
    settings: getMosqueSettings(),
    prayerSettings: getPrayerSettings(),
    countdown: getCountdownData(),
    canReadFinance: canReadFinance,
    financeTotals: finance ? finance.totals : null,
    financeByFund: finance ? finance.byFund : [],
    financeIncome: finance ? finance.income : [],
    financeExpenses: finance ? finance.expenses : [],
    activities: getActivities().slice(0, 6),
    announcements: getAnnouncements().filter(function (a) { return a.active; }),
    officers: getImamList(),
    duties: getDutySchedule()
  };
}

function getTVDisplayData() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('TV_DATA_CACHE');
  if (cached) {
    var parsed = JSON.parse(cached);
    // Selalu refresh countdown agar akurat per detik meski payload di-cache
    parsed.serverTimeIso = nowIso_();
    parsed.serverTimeMs = Date.now();
    parsed.countdown = getCountdownData();
    return parsed;
  }

  var now = new Date();
  var y = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy'));
  var m = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'MM'));
  var d = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'dd'));
  var todayIso = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy-MM-dd');
  var ps = getPrayerSettings();
  var priorityRank = { Tinggi: 0, Sedang: 1, Rendah: 2 };

  var activeAnnouncements = getAnnouncements()
    .filter(function (a) {
      return a.active && (!a.startDate || a.startDate <= todayIso) && (!a.endDate || a.endDate >= todayIso);
    })
    .sort(function (a, b) {
      return (priorityRank[a.priority] !== undefined ? priorityRank[a.priority] : 1) -
             (priorityRank[b.priority] !== undefined ? priorityRank[b.priority] : 1);
    });

  var payload = {
    serverTimeIso: now.toISOString(),
    serverTimeMs: now.getTime(),
    settings: getMosqueSettings(),
    prayerSettings: ps,
    prayerToday: calculatePrayerTimes(y, m, d, ps),
    hijriToday: gregorianToHijri_(y, m, d, ps.hijriOffsetDays),
    countdown: getCountdownData(),
    officers: getImamList(),
    duties: getDutySchedule().filter(function (x) { return x.approved; }),
    announcements: activeAnnouncements,
    activities: getActivities().filter(function (a) { return a.status !== 'Dibatalkan'; }).slice(0, 6),
    events: getIslamicEvents(),
    quotes: DEFAULT_QUOTES,
    dailyDoa: DEFAULT_DAILY_DOA,
    zikir: DEFAULT_ZIKIR
  };
  cache.put('TV_DATA_CACHE', JSON.stringify(payload), 30);
  return payload;
}

function exportReport(token) {
  var report = getFinancialReport(token);
  var rows = [['ID', 'Jenis', 'Tanggal', 'Kategori', 'Dana', 'Keterangan', 'Nominal (IDR)', 'Pencatat', 'Bukti', 'Status', 'Diverifikasi Oleh']];
  report.income.forEach(function (r) {
    rows.push([r.id, 'Pemasukan', r.date, r.category, r.fund, r.description, r.amount, r.recordedBy, r.receiptRef, r.status, r.verifiedBy]);
  });
  report.expenses.forEach(function (r) {
    rows.push([r.id, 'Pengeluaran', r.date, r.category, r.fund, r.description, r.amount, r.recordedBy, r.receiptRef, r.status, r.verifiedBy]);
  });
  var csv = rows.map(function (row) {
    return row.map(function (cell) {
      var s = String(cell === undefined || cell === null ? '' : cell);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    }).join(',');
  }).join('\r\n');
  return { ok: true, filename: 'Laporan_Keuangan_Masjid_Nurul_Hidayah_' + todayJakartaStr_() + '.csv', csv: csv };
}

function getAuditLogs(token) {
  requireSession_(token, 'audit');
  return sheetToObjects_(SHEET_NAMES.AUDIT_LOGS).reverse().slice(0, 200);
}
