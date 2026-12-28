import type { TvLayoutId, TvThemeId, TvWallpaperMode } from './types';

export interface TvThemeConfig {
  id: TvThemeId;
  name: string;
  subtitle: string;
  isLight: boolean;
  swatchGradient: string;
  swatchAccent: string;
  swatchTile: string;
  bgStyle: string;
  overlayBgStyle: string;
  vignetteColor: string;
  panelBg: string;
  panelBorder: string;
  dividerColor: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  tileBg: string;
  tileBorder: string;
  tileActiveBg: string;
  tileActiveBorder: string;
  tileActiveText: string;
  tileActiveSub: string;
  marqueeBg: string;
  marqueeBorder: string;
  marqueeText: string;
  photoOpacity: number;
  logoRing: string;
}

export const TV_THEMES: TvThemeConfig[] = [
  {
    id: 'emerald',
    name: 'Emerald Nabawi',
    subtitle: 'Hijau zamrud klasik & emas hangat',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #04241D 0%, #064E3B 60%, #031B16 100%)',
    swatchAccent: '#E2C25F',
    swatchTile: '#047857',
    bgStyle: 'linear-gradient(145deg, #04241D 0%, #064E3B 54%, #051B18 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #064E3B 0%, #031B16 100%)',
    vignetteColor: 'rgba(3, 23, 18, 0.72)',
    panelBg: 'rgba(2, 33, 27, 0.62)',
    panelBorder: 'rgba(226, 194, 95, 0.28)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#D1FAE5',
    textMuted: 'rgba(209, 250, 229, 0.78)',
    accent: '#E2C25F',
    accentSoft: '#FDE68A',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(255, 255, 255, 0.16)',
    tileActiveBg: '#047857',
    tileActiveBorder: '#E2C25F',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FDE68A',
    marqueeBg: 'rgba(3, 31, 25, 0.94)',
    marqueeBorder: 'rgba(197, 155, 39, 0.4)',
    marqueeText: '#ECFDF5',
    photoOpacity: 0.15,
    logoRing: 'rgba(226, 194, 95, 0.65)',
  },
  {
    id: 'navy',
    name: 'Midnight Sapphire',
    subtitle: 'Biru malam elegan & aksen emas',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #071525 0%, #102849 60%, #05101D 100%)',
    swatchAccent: '#F0C75E',
    swatchTile: '#1D4ED8',
    bgStyle: 'linear-gradient(145deg, #071525 0%, #102849 55%, #05101D 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #122E54 0%, #05101D 100%)',
    vignetteColor: 'rgba(5, 16, 29, 0.74)',
    panelBg: 'rgba(10, 24, 46, 0.66)',
    panelBorder: 'rgba(240, 199, 94, 0.28)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#DBEAFE',
    textMuted: 'rgba(219, 234, 254, 0.76)',
    accent: '#F0C75E',
    accentSoft: '#FDE68A',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(191, 219, 254, 0.2)',
    tileActiveBg: '#1D4ED8',
    tileActiveBorder: '#F0C75E',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF08A',
    marqueeBg: 'rgba(5, 15, 28, 0.94)',
    marqueeBorder: 'rgba(240, 199, 94, 0.38)',
    marqueeText: '#EFF6FF',
    photoOpacity: 0.14,
    logoRing: 'rgba(240, 199, 94, 0.65)',
  },
  {
    id: 'charcoal',
    name: 'Obsidian Gold',
    subtitle: 'Arang minimalis kontras tinggi',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #0D1110 0%, #1F2422 60%, #090B0B 100%)',
    swatchAccent: '#E5BE5C',
    swatchTile: '#B89124',
    bgStyle: 'linear-gradient(145deg, #0E1111 0%, #1D2220 55%, #090B0B 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #232826 0%, #080A0A 100%)',
    vignetteColor: 'rgba(9, 11, 11, 0.76)',
    panelBg: 'rgba(18, 22, 21, 0.72)',
    panelBorder: 'rgba(229, 190, 92, 0.3)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#E5E7EB',
    textMuted: 'rgba(229, 231, 235, 0.74)',
    accent: '#E5BE5C',
    accentSoft: '#FDE68A',
    tileBg: 'rgba(255, 255, 255, 0.06)',
    tileBorder: 'rgba(255, 255, 255, 0.14)',
    tileActiveBg: '#A6821F',
    tileActiveBorder: '#FDE68A',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF9C3',
    marqueeBg: 'rgba(10, 12, 12, 0.96)',
    marqueeBorder: 'rgba(229, 190, 92, 0.4)',
    marqueeText: '#F3F4F6',
    photoOpacity: 0.12,
    logoRing: 'rgba(229, 190, 92, 0.7)',
  },
  {
    id: 'teal',
    name: 'Turquoise Andalus',
    subtitle: 'Toska Alhambra & aksen pasir',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #062C33 0%, #0D5C63 58%, #041F26 100%)',
    swatchAccent: '#F3D081',
    swatchTile: '#0F766E',
    bgStyle: 'linear-gradient(145deg, #052930 0%, #0E5860 55%, #041C22 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #0E5860 0%, #041C22 100%)',
    vignetteColor: 'rgba(4, 28, 34, 0.7)',
    panelBg: 'rgba(4, 36, 42, 0.65)',
    panelBorder: 'rgba(243, 208, 129, 0.3)',
    dividerColor: 'rgba(255, 255, 255, 0.15)',
    textPrimary: '#FFFFFF',
    textSecondary: '#CCFBF1',
    textMuted: 'rgba(204, 251, 241, 0.78)',
    accent: '#F3D081',
    accentSoft: '#FEF08A',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(153, 246, 228, 0.2)',
    tileActiveBg: '#0F766E',
    tileActiveBorder: '#F3D081',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF08A',
    marqueeBg: 'rgba(3, 25, 30, 0.94)',
    marqueeBorder: 'rgba(243, 208, 129, 0.38)',
    marqueeText: '#F0FDFA',
    photoOpacity: 0.14,
    logoRing: 'rgba(243, 208, 129, 0.65)',
  },
  {
    id: 'burgundy',
    name: 'Royal Kiswah',
    subtitle: 'Marun anggun bernuansa emas',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #2D0B14 0%, #581C2E 58%, #1C060C 100%)',
    swatchAccent: '#ECC86E',
    swatchTile: '#881337',
    bgStyle: 'linear-gradient(145deg, #2A0A13 0%, #581C2E 55%, #1A060C 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #5E1D31 0%, #19050B 100%)',
    vignetteColor: 'rgba(26, 6, 12, 0.72)',
    panelBg: 'rgba(39, 10, 19, 0.66)',
    panelBorder: 'rgba(236, 200, 110, 0.3)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#FFE4E6',
    textMuted: 'rgba(255, 228, 230, 0.78)',
    accent: '#ECC86E',
    accentSoft: '#FDE68A',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(254, 205, 211, 0.2)',
    tileActiveBg: '#9F1239',
    tileActiveBorder: '#ECC86E',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF08A',
    marqueeBg: 'rgba(24, 6, 11, 0.94)',
    marqueeBorder: 'rgba(236, 200, 110, 0.4)',
    marqueeText: '#FFF1F2',
    photoOpacity: 0.13,
    logoRing: 'rgba(236, 200, 110, 0.65)',
  },
  {
    id: 'bronze',
    name: 'Desert Sand',
    subtitle: 'Perunggu hangat gurun Haramain',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #281B10 0%, #5C3D24 58%, #1B120B 100%)',
    swatchAccent: '#F3D28A',
    swatchTile: '#9A6324',
    bgStyle: 'linear-gradient(145deg, #281A0F 0%, #5C3D24 56%, #1A110A 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #5C3D24 0%, #18100A 100%)',
    vignetteColor: 'rgba(26, 17, 10, 0.72)',
    panelBg: 'rgba(38, 25, 14, 0.68)',
    panelBorder: 'rgba(243, 210, 138, 0.32)',
    dividerColor: 'rgba(255, 245, 225, 0.15)',
    textPrimary: '#FFFDF7',
    textSecondary: '#FDECC8',
    textMuted: 'rgba(253, 236, 200, 0.78)',
    accent: '#F3D28A',
    accentSoft: '#FEF3C7',
    tileBg: 'rgba(255, 248, 230, 0.08)',
    tileBorder: 'rgba(243, 210, 138, 0.22)',
    tileActiveBg: '#92400E',
    tileActiveBorder: '#F3D28A',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF3C7',
    marqueeBg: 'rgba(24, 15, 9, 0.95)',
    marqueeBorder: 'rgba(243, 210, 138, 0.4)',
    marqueeText: '#FFFBEB',
    photoOpacity: 0.15,
    logoRing: 'rgba(243, 210, 138, 0.68)',
  },
  {
    id: 'slate',
    name: 'Granite Modern',
    subtitle: 'Abu granit modern & aksen cyan',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #111827 0%, #334155 60%, #0F172A 100%)',
    swatchAccent: '#67E8F9',
    swatchTile: '#0E7490',
    bgStyle: 'linear-gradient(145deg, #111827 0%, #334155 56%, #0F172A 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #334155 0%, #0B1220 100%)',
    vignetteColor: 'rgba(15, 23, 42, 0.7)',
    panelBg: 'rgba(15, 23, 42, 0.65)',
    panelBorder: 'rgba(103, 232, 249, 0.26)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#E2E8F0',
    textMuted: 'rgba(226, 232, 240, 0.76)',
    accent: '#67E8F9',
    accentSoft: '#CFFAFE',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(203, 213, 225, 0.18)',
    tileActiveBg: '#0E7490',
    tileActiveBorder: '#67E8F9',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#CFFAFE',
    marqueeBg: 'rgba(10, 15, 28, 0.94)',
    marqueeBorder: 'rgba(103, 232, 249, 0.34)',
    marqueeText: '#F1F5F9',
    photoOpacity: 0.14,
    logoRing: 'rgba(103, 232, 249, 0.6)',
  },
  {
    id: 'violet',
    name: 'Twilight Lavender',
    subtitle: 'Ungu senja Magrib & emas lembut',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #1E1333 0%, #3B2364 58%, #140C24 100%)',
    swatchAccent: '#F5D076',
    swatchTile: '#6D28D9',
    bgStyle: 'linear-gradient(145deg, #1E1233 0%, #3C2466 56%, #130B22 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #422770 0%, #120A20 100%)',
    vignetteColor: 'rgba(19, 11, 34, 0.72)',
    panelBg: 'rgba(26, 15, 46, 0.66)',
    panelBorder: 'rgba(245, 208, 118, 0.28)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#EDE9FE',
    textMuted: 'rgba(237, 233, 254, 0.76)',
    accent: '#F5D076',
    accentSoft: '#FDE68A',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(221, 214, 254, 0.2)',
    tileActiveBg: '#6D28D9',
    tileActiveBorder: '#F5D076',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF08A',
    marqueeBg: 'rgba(17, 10, 30, 0.94)',
    marqueeBorder: 'rgba(245, 208, 118, 0.36)',
    marqueeText: '#F5F3FF',
    photoOpacity: 0.14,
    logoRing: 'rgba(245, 208, 118, 0.62)',
  },
  {
    id: 'forest',
    name: 'Olive Medina',
    subtitle: 'Hijau zaitun teduh & gandum emas',
    isLight: false,
    swatchGradient: 'linear-gradient(135deg, #1A2614 0%, #364D24 58%, #121A0E 100%)',
    swatchAccent: '#E9D373',
    swatchTile: '#4D7C0F',
    bgStyle: 'linear-gradient(145deg, #1A2514 0%, #364D24 55%, #11190D 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #3B5427 0%, #10170C 100%)',
    vignetteColor: 'rgba(17, 25, 13, 0.7)',
    panelBg: 'rgba(24, 34, 18, 0.66)',
    panelBorder: 'rgba(233, 211, 115, 0.28)',
    dividerColor: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: '#ECFCCB',
    textMuted: 'rgba(236, 252, 203, 0.76)',
    accent: '#E9D373',
    accentSoft: '#FEF08A',
    tileBg: 'rgba(255, 255, 255, 0.08)',
    tileBorder: 'rgba(217, 249, 157, 0.2)',
    tileActiveBg: '#4D7C0F',
    tileActiveBorder: '#E9D373',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FEF9C3',
    marqueeBg: 'rgba(15, 22, 11, 0.94)',
    marqueeBorder: 'rgba(233, 211, 115, 0.36)',
    marqueeText: '#F7FEE7',
    photoOpacity: 0.15,
    logoRing: 'rgba(233, 211, 115, 0.62)',
  },
  {
    id: 'ivory',
    name: 'Marble Daylight',
    subtitle: 'Marmer terang siang hari & zamrud',
    isLight: true,
    swatchGradient: 'linear-gradient(135deg, #FAF8F2 0%, #EAE4D3 60%, #F5F1E6 100%)',
    swatchAccent: '#065F46',
    swatchTile: '#047857',
    bgStyle: 'linear-gradient(145deg, #FAF8F2 0%, #EDE7D9 55%, #F6F3EB 100%)',
    overlayBgStyle: 'radial-gradient(circle at 50% 35%, #FFFFFF 0%, #EBE3CF 100%)',
    vignetteColor: 'rgba(250, 248, 242, 0.68)',
    panelBg: 'rgba(255, 255, 255, 0.86)',
    panelBorder: 'rgba(180, 140, 40, 0.38)',
    dividerColor: 'rgba(15, 23, 42, 0.12)',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#52635B',
    accent: '#9A6F10',
    accentSoft: '#065F46',
    tileBg: 'rgba(255, 255, 255, 0.86)',
    tileBorder: 'rgba(15, 23, 42, 0.12)',
    tileActiveBg: '#064E3B',
    tileActiveBorder: '#C59B27',
    tileActiveText: '#FFFFFF',
    tileActiveSub: '#FDE68A',
    marqueeBg: '#064E3B',
    marqueeBorder: '#C59B27',
    marqueeText: '#FFFFFF',
    photoOpacity: 0.08,
    logoRing: 'rgba(197, 155, 39, 0.85)',
  },
];

export const TV_THEME_IDS: TvThemeId[] = TV_THEMES.map((t) => t.id);

export function getTvTheme(id?: string): TvThemeConfig {
  return TV_THEMES.find((t) => t.id === id) || TV_THEMES[0];
}

export interface TvLayoutConfig {
  id: TvLayoutId;
  name: string;
  subtitle: string;
}

export const TV_LAYOUTS: TvLayoutConfig[] = [
  {
    id: 'classic',
    name: 'Klasik Split',
    subtitle: 'Countdown kiri, slide kanan, 7 jadwal bawah',
  },
  {
    id: 'centered',
    name: 'Jam Tengah Agung',
    subtitle: 'Jam & countdown besar di tengah, info di bawah',
  },
  {
    id: 'sidebar',
    name: 'Panel Samping',
    subtitle: 'Kolom 7 jadwal di kiri, area slide ekstra luas',
  },
  {
    id: 'cinema',
    name: 'Wallpaper Sinematik',
    subtitle: 'Foto penuh layar dengan kaca transparan elegan',
  },
  {
    id: 'video_doa',
    name: 'Video Doa & Zikir',
    subtitle: 'Tema sinematik auto-play dengan suara Qari pilihan',
  },
];

export const TV_LAYOUT_IDS: TvLayoutId[] = TV_LAYOUTS.map((l) => l.id);

export function getTvLayout(id?: string): TvLayoutConfig {
  return TV_LAYOUTS.find((l) => l.id === id) || TV_LAYOUTS[0];
}

export interface TvWallpaperOption {
  id: TvWallpaperMode;
  name: string;
  subtitle: string;
  imageUrl?: string;
}

export const MAX_CUSTOM_WALLPAPERS = 8;

export function isValidWallpaperImageUrl(url?: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^\/images\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) return true;
  return false;
}

export const TV_WALLPAPER_IMAGES: Array<{
  id: Exclude<TvWallpaperMode, 'slide' | 'none' | 'custom'>;
  name: string;
  imageUrl: string;
}> = [
  { id: 'hero', name: 'Senja Twilight', imageUrl: '/images/mosque-hero.jpg' },
  { id: 'dawn', name: 'Fajar Subuh', imageUrl: '/images/mosque-wall-dawn.jpg' },
  { id: 'courtyard', name: 'Serambi Marmer', imageUrl: '/images/mosque-wall-courtyard.jpg' },
  { id: 'interior', name: 'Interior Mihrab', imageUrl: '/images/mosque-interior.jpg' },
  { id: 'night', name: 'Malam Berbintang', imageUrl: '/images/mosque-wall-night.jpg' },
];

export const TV_WALLPAPERS: TvWallpaperOption[] = [
  {
    id: 'slide',
    name: 'Slideshow Otomatis',
    subtitle: '5 foto masjid + foto unggahan berganti halus',
    imageUrl: '/images/mosque-wall-dawn.jpg',
  },
  ...TV_WALLPAPER_IMAGES.map((img) => ({
    id: img.id,
    name: img.name,
    subtitle: 'Wallpaper statis terpasang',
    imageUrl: img.imageUrl,
  })),
  {
    id: 'custom',
    name: 'Foto Unggahan',
    subtitle: 'Hanya menampilkan gambar unggahan masjid',
  },
  {
    id: 'none',
    name: 'Tanpa Wallpaper',
    subtitle: 'Warna tema murni & ornamen geometris',
  },
];

export const TV_WALLPAPER_IDS: TvWallpaperMode[] = TV_WALLPAPERS.map((w) => w.id);

export function resolveWallpaperSequence(
  mode?: string,
  customWallpapers?: Array<{ id: string; name: string; imageUrl: string }>,
  activeCustomId?: string
): Array<{ id: string; name: string; imageUrl: string; isCustom?: boolean }> {
  if (mode === 'none') return [];

  const validCustom = (Array.isArray(customWallpapers) ? customWallpapers : [])
    .filter((w) => w && typeof w.id === 'string' && isValidWallpaperImageUrl(w.imageUrl))
    .slice(0, MAX_CUSTOM_WALLPAPERS)
    .map((w) => ({
      id: w.id,
      name: w.name || 'Foto Masjid',
      imageUrl: w.imageUrl.trim(),
      isCustom: true,
    }));

  if (mode === 'custom') {
    if (activeCustomId) {
      const exactCustom = validCustom.find((w) => w.id === activeCustomId);
      if (exactCustom) return [exactCustom];
    }
    return validCustom.length > 0 ? validCustom : TV_WALLPAPER_IMAGES;
  }

  const exact = TV_WALLPAPER_IMAGES.find((img) => img.id === mode);
  if (exact) return [exact];

  return [...TV_WALLPAPER_IMAGES, ...validCustom];
}

