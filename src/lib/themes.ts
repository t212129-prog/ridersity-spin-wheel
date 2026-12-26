import type { ThemeId } from './types';

export interface ThemeSliceSwatch {
  bg: string;
  text: string;
}

export type ThemeCornerStyle =
  | 'rivets'
  | 'oriental-fret'
  | 'cyber-hud'
  | 'aero-slash'
  | 'none-flat'
  | 'gothic-spike'
  | 'cloud-inlay'
  | 'rose-filigree';

export type ThemeWheelArchetype =
  | 'classic-rotor'
  | 'lunar-carnival'
  | 'cyber-arcade'
  | 'summer-coaster'
  | 'xmas-poster'
  | 'halloween-carnival'
  | 'midautumn-guochao'
  | 'valentine-boutique';

export interface ThemeConfig {
  id: ThemeId;
  wheelArchetype: ThemeWheelArchetype;
  badge: string;
  name: string;
  occasion: string;
  previewSwatches: [string, string, string];
  isLightPage: boolean;
  isLightCard: boolean;
  isFlatPoster: boolean;
  stage: {
    pageBg: string;
    bgTop: string;
    bgMid: string;
    bgBot: string;
    spotPrimary: string;
    spotSecondary: string;
    headerBg: string;
    headerText: string;
    headerBorder: string;
    switcherBarBg: string;
    lobbyOverlayBg: string;
    textPrimary: string;
    textSecondary: string;
  };
  panel: {
    bgGradient: string;
    borderColor: string;
    headerBarBg: string;
    headerBarText: string;
    screenBg: string;
    cardTextPrimary: string;
    cardTextMuted: string;
    cornerStyle: ThemeCornerStyle;
    cornerColor: string;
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
  button: {
    gradient: string;
    ledge: string;
    glow: string;
    textColor: string;
    pillRadius?: boolean;
  };
  wheel: {
    wellBg: string;
    wellGlowPrimary: string;
    wellGlowSecondary: string;
    bottomBeam: string;
    redlineTick: string;
    bezelOuterStops: [string, string, string, string, string];
    bezelDishStops: [string, string, string];
    flangeStops: [string, string, string];
    bobbinStops: [string, string, string, string];
    shiftLeds: [string, string, string];
    caliperLeft: string;
    caliperRight: string;
    hubTopText: string;
    hubBottomText: string;
  };
  modal: {
    standardAura: string;
    standardRim: string;
    cardSurface: string;
    confettiStandard: string[];
    confettiJackpot: string[];
  };
  copy: {
    headerTagline: string;
    scriptKicker?: string;
    footerQuote?: string;
    lobbyGhost: string;
    lobbyBadge: string;
    stageGhost: string;
    ribbonSuffix: string;
    wheelHudLeft: [string, string];
    wheelHudRight: [string, string];
    tickerBadge: string;
    tickerTitle: string;
    tickerEmptyTitle: string;
    tickerLiveLabel: string;
    spinLeftDeco: string;
    spinVerb: string;
    spinLabel: string;
    spinRightDeco: string;
    modalRewardKicker: string;
    modalJackpotKicker: string;
    modalVoucherLabel: string;
  };
  recommendedSlices: ThemeSliceSwatch[];
}

export const KIOSK_THEMES: Record<ThemeId, ThemeConfig> = {
  // =========================================================================
  // 01. 初版經典 — 100% 原始黑紅重機碟盤車庫 (v1.0-classic)
  // =========================================================================
  classic: {
    id: 'classic',
    wheelArchetype: 'classic-rotor',
    badge: '01 初版經典',
    name: '騎域賽道黑紅',
    occasion: '常態滿額抽 · 重機碟盤車庫原版',
    previewSwatches: ['#e60012', '#161615', '#f2efe9'],
    isLightPage: false,
    isLightCard: false,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(ellipse 80% 48% at 50% 18%, rgba(230, 0, 18, 0.16) 0%, rgba(255, 77, 0, 0.05) 45%, transparent 75%), radial-gradient(ellipse 60% 35% at 50% 95%, rgba(230, 180, 60, 0.06) 0%, transparent 70%), radial-gradient(rgba(242, 239, 233, 0.055) 1px, transparent 1px), linear-gradient(180deg, #111110 0%, #080807 45%, #0c0c0b 100%)',
      bgTop: '#111110',
      bgMid: '#080807',
      bgBot: '#0c0c0b',
      spotPrimary: 'rgba(230, 0, 18, 0.16)',
      spotSecondary: 'rgba(255, 77, 0, 0.06)',
      headerBg: 'linear-gradient(180deg, #171715 0%, #0a0a09 100%)',
      headerText: '#f2efe9',
      headerBorder: '#2e2d29',
      switcherBarBg: '#111110',
      lobbyOverlayBg: 'rgba(8, 8, 7, 0.95)',
      textPrimary: '#f2efe9',
      textSecondary: '#a3a097',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #21211f 0%, #141413 40%, #10100f 100%)',
      borderColor: '#383733',
      headerBarBg: 'linear-gradient(180deg, #282825 0%, #191917 100%)',
      headerBarText: '#f2efe9',
      screenBg: 'linear-gradient(180deg, #070706 0%, #0d0d0c 50%, #080807 100%)',
      cardTextPrimary: '#f2efe9',
      cardTextMuted: '#9c9a92',
      cornerStyle: 'rivets',
      cornerColor: '#8c8a82',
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
    button: {
      gradient: 'linear-gradient(180deg, #ff3d4a 0%, #e60012 52%, #a8000c 100%)',
      ledge: '#590006',
      glow: 'rgba(230, 0, 18, 0.5)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 72% 62% at 50% 24%, rgba(230, 0, 18, 0.2) 0%, rgba(255, 77, 0, 0.07) 42%, rgba(8, 8, 7, 0.92) 78%), linear-gradient(180deg, #050505 0%, #0d0d0c 72%, #151513 100%)',
      wellGlowPrimary: 'rgba(230, 0, 18, 0.48)',
      wellGlowSecondary: 'rgba(255, 90, 0, 0.18)',
      bottomBeam: 'rgba(255, 50, 30, 0.55)',
      redlineTick: '#ff1f30',
      bezelOuterStops: ['#7a7972', '#3b3b37', '#171715', '#2d2d2a', '#4f4e49'],
      bezelDishStops: ['#080807', '#1a1a18', '#2d2d29'],
      flangeStops: ['#ff4755', '#e60012', '#780008'],
      bobbinStops: ['#ff7580', '#e60012', '#800009', '#3d0004'],
      shiftLeds: ['#ff2938', '#ff6a00', '#fff3d1'],
      caliperLeft: '#ff3341',
      caliperRight: '#9e000b',
      hubTopText: 'SPIN',
      hubBottomText: '開抽',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(230,0,18,0.38) 0%, rgba(160,156,148,0.16) 42%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #e5e2dc 0%, #52504a 36%, #e60012 72%, #b8b4aa 100%)',
      cardSurface:
        'radial-gradient(ellipse 85% 50% at 50% 0%, rgba(230,0,18,0.22) 0%, rgba(242,239,233,0.06) 45%, transparent 75%), linear-gradient(175deg, #20201e 0%, #131312 48%, #090908 100%)',
      confettiStandard: ['#e60012', '#f2efe9', '#b8b4aa', '#ffffff'],
      confettiJackpot: ['#ffd166', '#e60012', '#fff3c4', '#ff4d00', '#ffffff'],
    },
    copy: {
      headerTagline: 'TAINAN GARAGE // HELMET & RIDING GEAR',
      lobbyGhost: 'SELECT TIER',
      lobbyBadge: 'RIDERSITY PADDOCK',
      stageGhost: 'LUCKY WHEEL',
      ribbonSuffix: 'LUCKY DRAW',
      wheelHudLeft: ['ROTOR // CNC-320MM', 'FINISH // ANODIZED'],
      wheelHudRight: ['TARGET // 180-SOUTH', 'REDLINE ACTIVE'],
      tickerBadge: 'PIT BOARD',
      tickerTitle: '門市得獎動態紀錄',
      tickerEmptyTitle: '本檔獎池與得獎動態',
      tickerLiveLabel: 'LIVE FEED',
      spinLeftDeco: 'IGNITION // READY',
      spinVerb: 'SPIN',
      spinLabel: '點擊啟動轉盤',
      spinRightDeco: '/// GO',
      modalRewardKicker: '/// RIDERSITY REWARD · 恭喜獲獎 ///',
      modalJackpotKicker: '/// GRAND JACKPOT · 狂賀頭獎降臨 ///',
      modalVoucherLabel: 'OFFICIAL VOUCHER · 現場即刻兌換',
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

  // =========================================================================
  // 02. 新春／週年慶 — 明亮暖杏珊瑚插畫遊戲風 (Pinterest 220676450479228532 風格)
  // =========================================================================
  'lunar-gold': {
    id: 'lunar-gold',
    wheelArchetype: 'lunar-carnival',
    badge: '02 新春／週年慶',
    name: '開春贏好禮 · 金幣紅包台',
    occasion: '農曆春節 · 開工紅包 · 門市週年慶',
    previewSwatches: ['#e03124', '#ffe29a', '#fff6e5'],
    isLightPage: true,
    isLightCard: true,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(circle at 50% 26%, rgba(255, 255, 255, 0.85) 0%, rgba(255, 232, 198, 0.65) 36%, transparent 72%), linear-gradient(180deg, #fff5e3 0%, #ffd8bc 44%, #f99f7b 78%, #e65239 100%)',
      bgTop: '#fff5e3',
      bgMid: '#ffd8bc',
      bgBot: '#e65239',
      spotPrimary: 'rgba(255, 196, 77, 0.45)',
      spotSecondary: 'rgba(230, 57, 40, 0.25)',
      headerBg: 'linear-gradient(180deg, #dc2f21 0%, #b82014 100%)',
      headerText: '#fff8ec',
      headerBorder: '#f5b841',
      switcherBarBg: '#fff1db',
      lobbyOverlayBg: 'rgba(255, 241, 222, 0.96)',
      textPrimary: '#6e1109',
      textSecondary: '#9c2c1d',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #d92d20 0%, #b81f14 100%)',
      borderColor: '#f6c453',
      headerBarBg: 'linear-gradient(180deg, #b0180e 0%, #8f1108 100%)',
      headerBarText: '#fff3c4',
      screenBg: 'linear-gradient(180deg, #fffaf0 0%, #fff1d6 100%)',
      cardTextPrimary: '#5c110a',
      cardTextMuted: '#9e4733',
      cornerStyle: 'oriental-fret',
      cornerColor: '#ffe596',
    },
    accent: {
      hi: '#ff5238',
      main: '#d92d20',
      lo: '#9e180e',
      ledge: '#730f07',
      glow: 'rgba(220, 47, 33, 0.35)',
      badgeText: '#b81f14',
      hoverText: '#7f1d1d',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ffe588 0%, #f5a623 52%, #d97706 100%)',
      ledge: '#92400e',
      glow: 'rgba(245, 158, 11, 0.45)',
      textColor: '#7c1108',
      pillRadius: true,
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'rgba(255, 210, 100, 0.5)',
      wellGlowSecondary: 'rgba(235, 80, 55, 0.2)',
      bottomBeam: 'rgba(245, 158, 11, 0.45)',
      redlineTick: '#d92d20',
      bezelOuterStops: ['#ff6147', '#e02d1f', '#b81c10', '#d92d20', '#ff7b61'],
      bezelDishStops: ['#fff4db', '#fde68a', '#f59e0b'],
      flangeStops: ['#fff6d6', '#fbbf24', '#d97706'],
      bobbinStops: ['#fff8dc', '#fbbf24', '#d97706', '#92400e'],
      shiftLeds: ['#fffbeb', '#fde047', '#ffffff'],
      caliperLeft: '#ffe07d',
      caliperRight: '#d97706',
      hubTopText: 'GO',
      hubBottomText: '開春抽好禮',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(220,38,38,0.35) 48%, transparent 75%)',
      standardRim:
        'linear-gradient(145deg, #fff6d6 0%, #f59e0b 35%, #dc2626 70%, #fde68a 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(254,240,138,0.32) 0%, transparent 70%), linear-gradient(180deg, #d92d20 0%, #991b1b 100%)',
      confettiStandard: ['#fde047', '#dc2626', '#fb923c', '#fffbeb'],
      confettiJackpot: ['#fde047', '#fffbeb', '#dc2626', '#f59e0b', '#fb7185'],
    },
    copy: {
      headerTagline: '新春開運盛典 · 集好運贏紅包好禮',
      lobbyGhost: 'FORTUNE',
      lobbyBadge: '開春贏好禮 · 滿額抽紅包',
      stageGhost: '',
      ribbonSuffix: '集金幣 · 贏好禮',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: '開運金榜',
      tickerTitle: '新春好運得獎名單',
      tickerEmptyTitle: '開春紅包好禮獎池',
      tickerLiveLabel: '鴻運開獎中',
      spinLeftDeco: '福氣滿滿',
      spinVerb: 'GO!',
      spinLabel: '立即抽紅包好禮',
      spinRightDeco: '開運',
      modalRewardKicker: '恭喜發財 · 開春喜獲好禮',
      modalJackpotKicker: '金幣大紅包 · 狂賀新春頭獎降臨',
      modalVoucherLabel: 'LUCKY RED ENVELOPE · 門市櫃檯立即兌獎',
    },
    recommendedSlices: [
      { bg: '#fff8e8', text: '#b81f14' },
      { bg: '#ffe099', text: '#991b1b' },
      { bg: '#fff8e8', text: '#b81f14' },
      { bg: '#ffd175', text: '#881313' },
      { bg: '#fff8e8', text: '#b81f14' },
      { bg: '#ffe099', text: '#991b1b' },
    ],
  },

  // =========================================================================
  // 03. 雙11／黑五 — 電馭霓虹街機全息舞台
  // =========================================================================
  'cyber-neon': {
    id: 'cyber-neon',
    wheelArchetype: 'cyber-arcade',
    badge: '03 雙11／黑五',
    name: '電馭街機 · 霓虹狂歡夜',
    occasion: '雙 11 · 黑五購物節 · 夜跑快閃',
    previewSwatches: ['#00f5d4', '#ff007f', '#12072e'],
    isLightPage: false,
    isLightCard: false,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(circle at 50% 30%, rgba(0, 245, 212, 0.22) 0%, rgba(255, 0, 127, 0.18) 45%, transparent 75%), linear-gradient(180deg, #0d0526 0%, #070a24 52%, #170633 100%)',
      bgTop: '#0d0526',
      bgMid: '#070a24',
      bgBot: '#170633',
      spotPrimary: 'rgba(0, 245, 212, 0.3)',
      spotSecondary: 'rgba(255, 0, 127, 0.25)',
      headerBg: 'linear-gradient(90deg, #0c0624 0%, #160938 50%, #08182e 100%)',
      headerText: '#e0fbfc',
      headerBorder: '#00f5d4',
      switcherBarBg: '#0a0720',
      lobbyOverlayBg: 'rgba(9, 5, 28, 0.94)',
      textPrimary: '#f0fdfa',
      textSecondary: '#a5f3fc',
    },
    panel: {
      bgGradient:
        'linear-gradient(165deg, rgba(18, 12, 54, 0.94) 0%, rgba(9, 18, 44, 0.96) 100%)',
      borderColor: '#00f5d4',
      headerBarBg: 'linear-gradient(90deg, #083344 0%, #4a044e 100%)',
      headerBarText: '#67e8f9',
      screenBg: 'linear-gradient(180deg, #06081c 0%, #0b0f2b 100%)',
      cardTextPrimary: '#ecfeff',
      cardTextMuted: '#94a3b8',
      cornerStyle: 'cyber-hud',
      cornerColor: '#00f5d4',
    },
    accent: {
      hi: '#00f5d4',
      main: '#06b6d4',
      lo: '#ff007f',
      ledge: '#3b0764',
      glow: 'rgba(0, 245, 212, 0.55)',
      badgeText: '#00f5d4',
      hoverText: '#cffafe',
    },
    button: {
      gradient: 'linear-gradient(90deg, #00f5d4 0%, #3b82f6 48%, #ff007f 100%)',
      ledge: '#311042',
      glow: 'rgba(255, 0, 127, 0.5)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'rgba(0, 245, 212, 0.45)',
      wellGlowSecondary: 'rgba(255, 0, 127, 0.35)',
      bottomBeam: 'rgba(0, 245, 212, 0.65)',
      redlineTick: '#00f5d4',
      bezelOuterStops: ['#00f5d4', '#1e1b4b', '#090d24', '#4c1d95', '#ff007f'],
      bezelDishStops: ['#07091e', '#150d38', '#091e3a'],
      flangeStops: ['#00f5d4', '#3b82f6', '#ff007f'],
      bobbinStops: ['#ffffff', '#00f5d4', '#7c3aed', '#1e1b4b'],
      shiftLeds: ['#00f5d4', '#ff007f', '#fde047'],
      caliperLeft: '#00f5d4',
      caliperRight: '#ff007f',
      hubTopText: 'START',
      hubBottomText: '點擊開抽',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(0,245,212,0.45) 0%, rgba(255,0,127,0.32) 48%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #00f5d4 0%, #3b82f6 40%, #ff007f 78%, #fde047 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(0,245,212,0.24) 0%, transparent 72%), linear-gradient(175deg, #160c3d 0%, #090c24 100%)',
      confettiStandard: ['#00f5d4', '#ff007f', '#fde047', '#ffffff'],
      confettiJackpot: ['#00f5d4', '#fde047', '#ff007f', '#ffffff', '#38bdf8'],
    },
    copy: {
      headerTagline: 'CYBER ARCADE 11.11 // BLACK FRIDAY NEON DROP',
      lobbyGhost: '11.11',
      lobbyBadge: 'CYBER DROP // 電馭狂歡節',
      stageGhost: '',
      ribbonSuffix: 'NEON ARCADE',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: 'NEON FEED',
      tickerTitle: '電馭狂歡得獎動態',
      tickerEmptyTitle: '雙11電馭限定獎池',
      tickerLiveLabel: 'ONLINE',
      spinLeftDeco: 'ARCADE // 11.11',
      spinVerb: 'START',
      spinLabel: '啟動霓虹轉盤',
      spinRightDeco: '// GO',
      modalRewardKicker: '/// CYBER DROP · 電馭好禮解鎖 ///',
      modalJackpotKicker: '/// MEGA OVERDRIVE · 狂賀電馭頭獎降臨 ///',
      modalVoucherLabel: 'CYBER PASS · 門市現場立即核銷',
    },
    recommendedSlices: [
      { bg: '#ff007f', text: '#ffffff' },
      { bg: '#00f5d4', text: '#090621' },
      { bg: '#1a1040', text: '#00f5d4' },
      { bg: '#7c3aed', text: '#ffffff' },
      { bg: '#fde047', text: '#14082e' },
      { bg: '#0e224d', text: '#ff7ac6' },
    ],
  },

  // =========================================================================
  // 04. 夏日跑山季 — 明亮晴空海岸沙灘插畫風 (LIGHT DAYTIME THEME)
  // =========================================================================
  'summer-apex': {
    id: 'summer-apex',
    wheelArchetype: 'summer-coaster',
    badge: '04 夏日跑山季',
    name: '晴空海岸 · 夏日救生圈',
    occasion: '暑假環島季 · 夏季透氣裝備 · 父親節',
    previewSwatches: ['#0284c7', '#ff6b2b', '#fef3c7'],
    isLightPage: true,
    isLightCard: true,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(circle at 78% 14%, rgba(254, 240, 138, 0.9) 0%, rgba(253, 224, 71, 0.35) 26%, transparent 56%), linear-gradient(180deg, #7dd3fc 0%, #e0f2fe 54%, #fef3c7 84%, #fde68a 100%)',
      bgTop: '#7dd3fc',
      bgMid: '#e0f2fe',
      bgBot: '#fde68a',
      spotPrimary: 'rgba(255, 138, 0, 0.3)',
      spotSecondary: 'rgba(14, 165, 233, 0.25)',
      headerBg: 'linear-gradient(180deg, #0369a1 0%, #075985 100%)',
      headerText: '#f0f9ff',
      headerBorder: '#38bdf8',
      switcherBarBg: '#e0f2fe',
      lobbyOverlayBg: 'rgba(232, 247, 255, 0.96)',
      textPrimary: '#0c3559',
      textSecondary: '#1d5b87',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #0284c7 0%, #0369a1 100%)',
      borderColor: '#7dd3fc',
      headerBarBg: 'linear-gradient(180deg, #075985 0%, #0c4a6e 100%)',
      headerBarText: '#ffffff',
      screenBg: 'linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%)',
      cardTextPrimary: '#0c3559',
      cardTextMuted: '#477699',
      cornerStyle: 'aero-slash',
      cornerColor: '#fde047',
    },
    accent: {
      hi: '#ff8533',
      main: '#ff5e1a',
      lo: '#c2410c',
      ledge: '#9a3412',
      glow: 'rgba(255, 94, 26, 0.4)',
      badgeText: '#ea580c',
      hoverText: '#0369a1',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ff9233 0%, #ff5e1a 52%, #e04809 100%)',
      ledge: '#9a3412',
      glow: 'rgba(255, 94, 26, 0.42)',
      textColor: '#ffffff',
      pillRadius: true,
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'rgba(253, 224, 71, 0.55)',
      wellGlowSecondary: 'rgba(56, 189, 248, 0.35)',
      bottomBeam: 'rgba(14, 165, 233, 0.35)',
      redlineTick: '#ff5e1a',
      bezelOuterStops: ['#ffffff', '#f1f5f9', '#e2e8f0', '#ffffff', '#f8fafc'],
      bezelDishStops: ['#0284c7', '#0ea5e9', '#38bdf8'],
      flangeStops: ['#ff8533', '#ff5e1a', '#ea580c'],
      bobbinStops: ['#fef08a', '#f59e0b', '#ea580c', '#9a3412'],
      shiftLeds: ['#fde047', '#ffffff', '#ff8533'],
      caliperLeft: '#ff7b29',
      caliperRight: '#0284c7',
      hubTopText: 'GO!',
      hubBottomText: '夏日開抽',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(253,224,71,0.5) 0%, rgba(14,165,233,0.35) 48%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #ffffff 0%, #38bdf8 38%, #ff5e1a 75%, #fde047 100%)',
      cardSurface: 'linear-gradient(180deg, #0284c7 0%, #075985 100%)',
      confettiStandard: ['#ff5e1a', '#38bdf8', '#fde047', '#ffffff'],
      confettiJackpot: ['#fde047', '#ff5e1a', '#0ea5e9', '#ffffff', '#34d399'],
    },
    copy: {
      headerTagline: 'SUMMER COASTAL RIDE · 夏日環島跑山祭',
      scriptKicker: 'Summer Vibes',
      lobbyGhost: 'SUMMER',
      lobbyBadge: '夏日環島季 · 清涼開抽',
      stageGhost: '',
      ribbonSuffix: 'SUMMER COAST',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: '夏日榜單',
      tickerTitle: '夏日環島得獎動態',
      tickerEmptyTitle: '夏日跑山清涼獎池',
      tickerLiveLabel: 'SUNNY LIVE',
      spinLeftDeco: 'SUMMER // RIDE',
      spinVerb: 'GO!',
      spinLabel: '熱血出發抽好禮',
      spinRightDeco: 'SUNNY',
      modalRewardKicker: 'SUMMER SURPRISE · 夏日清涼獲獎',
      modalJackpotKicker: 'COASTAL CHAMPION · 夏日頭獎熱血降臨',
      modalVoucherLabel: 'SUMMER PASS · 門市現場清涼兌獎',
    },
    recommendedSlices: [
      { bg: '#ffffff', text: '#0369a1' },
      { bg: '#38bdf8', text: '#ffffff' },
      { bg: '#fde047', text: '#0c3559' },
      { bg: '#ff6b2b', text: '#ffffff' },
      { bg: '#e0f2fe', text: '#0369a1' },
      { bg: '#0284c7', text: '#ffffff' },
    ],
  },

  // =========================================================================
  // 05. 聖誕／跨年 — 復古酒紅霧面平面海報風 (Pinterest 461407924333959245 風格!)
  // =========================================================================
  'winter-alpine': {
    id: 'winter-alpine',
    wheelArchetype: 'xmas-poster',
    badge: '05 聖誕／跨年',
    name: '聖誕轉轉樂 · 復古海報款',
    occasion: '聖誕交換禮 · 跨年派對 · 冬季防寒檔',
    previewSwatches: ['#5b1318', '#1f4e3d', '#ebe1cf'],
    isLightPage: false,
    isLightCard: false,
    isFlatPoster: true,
    stage: {
      pageBg: '#5b1318',
      bgTop: '#5b1318',
      bgMid: '#5b1318',
      bgBot: '#521015',
      spotPrimary: 'rgba(235, 225, 207, 0.05)',
      spotSecondary: 'rgba(31, 78, 61, 0.08)',
      headerBg: '#4c0f13',
      headerText: '#ebe1cf',
      headerBorder: '#823338',
      switcherBarBg: '#4c0f13',
      lobbyOverlayBg: 'rgba(84, 17, 22, 0.97)',
      textPrimary: '#ebe1cf',
      textSecondary: '#d6a85a',
    },
    panel: {
      bgGradient: '#4a0e13',
      borderColor: '#ebe1cf',
      headerBarBg: '#1f4e3d',
      headerBarText: '#ebe1cf',
      screenBg: '#5b1318',
      cardTextPrimary: '#ebe1cf',
      cardTextMuted: '#cfa59f',
      cornerStyle: 'none-flat',
      cornerColor: '#ebe1cf',
    },
    accent: {
      hi: '#d6a85a',
      main: '#1f4e3d',
      lo: '#16382c',
      ledge: '#0f261e',
      glow: 'rgba(0, 0, 0, 0)',
      badgeText: '#d6a85a',
      hoverText: '#ffffff',
    },
    button: {
      gradient: '#1f4e3d',
      ledge: '#133327',
      glow: 'rgba(0, 0, 0, 0.18)',
      textColor: '#ebe1cf',
      pillRadius: true,
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'transparent',
      wellGlowSecondary: 'transparent',
      bottomBeam: 'transparent',
      redlineTick: '#ebe1cf',
      bezelOuterStops: ['#ebe1cf', '#ebe1cf', '#ebe1cf', '#ebe1cf', '#ebe1cf'],
      bezelDishStops: ['#5b1318', '#5b1318', '#5b1318'],
      flangeStops: ['#ebe1cf', '#ebe1cf', '#ebe1cf'],
      bobbinStops: ['#ebe1cf', '#ebe1cf', '#ebe1cf', '#ebe1cf'],
      shiftLeds: ['#ebe1cf', '#d6a85a', '#ffffff'],
      caliperLeft: '#ebe1cf',
      caliperRight: '#ebe1cf',
      hubTopText: '點我',
      hubBottomText: '拿禮物',
    },
    modal: {
      standardAura: 'radial-gradient(circle, rgba(214,168,90,0.22) 0%, transparent 70%)',
      standardRim: '#ebe1cf',
      cardSurface: '#5b1318',
      confettiStandard: ['#ebe1cf', '#1f4e3d', '#d6a85a', '#a83234'],
      confettiJackpot: ['#d6a85a', '#ebe1cf', '#1f4e3d', '#ffffff', '#c83e3b'],
    },
    copy: {
      headerTagline: 'MERRY CHRISTMAS · WINTER GIFT EVENT',
      scriptKicker: 'Merry Christmas',
      footerQuote: 'BE LIKE SNOW · BEAUTIFUL, AND UNIQUE',
      lobbyGhost: '',
      lobbyBadge: 'MERRY CHRISTMAS · 聖誕轉轉樂',
      stageGhost: '',
      ribbonSuffix: 'CHRISTMAS GIFT',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: 'GIFT LIST',
      tickerTitle: '聖誕禮物得獎動態',
      tickerEmptyTitle: '聖誕轉轉樂禮物清單',
      tickerLiveLabel: 'XMAS GIFT',
      spinLeftDeco: 'MERRY XMAS',
      spinVerb: '點我',
      spinLabel: '立即轉出聖誕禮物',
      spinRightDeco: 'GIFT',
      modalRewardKicker: 'MERRY CHRISTMAS · 聖誕禮物來囉',
      modalJackpotKicker: 'CHRISTMAS MIRACLE · 狂賀聖誕大獎降臨',
      modalVoucherLabel: 'CHRISTMAS COUPON · 門市現場即刻領禮',
    },
    recommendedSlices: [
      { bg: '#1f4e3d', text: '#ebe1cf' },
      { bg: '#9e2b2c', text: '#ebe1cf' },
      { bg: '#6e171b', text: '#ebe1cf' },
      { bg: '#1f4e3d', text: '#ebe1cf' },
      { bg: '#9e2b2c', text: '#ebe1cf' },
      { bg: '#6e171b', text: '#ebe1cf' },
    ],
  },

  // =========================================================================
  // 06. 萬聖暗夜祭 — 奇幻插畫南瓜糖果嘉年華
  // =========================================================================
  'phantom-halloween': {
    id: 'phantom-halloween',
    wheelArchetype: 'halloween-carnival',
    badge: '06 萬聖暗夜祭',
    name: '搗蛋南瓜 · 古堡嘉年華',
    occasion: '萬聖節特企 · 暗夜車聚 · 搞怪派對',
    previewSwatches: ['#ff7518', '#5b21b6', '#a3e635'],
    isLightPage: false,
    isLightCard: false,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(circle at 50% 28%, rgba(251, 146, 60, 0.25) 0%, rgba(139, 92, 246, 0.28) 45%, transparent 75%), linear-gradient(180deg, #2e1065 0%, #3b0764 50%, #17062b 100%)',
      bgTop: '#2e1065',
      bgMid: '#3b0764',
      bgBot: '#17062b',
      spotPrimary: 'rgba(255, 117, 24, 0.32)',
      spotSecondary: 'rgba(163, 230, 53, 0.18)',
      headerBg: 'linear-gradient(180deg, #280c52 0%, #190636 100%)',
      headerText: '#fef3c7',
      headerBorder: '#ff7518',
      switcherBarBg: '#220945',
      lobbyOverlayBg: 'rgba(26, 7, 51, 0.95)',
      textPrimary: '#fff7ed',
      textSecondary: '#fdba74',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #4c1d95 0%, #2e1065 100%)',
      borderColor: '#ff7518',
      headerBarBg: 'linear-gradient(90deg, #ea580c 0%, #9a3412 100%)',
      headerBarText: '#fffbeb',
      screenBg: 'linear-gradient(180deg, #1a0736 0%, #250b4a 100%)',
      cardTextPrimary: '#fff7ed',
      cardTextMuted: '#d8b4fe',
      cornerStyle: 'gothic-spike',
      cornerColor: '#a3e635',
    },
    accent: {
      hi: '#ff943d',
      main: '#ff7518',
      lo: '#c2410c',
      ledge: '#7c2d12',
      glow: 'rgba(255, 117, 24, 0.5)',
      badgeText: '#a3e635',
      hoverText: '#fde047',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ffa033 0%, #ff6b00 52%, #c2410c 100%)',
      ledge: '#691e03',
      glow: 'rgba(255, 117, 24, 0.52)',
      textColor: '#1f0638',
      pillRadius: true,
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'rgba(255, 117, 24, 0.45)',
      wellGlowSecondary: 'rgba(163, 230, 53, 0.25)',
      bottomBeam: 'rgba(255, 117, 24, 0.5)',
      redlineTick: '#a3e635',
      bezelOuterStops: ['#ff8c38', '#ea580c', '#5b21b6', '#7c3aed', '#ff8c38'],
      bezelDishStops: ['#1e083b', '#3b0764', '#4c1d95'],
      flangeStops: ['#bef264', '#84cc16', '#4d7c0f'],
      bobbinStops: ['#fde047', '#ff7518', '#c2410c', '#431407'],
      shiftLeds: ['#a3e635', '#fde047', '#ff7518'],
      caliperLeft: '#a3e635',
      caliperRight: '#ff7518',
      hubTopText: 'BOO!',
      hubBottomText: '搗蛋開抽',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(255,117,24,0.45) 0%, rgba(163,230,53,0.25) 46%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #a3e635 0%, #ff7518 42%, #7c3aed 78%, #fde047 100%)',
      cardSurface: 'linear-gradient(180deg, #3b0764 0%, #1e0738 100%)',
      confettiStandard: ['#ff7518', '#a3e635', '#c084fc', '#fde047'],
      confettiJackpot: ['#fde047', '#ff7518', '#a3e635', '#ffffff', '#c084fc'],
    },
    copy: {
      headerTagline: 'TRICK OR TREAT · 萬聖搗蛋南瓜嘉年華',
      scriptKicker: 'Happy Halloween',
      lobbyGhost: 'SPOOKY',
      lobbyBadge: '萬聖搗蛋夜 · 不給糖就抽獎',
      stageGhost: '',
      ribbonSuffix: 'TRICK OR TREAT',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: '搗蛋榜單',
      tickerTitle: '萬聖派對得獎名單',
      tickerEmptyTitle: '萬聖狂歡驚喜糖果池',
      tickerLiveLabel: 'SPOOKY',
      spinLeftDeco: 'TRICK // TREAT',
      spinVerb: 'BOO!',
      spinLabel: '不給糖就點我開抽',
      spinRightDeco: 'PARTY',
      modalRewardKicker: 'TRICK OR TREAT · 萬聖驚喜入袋',
      modalJackpotKicker: 'PUMPKIN KING · 萬聖頭獎驚喜降臨',
      modalVoucherLabel: 'HALLOWEEN TREAT · 門市現場立即領糖兌獎',
    },
    recommendedSlices: [
      { bg: '#ff7518', text: '#1e0638' },
      { bg: '#fff4db', text: '#3b0764' },
      { bg: '#5b21b6', text: '#fde047' },
      { bg: '#a3e635', text: '#1e0638' },
      { bg: '#fff4db', text: '#c2410c' },
      { bg: '#3b0764', text: '#ffffff' },
    ],
  },

  // =========================================================================
  // 07. 中秋月夜檔 — 國潮紙雕滿月雙玉兔扇輪 (米白宣紙卡面 + 琉璃藍金夜空)
  // =========================================================================
  'mid-autumn': {
    id: 'mid-autumn',
    wheelArchetype: 'midautumn-guochao',
    badge: '07 中秋月夜檔',
    name: '花好月圓 · 國潮玉兔賞',
    occasion: '中秋團圓抽 · 秋夜賞月 · 滿月特企',
    previewSwatches: ['#f59e0b', '#1b3b6f', '#fff8e7'],
    isLightPage: false,
    isLightCard: true,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(circle at 50% 22%, rgba(254, 243, 199, 0.35) 0%, rgba(245, 158, 11, 0.16) 36%, transparent 68%), linear-gradient(180deg, #132a52 0%, #1b3b6f 55%, #23497d 100%)',
      bgTop: '#132a52',
      bgMid: '#1b3b6f',
      bgBot: '#23497d',
      spotPrimary: 'rgba(253, 224, 71, 0.35)',
      spotSecondary: 'rgba(147, 197, 253, 0.2)',
      headerBg: 'linear-gradient(180deg, #102347 0%, #0c1a36 100%)',
      headerText: '#fff8e7',
      headerBorder: '#e6b43c',
      switcherBarBg: '#132952',
      lobbyOverlayBg: 'rgba(16, 35, 71, 0.95)',
      textPrimary: '#fff8e7',
      textSecondary: '#fde68a',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #e09f24 0%, #b87914 100%)',
      borderColor: '#fde68a',
      headerBarBg: 'linear-gradient(180deg, #16315e 0%, #0f2347 100%)',
      headerBarText: '#fde68a',
      screenBg: 'linear-gradient(180deg, #fffdf7 0%, #fff4d9 100%)',
      cardTextPrimary: '#132a52',
      cardTextMuted: '#64748b',
      cornerStyle: 'cloud-inlay',
      cornerColor: '#fffbeb',
    },
    accent: {
      hi: '#fde047',
      main: '#e59400',
      lo: '#b45309',
      ledge: '#78350f',
      glow: 'rgba(251, 191, 36, 0.48)',
      badgeText: '#b45309',
      hoverText: '#fde68a',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ffe58f 0%, #f59e0b 52%, #c26a08 100%)',
      ledge: '#78350f',
      glow: 'rgba(251, 191, 36, 0.5)',
      textColor: '#102347',
      pillRadius: true,
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'rgba(254, 240, 138, 0.55)',
      wellGlowSecondary: 'rgba(147, 197, 253, 0.25)',
      bottomBeam: 'rgba(253, 224, 71, 0.45)',
      redlineTick: '#fde047',
      bezelOuterStops: ['#fff7d6', '#f5b841', '#c4821a', '#e6a82e', '#fffbeb'],
      bezelDishStops: ['#16315e', '#1e427a', '#285294'],
      flangeStops: ['#fffbeb', '#fcd34d', '#d97706'],
      bobbinStops: ['#ffffff', '#fef08a', '#f59e0b', '#92400e'],
      shiftLeds: ['#fffbeb', '#fde047', '#fed7aa'],
      caliperLeft: '#fffbeb',
      caliperRight: '#f59e0b',
      hubTopText: '賞月',
      hubBottomText: '團圓開抽',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(253,224,71,0.5) 0%, rgba(37,99,235,0.28) 48%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #fffbeb 0%, #f59e0b 38%, #1d4ed8 72%, #fde68a 100%)',
      cardSurface: 'linear-gradient(180deg, #16315e 0%, #0d1f40 100%)',
      confettiStandard: ['#fde047', '#fffbeb', '#93c5fd', '#f59e0b'],
      confettiJackpot: ['#fde047', '#ffffff', '#f59e0b', '#60a5fa', '#fb923c'],
    },
    copy: {
      headerTagline: '花好月圓 · 中秋玉兔團圓抽好禮',
      lobbyGhost: 'MOON',
      lobbyBadge: '花好月圓 · 中秋滿額賞',
      stageGhost: '',
      ribbonSuffix: '桂月團圓賞',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: '桂月金榜',
      tickerTitle: '中秋團圓得獎名單',
      tickerEmptyTitle: '中秋玉兔好禮獎池',
      tickerLiveLabel: '花好月圓',
      spinLeftDeco: '金桂飄香',
      spinVerb: '賞月',
      spinLabel: '點擊轉出團圓好禮',
      spinRightDeco: '團圓',
      modalRewardKicker: '花好月圓 · 中秋佳節喜獲好禮',
      modalJackpotKicker: '玉兔獻瑞 · 狂賀中秋頭獎降臨',
      modalVoucherLabel: 'MOONLIGHT GIFT · 門市現場即刻領賞',
    },
    recommendedSlices: [
      { bg: '#fff9eb', text: '#132a52' },
      { bg: '#fde08d', text: '#78350f' },
      { bg: '#1b3b6f', text: '#fef3c7' },
      { bg: '#fff9eb', text: '#b45309' },
      { bg: '#f59e0b', text: '#102347' },
      { bg: '#274c85', text: '#ffffff' },
    ],
  },

  // =========================================================================
  // 08. 情人節限定 — 粉紅奶油戀愛禮盒插畫風 (LIGHT PASTEL PINK THEME!)
  // =========================================================================
  'valentine-rose': {
    id: 'valentine-rose',
    wheelArchetype: 'valentine-boutique',
    badge: '08 情人節限定',
    name: '粉紅戀愛 · 甜蜜禮盒屋',
    occasion: '西洋／七夕情人節 · 雙載情侶帽檔',
    previewSwatches: ['#f43f5e', '#fbcfe8', '#fff5f7'],
    isLightPage: true,
    isLightCard: true,
    isFlatPoster: false,
    stage: {
      pageBg:
        'radial-gradient(circle at 50% 25%, rgba(255, 255, 255, 0.92) 0%, rgba(255, 228, 236, 0.7) 42%, transparent 74%), linear-gradient(180deg, #fff5f8 0%, #ffe0ea 52%, #fecdd9 100%)',
      bgTop: '#fff5f8',
      bgMid: '#ffe0ea',
      bgBot: '#fecdd9',
      spotPrimary: 'rgba(244, 63, 94, 0.22)',
      spotSecondary: 'rgba(249, 168, 212, 0.35)',
      headerBg: 'linear-gradient(180deg, #e11d48 0%, #be123c 100%)',
      headerText: '#fff1f2',
      headerBorder: '#fda4af',
      switcherBarBg: '#ffe4ec',
      lobbyOverlayBg: 'rgba(255, 242, 246, 0.96)',
      textPrimary: '#881337',
      textSecondary: '#be185d',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #f43f5e 0%, #e11d48 100%)',
      borderColor: '#fda4af',
      headerBarBg: 'linear-gradient(180deg, #be123c 0%, #9f1239 100%)',
      headerBarText: '#fff1f2',
      screenBg: 'linear-gradient(180deg, #ffffff 0%, #fff5f7 100%)',
      cardTextPrimary: '#881337',
      cardTextMuted: '#be185d',
      cornerStyle: 'rose-filigree',
      cornerColor: '#fff1f2',
    },
    accent: {
      hi: '#fb7185',
      main: '#e11d48',
      lo: '#be123c',
      ledge: '#881337',
      glow: 'rgba(244, 63, 94, 0.38)',
      badgeText: '#e11d48',
      hoverText: '#9f1239',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ff758f 0%, #e11d48 52%, #be123c 100%)',
      ledge: '#881337',
      glow: 'rgba(244, 63, 94, 0.42)',
      textColor: '#ffffff',
      pillRadius: true,
    },
    wheel: {
      wellBg: 'transparent',
      wellGlowPrimary: 'rgba(251, 113, 133, 0.35)',
      wellGlowSecondary: 'rgba(255, 255, 255, 0.8)',
      bottomBeam: 'rgba(244, 63, 94, 0.3)',
      redlineTick: '#e11d48',
      bezelOuterStops: ['#ffffff', '#ffe4e6', '#fecdd3', '#ffffff', '#fff1f2'],
      bezelDishStops: ['#f43f5e', '#e11d48', '#be123c'],
      flangeStops: ['#fff1f2', '#fda4af', '#f43f5e'],
      bobbinStops: ['#ffffff', '#fbcfe8', '#f43f5e', '#9f1239'],
      shiftLeds: ['#ffffff', '#ffe4e6', '#fde047'],
      caliperLeft: '#fb7185',
      caliperRight: '#e11d48',
      hubTopText: 'LOVE',
      hubBottomText: '心動開抽',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(251,113,133,0.45) 0%, rgba(251,207,232,0.35) 48%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #ffffff 0%, #fda4af 36%, #e11d48 72%, #ffe4e6 100%)',
      cardSurface: 'linear-gradient(180deg, #e11d48 0%, #9f1239 100%)',
      confettiStandard: ['#fb7185', '#fbcfe8', '#e11d48', '#ffffff'],
      confettiJackpot: ['#fde047', '#fb7185', '#fbcfe8', '#e11d48', '#ffffff'],
    },
    copy: {
      headerTagline: "HAPPY VALENTINE'S DAY · 情人節甜蜜獻禮",
      scriptKicker: "Happy Valentine's",
      lobbyGhost: 'SWEET',
      lobbyBadge: '情人節限定 · 心動禮盒抽獎',
      stageGhost: '',
      ribbonSuffix: 'SWEET GIFT',
      wheelHudLeft: ['', ''],
      wheelHudRight: ['', ''],
      tickerBadge: '甜蜜喜訊',
      tickerTitle: '情人節心動得獎名單',
      tickerEmptyTitle: '情人節甜蜜禮盒獎池',
      tickerLiveLabel: 'SWEET LOVE',
      spinLeftDeco: 'SWEET // 520',
      spinVerb: 'LOVE',
      spinLabel: '點我開啟心動禮物',
      spinRightDeco: '520',
      modalRewardKicker: 'SWEET ROMANCE · 心動好禮甜蜜入袋',
      modalJackpotKicker: 'TRUE LOVE JACKPOT · 情人節頭獎浪漫降臨',
      modalVoucherLabel: 'ROMANCE GIFT · 門市現場甜蜜領禮',
    },
    recommendedSlices: [
      { bg: '#ffffff', text: '#be123c' },
      { bg: '#fbcfe8', text: '#881337' },
      { bg: '#f43f5e', text: '#ffffff' },
      { bg: '#fff1f2', text: '#be123c' },
      { bg: '#fda4af', text: '#881337' },
      { bg: '#ffe4e6', text: '#9f1239' },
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
    '--rs-panel-bg': theme.panel.bgGradient,
    '--rs-panel-border': theme.panel.borderColor,
    '--rs-panel-header-bg': theme.panel.headerBarBg,
    '--rs-panel-screen-bg': theme.panel.screenBg,
    '--rs-accent-hi': theme.accent.hi,
    '--rs-accent-main': theme.accent.main,
    '--rs-accent-lo': theme.accent.lo,
    '--rs-accent-ledge': theme.accent.ledge,
    '--rs-accent-glow': theme.accent.glow,
    '--rs-accent-badge': theme.accent.badgeText,
  };
}
