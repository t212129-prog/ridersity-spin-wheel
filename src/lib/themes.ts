import type { ThemeId } from './types';

export interface ThemeSliceSwatch {
  bg: string;
  text: string;
}

export interface ThemeConfig {
  id: ThemeId;
  badge: string;
  name: string;
  occasion: string;
  previewSwatches: [string, string, string];
  stage: {
    bgTop: string;
    bgMid: string;
    bgBot: string;
    spotPrimary: string;
    spotSecondary: string;
  };
  accent: {
    hi: string;
    main: string;
    lo: string;
    ledge: string;
    glow: string;
    badgeText: string;
    hoverText: string;
  };
  wheel: {
    wellGlowPrimary: string;
    wellGlowSecondary: string;
    bottomBeam: string;
    redlineTick: string;
    flangeStops: [string, string, string];
    bobbinStops: [string, string, string, string];
    shiftLeds: [string, string, string]; // [bottomZone, every4th, default]
    caliperLeft: string;
    caliperRight: string;
  };
  modal: {
    standardAura: string;
    standardRim: string;
    confettiStandard: string[];
    confettiJackpot: string[];
  };
  recommendedSlices: ThemeSliceSwatch[];
}

export const KIOSK_THEMES: Record<ThemeId, ThemeConfig> = {
  classic: {
    id: 'classic',
    badge: '01 初版經典',
    name: '騎域賽道黑紅',
    occasion: '常態滿額抽 · 品牌經典原色',
    previewSwatches: ['#e60012', '#161615', '#f2efe9'],
    stage: {
      bgTop: '#111110',
      bgMid: '#080807',
      bgBot: '#0c0c0b',
      spotPrimary: 'rgba(230, 0, 18, 0.16)',
      spotSecondary: 'rgba(255, 77, 0, 0.06)',
    },
    accent: {
      hi: '#ff3d4a',
      main: '#e60012',
      lo: '#a8000c',
      ledge: '#590006',
      glow: 'rgba(230, 0, 18, 0.5)',
      badgeText: '#ff4755',
      hoverText: '#ffd8db',
    },
    wheel: {
      wellGlowPrimary: 'rgba(230, 0, 18, 0.48)',
      wellGlowSecondary: 'rgba(255, 90, 0, 0.18)',
      bottomBeam: 'rgba(255, 50, 30, 0.55)',
      redlineTick: '#ff1f30',
      flangeStops: ['#ff4755', '#e60012', '#780008'],
      bobbinStops: ['#ff7580', '#e60012', '#800009', '#3d0004'],
      shiftLeds: ['#ff2938', '#ff6a00', '#fff3d1'],
      caliperLeft: '#ff3341',
      caliperRight: '#9e000b',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(230,0,18,0.38) 0%, rgba(160,156,148,0.16) 42%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #e5e2dc 0%, #52504a 36%, #e60012 72%, #b8b4aa 100%)',
      confettiStandard: ['#e60012', '#f2efe9', '#b8b4aa', '#ffffff'],
      confettiJackpot: ['#ffd166', '#e60012', '#fff3c4', '#ff4d00', '#ffffff'],
    },
    recommendedSlices: [
      { bg: '#e60012', text: '#ffffff' },
      { bg: '#f2efe9', text: '#111111' },
      { bg: '#161615', text: '#f2efe9' },
      { bg: '#ff4d00', text: '#ffffff' },
      { bg: '#e6b43c', text: '#111111' },
      { bg: '#2a2a28', text: '#f2efe9' },
    ],
  },

  'lunar-gold': {
    id: 'lunar-gold',
    badge: '02 新春／週年慶',
    name: '鍛造黑金 · 赤焰紅金',
    occasion: '農曆春節 · 開工紅包 · 門市週年慶',
    previewSwatches: ['#c8102e', '#e6b43c', '#1a1410'],
    stage: {
      bgTop: '#18100d',
      bgMid: '#0b0806',
      bgBot: '#120c09',
      spotPrimary: 'rgba(230, 175, 46, 0.20)',
      spotSecondary: 'rgba(200, 16, 46, 0.14)',
    },
    accent: {
      hi: '#f23a4e',
      main: '#c8102e',
      lo: '#8a081c',
      ledge: '#4d040f',
      glow: 'rgba(230, 180, 60, 0.45)',
      badgeText: '#f3cf7a',
      hoverText: '#fff0c2',
    },
    wheel: {
      wellGlowPrimary: 'rgba(230, 180, 60, 0.42)',
      wellGlowSecondary: 'rgba(200, 16, 46, 0.26)',
      bottomBeam: 'rgba(245, 194, 73, 0.55)',
      redlineTick: '#ffd166',
      flangeStops: ['#fff0b3', '#e0a82e', '#7d5608'],
      bobbinStops: ['#fff3c4', '#e6b43c', '#8f630b', '#422c03'],
      shiftLeds: ['#ffd166', '#ff3341', '#fff8dc'],
      caliperLeft: '#ffd978',
      caliperRight: '#a6710c',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(230,180,60,0.36) 0%, rgba(200,16,46,0.20) 44%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #fff0b8 0%, #9c6f16 36%, #c8102e 72%, #f0c456 100%)',
      confettiStandard: ['#ffd166', '#c8102e', '#fff3c4', '#f59e0b'],
      confettiJackpot: ['#ffd166', '#ffe599', '#c8102e', '#ffffff', '#f59e0b'],
    },
    recommendedSlices: [
      { bg: '#b80c1c', text: '#ffffff' },
      { bg: '#e6b43c', text: '#111111' },
      { bg: '#171310', text: '#f5ebd6' },
      { bg: '#f5ebd6', text: '#111111' },
      { bg: '#7f0914', text: '#ffd88a' },
      { bg: '#2b2218', text: '#f5ebd6' },
    ],
  },

  'cyber-neon': {
    id: 'cyber-neon',
    badge: '03 雙11／黑五',
    name: '電鍍幻彩 · 午夜霓虹',
    occasion: '雙 11 · 黑五購物節 · 夜跑快閃',
    previewSwatches: ['#00b4d8', '#7c3aed', '#0b101d'],
    stage: {
      bgTop: '#0b1324',
      bgMid: '#060911',
      bgBot: '#090d18',
      spotPrimary: 'rgba(6, 182, 212, 0.22)',
      spotSecondary: 'rgba(139, 92, 246, 0.14)',
    },
    accent: {
      hi: '#22d3ee',
      main: '#0284c7',
      lo: '#0369a1',
      ledge: '#082f49',
      glow: 'rgba(34, 211, 238, 0.48)',
      badgeText: '#38bdf8',
      hoverText: '#cffafe',
    },
    wheel: {
      wellGlowPrimary: 'rgba(6, 182, 212, 0.46)',
      wellGlowSecondary: 'rgba(139, 92, 246, 0.24)',
      bottomBeam: 'rgba(34, 211, 238, 0.55)',
      redlineTick: '#22d3ee',
      flangeStops: ['#67e8f9', '#0284c7', '#1e1b4b'],
      bobbinStops: ['#c4b5fd', '#7c3aed', '#4c1d95', '#1e1b4b'],
      shiftLeds: ['#22d3ee', '#c084fc', '#e0f2fe'],
      caliperLeft: '#38bdf8',
      caliperRight: '#1d4ed8',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(6,182,212,0.38) 0%, rgba(124,58,237,0.20) 44%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #a5f3fc 0%, #3b82f6 36%, #7c3aed 72%, #e0f2fe 100%)',
      confettiStandard: ['#22d3ee', '#a855f7', '#e0f2fe', '#ffffff'],
      confettiJackpot: ['#22d3ee', '#ffd166', '#c084fc', '#ffffff', '#38bdf8'],
    },
    recommendedSlices: [
      { bg: '#0284c7', text: '#ffffff' },
      { bg: '#e2e8f0', text: '#0f172a' },
      { bg: '#0f172a', text: '#e2e8f0' },
      { bg: '#7c3aed', text: '#ffffff' },
      { bg: '#06b6d4', text: '#081018' },
      { bg: '#1e293b', text: '#f1f5f9' },
    ],
  },

  'summer-apex': {
    id: 'summer-apex',
    badge: '04 夏日跑山季',
    name: '烈日疾風 · 賽道亮橘',
    occasion: '暑假環島季 · 夏季裝備 · 父親節',
    previewSwatches: ['#ff5500', '#f1f5f9', '#1e242b'],
    stage: {
      bgTop: '#14171c',
      bgMid: '#090b0d',
      bgBot: '#0d1014',
      spotPrimary: 'rgba(255, 85, 0, 0.22)',
      spotSecondary: 'rgba(56, 189, 248, 0.08)',
    },
    accent: {
      hi: '#ff7b29',
      main: '#f04e00',
      lo: '#b53800',
      ledge: '#571900',
      glow: 'rgba(255, 85, 0, 0.5)',
      badgeText: '#ff7b29',
      hoverText: '#ffedd5',
    },
    wheel: {
      wellGlowPrimary: 'rgba(255, 94, 0, 0.48)',
      wellGlowSecondary: 'rgba(251, 191, 36, 0.2)',
      bottomBeam: 'rgba(255, 110, 20, 0.58)',
      redlineTick: '#ff6a00',
      flangeStops: ['#ff944d', '#ff5500', '#7c2d12'],
      bobbinStops: ['#fdba74', '#ff5500', '#9a3412', '#431407'],
      shiftLeds: ['#ff6a00', '#fbbf24', '#f8fafc'],
      caliperLeft: '#ff7b29',
      caliperRight: '#9a3412',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(255,85,0,0.38) 0%, rgba(251,191,36,0.16) 42%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #f8fafc 0%, #64748b 36%, #ff5500 72%, #fed7aa 100%)',
      confettiStandard: ['#ff5500', '#fbbf24', '#f8fafc', '#38bdf8'],
      confettiJackpot: ['#ffd166', '#ff5500', '#ffffff', '#38bdf8', '#fde047'],
    },
    recommendedSlices: [
      { bg: '#ff5500', text: '#ffffff' },
      { bg: '#f1f5f9', text: '#0f172a' },
      { bg: '#181c22', text: '#f1f5f9' },
      { bg: '#f59e0b', text: '#111111' },
      { bg: '#334155', text: '#f8fafc' },
      { bg: '#c2410c', text: '#ffffff' },
    ],
  },

  'winter-alpine': {
    id: 'winter-alpine',
    badge: '05 聖誕／跨年',
    name: '英倫賽車綠 · 極地香檳雪',
    occasion: '聖誕交換禮 · 跨年 · 冬季防寒裝備',
    previewSwatches: ['#0d7a56', '#f8fafc', '#d4af37'],
    stage: {
      bgTop: '#0b1612',
      bgMid: '#060a08',
      bgBot: '#09100d',
      spotPrimary: 'rgba(16, 185, 129, 0.19)',
      spotSecondary: 'rgba(230, 180, 60, 0.10)',
    },
    accent: {
      hi: '#10b981',
      main: '#057a55',
      lo: '#045c3f',
      ledge: '#022c1e',
      glow: 'rgba(16, 185, 129, 0.44)',
      badgeText: '#34d399',
      hoverText: '#d1fae5',
    },
    wheel: {
      wellGlowPrimary: 'rgba(16, 185, 129, 0.42)',
      wellGlowSecondary: 'rgba(225, 29, 72, 0.18)',
      bottomBeam: 'rgba(52, 211, 153, 0.5)',
      redlineTick: '#34d399',
      flangeStops: ['#6ee7b7', '#059669', '#064e3b'],
      bobbinStops: ['#ffe596', '#d4af37', '#7d580a', '#3b2803'],
      shiftLeds: ['#34d399', '#fb7185', '#ffffff'],
      caliperLeft: '#10b981',
      caliperRight: '#064e3b',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(16,185,129,0.36) 0%, rgba(230,180,60,0.18) 42%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #ffffff 0%, #059669 38%, #be123c 72%, #fde68a 100%)',
      confettiStandard: ['#10b981', '#ffffff', '#fb7185', '#fde68a'],
      confettiJackpot: ['#ffd166', '#10b981', '#e11d48', '#ffffff', '#fff3c4'],
    },
    recommendedSlices: [
      { bg: '#0f5132', text: '#ffffff' },
      { bg: '#f8fafc', text: '#0f172a' },
      { bg: '#b91c1c', text: '#ffffff' },
      { bg: '#111a16', text: '#f1f5f9' },
      { bg: '#e6b43c', text: '#111111' },
      { bg: '#1f3a2e', text: '#e2e8f0' },
    ],
  },

  'phantom-halloween': {
    id: 'phantom-halloween',
    badge: '06 萬聖暗夜祭',
    name: '暗夜魅影 · 熔岩紫橘',
    occasion: '萬聖節特企 · 暗夜聚會 · 潮流改裝',
    previewSwatches: ['#7c3aed', '#ff6b00', '#120f18'],
    stage: {
      bgTop: '#150e22',
      bgMid: '#08060c',
      bgBot: '#0e0a16',
      spotPrimary: 'rgba(139, 92, 246, 0.22)',
      spotSecondary: 'rgba(255, 107, 0, 0.14)',
    },
    accent: {
      hi: '#a855f7',
      main: '#7c3aed',
      lo: '#5b21b6',
      ledge: '#2e1065',
      glow: 'rgba(139, 92, 246, 0.5)',
      badgeText: '#ff8533',
      hoverText: '#f3e8ff',
    },
    wheel: {
      wellGlowPrimary: 'rgba(139, 92, 246, 0.46)',
      wellGlowSecondary: 'rgba(255, 107, 0, 0.25)',
      bottomBeam: 'rgba(255, 107, 0, 0.55)',
      redlineTick: '#ff6b00',
      flangeStops: ['#c084fc', '#7c3aed', '#3b0764'],
      bobbinStops: ['#fdba74', '#ff6b00', '#9a3412', '#431407'],
      shiftLeds: ['#ff6b00', '#c084fc', '#fef08a'],
      caliperLeft: '#ff7b29',
      caliperRight: '#6d28d9',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(124,58,237,0.38) 0%, rgba(255,107,0,0.22) 44%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #e9d5ff 0%, #7c3aed 38%, #ff6b00 74%, #fde047 100%)',
      confettiStandard: ['#ff6b00', '#a855f7', '#fde047', '#f3e8ff'],
      confettiJackpot: ['#ffd166', '#ff6b00', '#a855f7', '#ffffff', '#fde047'],
    },
    recommendedSlices: [
      { bg: '#6d28d9', text: '#ffffff' },
      { bg: '#ff6b00', text: '#111111' },
      { bg: '#131019', text: '#f3e8ff' },
      { bg: '#f3e8ff', text: '#1e1b4b' },
      { bg: '#3b0764', text: '#fde047' },
      { bg: '#d97706', text: '#111111' },
    ],
  },

  'mid-autumn': {
    id: 'mid-autumn',
    badge: '07 中秋月夜檔',
    name: '月影鈦金 · 桂花琥珀',
    occasion: '中秋團圓抽 · 秋夜跑山 · 滿月特企',
    previewSwatches: ['#d97706', '#0f172a', '#fef3c7'],
    stage: {
      bgTop: '#0d1322',
      bgMid: '#070910',
      bgBot: '#0b0e17',
      spotPrimary: 'rgba(245, 180, 50, 0.22)',
      spotSecondary: 'rgba(59, 130, 246, 0.10)',
    },
    accent: {
      hi: '#f59e0b',
      main: '#d97706',
      lo: '#a15305',
      ledge: '#451a03',
      glow: 'rgba(245, 158, 11, 0.46)',
      badgeText: '#fbbf24',
      hoverText: '#fef3c7',
    },
    wheel: {
      wellGlowPrimary: 'rgba(245, 180, 50, 0.45)',
      wellGlowSecondary: 'rgba(59, 130, 246, 0.20)',
      bottomBeam: 'rgba(251, 191, 36, 0.55)',
      redlineTick: '#fde047',
      flangeStops: ['#fef08a', '#d97706', '#78350f'],
      bobbinStops: ['#fef3c7', '#f59e0b', '#92400e', '#451a03'],
      shiftLeds: ['#fde047', '#fb923c', '#fffbeb'],
      caliperLeft: '#fbbf24',
      caliperRight: '#92400e',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(245,158,11,0.38) 0%, rgba(30,58,138,0.24) 45%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #fef3c7 0%, #d97706 38%, #1e3a8a 72%, #fde68a 100%)',
      confettiStandard: ['#fbbf24', '#fef3c7', '#60a5fa', '#ffffff'],
      confettiJackpot: ['#fde047', '#f59e0b', '#fffbeb', '#ffffff', '#fb923c'],
    },
    recommendedSlices: [
      { bg: '#d97706', text: '#ffffff' },
      { bg: '#fef3c7', text: '#111111' },
      { bg: '#0f172a', text: '#fef3c7' },
      { bg: '#eab308', text: '#111111' },
      { bg: '#1e293b', text: '#f1f5f9' },
      { bg: '#92400e', text: '#fef3c7' },
    ],
  },

  'valentine-rose': {
    id: 'valentine-rose',
    badge: '08 情人節限定',
    name: '玫瑰鈦金 · 絲絨緋紅',
    occasion: '西洋／七夕情人節 · 雙載情侶帽檔',
    previewSwatches: ['#e11d48', '#fda4af', '#1c1015'],
    stage: {
      bgTop: '#1c0e14',
      bgMid: '#0b0609',
      bgBot: '#130a0e',
      spotPrimary: 'rgba(244, 63, 94, 0.22)',
      spotSecondary: 'rgba(253, 164, 175, 0.10)',
    },
    accent: {
      hi: '#fb7185',
      main: '#e11d48',
      lo: '#9f1239',
      ledge: '#4c0519',
      glow: 'rgba(225, 29, 72, 0.5)',
      badgeText: '#fb7185',
      hoverText: '#ffe4e6',
    },
    wheel: {
      wellGlowPrimary: 'rgba(244, 63, 94, 0.46)',
      wellGlowSecondary: 'rgba(253, 164, 175, 0.20)',
      bottomBeam: 'rgba(251, 113, 133, 0.55)',
      redlineTick: '#fb7185',
      flangeStops: ['#fecdd3', '#e11d48', '#881337'],
      bobbinStops: ['#ffe4e6', '#fb7185', '#9f1239', '#4c0519'],
      shiftLeds: ['#fb7185', '#fda4af', '#fff1f2'],
      caliperLeft: '#fb7185',
      caliperRight: '#881337',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(225,29,72,0.38) 0%, rgba(253,164,175,0.18) 44%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #ffe4e6 0%, #fb7185 36%, #9f1239 72%, #fecdd3 100%)',
      confettiStandard: ['#fb7185', '#e11d48', '#ffe4e6', '#ffffff'],
      confettiJackpot: ['#ffd166', '#fb7185', '#e11d48', '#ffe4e6', '#ffffff'],
    },
    recommendedSlices: [
      { bg: '#e11d48', text: '#ffffff' },
      { bg: '#ffe4e6', text: '#1f1016' },
      { bg: '#1a1115', text: '#ffe4e6' },
      { bg: '#f43f5e', text: '#ffffff' },
      { bg: '#e2b6b1', text: '#1a1115' },
      { bg: '#4c0519', text: '#fecdd3' },
    ],
  },
};

export const KIOSK_THEME_LIST: ThemeConfig[] = [
  KIOSK_THEMES.classic,
  KIOSK_THEMES['lunar-gold'],
  KIOSK_THEMES['cyber-neon'],
  KIOSK_THEMES['summer-apex'],
  KIOSK_THEMES['winter-alpine'],
  KIOSK_THEMES['phantom-halloween'],
  KIOSK_THEMES['mid-autumn'],
  KIOSK_THEMES['valentine-rose'],
];

export function isValidThemeId(val: unknown): val is ThemeId {
  return typeof val === 'string' && val in KIOSK_THEMES;
}

export function getThemeConfig(themeId?: string | null): ThemeConfig {
  if (themeId && isValidThemeId(themeId)) {
    return KIOSK_THEMES[themeId];
  }
  return KIOSK_THEMES.classic;
}

export function getThemeCssVars(theme: ThemeConfig): Record<string, string> {
  return {
    '--rs-bg-top': theme.stage.bgTop,
    '--rs-bg-mid': theme.stage.bgMid,
    '--rs-bg-bot': theme.stage.bgBot,
    '--rs-spot-primary': theme.stage.spotPrimary,
    '--rs-spot-secondary': theme.stage.spotSecondary,
    '--rs-accent-hi': theme.accent.hi,
    '--rs-accent-main': theme.accent.main,
    '--rs-accent-lo': theme.accent.lo,
    '--rs-accent-ledge': theme.accent.ledge,
    '--rs-accent-glow': theme.accent.glow,
    '--rs-accent-badge': theme.accent.badgeText,
  };
}
