export type RoleName =
  | 'Super Admin'
  | 'Ketua DKM'
  | 'Sekretaris'
  | 'Bendahara'
  | 'Operator TV'
  | 'Pengurus'
  | 'Viewer';

export type FundType = 'Operasional' | 'Zakat' | 'Wakaf' | 'Sosial' | 'Amanah';

export type IncomeCategory =
  | 'Infak Harian'
  | 'Infak Jumat'
  | 'Sedekah'
  | 'Donasi'
  | 'Zakat'
  | 'Wakaf'
  | 'Bantuan'
  | 'Pendapatan Lainnya';

export type ExpenseCategory =
  | 'Listrik'
  | 'Air'
  | 'Kebersihan'
  | 'Pemeliharaan'
  | 'Honor Petugas'
  | 'Perlengkapan'
  | 'Kegiatan'
  | 'Sosial'
  | 'Pengeluaran Lainnya';

export type VerificationStatus = 'Menunggu' | 'Terverifikasi' | 'Ditolak';

export type OfficerType = 'Imam' | 'Muazin' | 'Khatib' | 'Penceramah' | 'Marbot' | 'Pengurus';

export type PrayerName = 'Imsak' | 'Subuh' | 'Syuruq' | 'Zuhur' | 'Asar' | 'Magrib' | 'Isya';

export type MandatoryPrayer = 'Subuh' | 'Zuhur' | 'Asar' | 'Magrib' | 'Isya';

export type AlarmToneId =
  | 'bedug_masjid'
  | 'chime_harmoni'
  | 'sirine_lembut'
  | 'beep_klasik'
  | 'nasyid_lonceng';

export type TvThemeId =
  | 'emerald'
  | 'navy'
  | 'charcoal'
  | 'teal'
  | 'burgundy'
  | 'bronze'
  | 'slate'
  | 'violet'
  | 'forest'
  | 'ivory';

export type TvLayoutId = 'classic' | 'centered' | 'sidebar' | 'cinema' | 'video_doa';

export type TvDoaVideoCategory = 'auto' | 'doa' | 'pagi' | 'petang';

export type TvDoaVideoVoice = 'Charon' | 'Zephyr' | 'Kore' | 'Puck';

export type TvDoaVideoDisplayMode = 'integrated' | 'fullscreen_video';

export type TvWallpaperMode =
  | 'slide'
  | 'hero'
  | 'dawn'
  | 'courtyard'
  | 'interior'
  | 'night'
  | 'custom'
  | 'none';

export interface TvCustomWallpaper {
  id: string;
  name: string;
  imageUrl: string;
  sizeBytes?: number;
  uploadedAt: string;
}

export type DoaZikirGroup = 'doa' | 'pagi' | 'petang';

export interface DoaZikirItem {
  id: string;
  group: DoaZikirGroup;
  title: string;
  arabic: string;
  latin: string;
  translation: string;
  source: string;
  repeatCount: number;
  note?: string;
}

export interface MosqueSettings {
  id: string;
  mosqueName: string;
  appName: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  chairmanName: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  qrisNote: string;
  tvSlideIntervalSec: number;
  tvRunningTextSpeedSec: number;
  tvShowDonation: boolean;
  tvShowVerses: boolean;
  tvShowActivities: boolean;
  tvShowDailyDoa: boolean;
  tvTheme: TvThemeId;
  tvLayout: TvLayoutId;
  tvWallpaperMode: TvWallpaperMode;
  tvWallpaperOpacity: number;
  tvCustomWallpapers: TvCustomWallpaper[];
  tvCustomWallpaperActiveId?: string;
  tvDoaVideoEnabled: boolean;
  tvDoaVideoAutoPlay: boolean;
  tvDoaVideoVoice: TvDoaVideoVoice;
  tvDoaVideoCategory: TvDoaVideoCategory;
  tvDoaVideoDurationSec: number;
  tvDoaVideoShowLatin: boolean;
  tvDoaVideoDisplayMode: TvDoaVideoDisplayMode;
  updatedAt: string;
}

export interface PrayerSettings {
  id: string;
  latitude: number;
  longitude: number;
  timezoneOffsetHours: number;
  timezoneName: string;
  method: 'Muhammadiyah' | 'Kemenag';
  fajrAngle: number;
  ishaAngle: number;
  asrMethod: 'Syafii' | 'Hanafi';
  ihtiyatMinutes: number;
  corrections: Record<PrayerName, number>;
  hijriOffsetDays: number;
  updatedAt: string;
}

export interface PrayerScheduleHistory {
  id: string;
  changedBy: string;
  summary: string;
  timestamp: string;
}

export interface IqomahSettings {
  id: string;
  delays: Record<MandatoryPrayer, number>;
  azanDurationSec: number;
  prayerScreenDurationSec: number;
  autoTransition: boolean;
  alarmTone: AlarmToneId;
  alarmEnabled: boolean;
  azanAlarmDurationSec: number;
  iqomahAlarmDurationSec: number;
  iqomahCountdownBeep: boolean;
  alarmVolume: number;
  blankScreenDuringSholat: boolean;
  manualOverrideMode: 'auto' | 'pre_azan' | 'azan' | 'iqomah_countdown' | 'iqomah_now' | 'sholat';
  manualOverridePrayer: MandatoryPrayer | null;
  manualOverrideEndsAt: number | null;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: RoleName;
  passwordHash: string;
  salt: string;
  active: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface OfficerRecord {
  id: string;
  type: OfficerType;
  fullName: string;
  title: string;
  phone: string;
  specialization: string;
  status: 'Aktif' | 'Nonaktif';
  photoInitials: string;
  notes?: string;
  createdAt: string;
}

export interface DutyScheduleRecord {
  id: string;
  date: string;
  category: 'Harian' | 'Jumat' | 'Tarawih' | 'Kajian';
  prayerOrSession: string;
  imamId: string;
  muazinId: string;
  khateebId?: string;
  speakerId?: string;
  substituteImamId?: string;
  attendanceStatus: 'Dijadwalkan' | 'Hadir' | 'Digantikan' | 'Tidak Hadir';
  approved: boolean;
  notes?: string;
  updatedAt: string;
}

export interface IslamicEventRecord {
  id: string;
  title: string;
  hijriMonth: number;
  hijriDay: number;
  hijriDateLabel: string;
  estimatedGregorianDate: string;
  category: 'Hari Besar' | 'Puasa Sunnah' | 'Peringatan';
  description: string;
  verifiedOfficial: boolean;
  verificationSource?: string;
}

export interface FinancialTransaction {
  id: string;
  kind: 'income' | 'expense';
  date: string;
  category: IncomeCategory | ExpenseCategory;
  fund: FundType;
  description: string;
  amount: number;
  recordedBy: string;
  receiptRef?: string;
  status: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface CashBalanceOpening {
  fund: FundType;
  openingAmount: number;
  asOfDate: string;
}

export interface ActivityRecord {
  id: string;
  title: string;
  category:
    | 'Kajian Rutin'
    | 'Kajian Subuh'
    | 'Kajian Jumat'
    | 'Ramadan'
    | 'Tarawih'
    | 'Tadarus'
    | 'PHBI'
    | 'Sosial'
    | 'Zakat Fitrah'
    | 'Kurban';
  date: string;
  time: string;
  speaker: string;
  pic: string;
  location: string;
  description: string;
  status: 'Terjadwal' | 'Berlangsung' | 'Selesai' | 'Dibatalkan';
  createdAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  content: string;
  category:
    | 'Running Text'
    | 'Kegiatan'
    | 'Jumat'
    | 'Donasi'
    | 'Kehilangan'
    | 'Sosial'
    | 'Ramadan'
    | 'Idulfitri'
    | 'Iduladha';
  priority: 'Tinggi' | 'Sedang' | 'Rendah';
  startDate: string;
  endDate: string;
  active: boolean;
  durationSec: number;
  createdAt: string;
}

export interface InventoryRecord {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  condition: 'Baik' | 'Perlu Perbaikan' | 'Rusak';
  location: string;
  loanedTo?: string;
  updatedAt: string;
}

export interface MaintenanceRecord {
  id: string;
  title: string;
  assetName: string;
  date: string;
  cost: number;
  vendorOrPic: string;
  status: 'Dijadwalkan' | 'Dalam Proses' | 'Selesai';
  notes: string;
  createdAt: string;
}

export interface DocumentRecord {
  id: string;
  docNumber: string;
  kind: 'Surat Masuk' | 'Surat Keluar' | 'Notulen Rapat' | 'Pengaduan Jamaah' | 'Dokumentasi';
  date: string;
  subject: string;
  counterparty: string;
  summary: string;
  status: 'Arsip' | 'Ditindaklanjuti' | 'Selesai';
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  user: string;
  role: RoleName;
  module: string;
  action: string;
  detail: string;
}

export interface QuranHadithQuote {
  id: string;
  kind: 'Ayat' | 'Hadis';
  arabic: string;
  translation: string;
  source: string;
}

export interface SmartMosqueState {
  version: number;
  mosqueSettings: MosqueSettings;
  prayerSettings: PrayerSettings;
  prayerHistory: PrayerScheduleHistory[];
  iqomahSettings: IqomahSettings;
  users: UserRecord[];
  officers: OfficerRecord[];
  dutySchedules: DutyScheduleRecord[];
  islamicEvents: IslamicEventRecord[];
  transactions: FinancialTransaction[];
  openingBalances: CashBalanceOpening[];
  activities: ActivityRecord[];
  announcements: AnnouncementRecord[];
  inventory: InventoryRecord[];
  maintenance: MaintenanceRecord[];
  documents: DocumentRecord[];
  auditLogs: AuditLogRecord[];
  quotes: QuranHadithQuote[];
  lastSyncedAt: string;
}

export type AppRoute =
  | 'dashboard'
  | 'tv'
  | 'prayer-schedule'
  | 'iqomah'
  | 'doa-zikir'
  | 'officers'
  | 'duty-schedule'
  | 'hijri-calendar'
  | 'income'
  | 'expenses'
  | 'financial-report'
  | 'activities'
  | 'announcements'
  | 'inventory'
  | 'maintenance'
  | 'dkm-admin'
  | 'documents'
  | 'audit-logs'
  | 'mosque-settings'
  | 'tv-settings'
  | 'users'
  | 'gas-export';
