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
  | 'star-brass'
  | 'gothic-spike'
  | 'cloud-inlay'
  | 'rose-filigree';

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
    headerBg: string;
    headerBorder: string;
    switcherBarBg: string;
    lobbyOverlayBg: string;
  };
  panel: {
    bgGradient: string;
    borderColor: string;
    headerBarBg: string;
    screenBg: string;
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
  classic: {
    id: 'classic',
    badge: '01 初版經典',
    name: '騎域賽道黑紅',
    occasion: '常態滿額抽 · 重機碟盤車庫原版',
    previewSwatches: ['#e60012', '#161615', '#f2efe9'],
    stage: {
      bgTop: '#111110',
      bgMid: '#080807',
      bgBot: '#0c0c0b',
      spotPrimary: 'rgba(230, 0, 18, 0.16)',
      spotSecondary: 'rgba(255, 77, 0, 0.06)',
      headerBg: 'linear-gradient(180deg, #171715 0%, #0a0a09 100%)',
      headerBorder: '#2e2d29',
      switcherBarBg: '#111110',
      lobbyOverlayBg: 'rgba(8, 8, 7, 0.94)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #21211f 0%, #141413 40%, #10100f 100%)',
      borderColor: '#383733',
      headerBarBg: 'linear-gradient(180deg, #282825 0%, #191917 100%)',
      screenBg: 'linear-gradient(180deg, #070706 0%, #0d0d0c 50%, #080807 100%)',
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

  'lunar-gold': {
    id: 'lunar-gold',
    badge: '02 新春／週年慶',
    name: '宮廷朱紅 · 招財金鼓',
    occasion: '農曆春節 · 開工紅包 · 門市週年慶',
    previewSwatches: ['#b91c1c', '#f59e0b', '#fef3c7'],
    stage: {
      bgTop: '#450a11',
      bgMid: '#240408',
      bgBot: '#33060c',
      spotPrimary: 'rgba(245, 184, 56, 0.28)',
      spotSecondary: 'rgba(220, 38, 38, 0.26)',
      headerBg: 'linear-gradient(180deg, #3b080e 0%, #210307 100%)',
      headerBorder: '#85581a',
      switcherBarBg: '#2b050a',
      lobbyOverlayBg: 'rgba(32, 4, 8, 0.92)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #420a12 0%, #2b060b 48%, #1f0307 100%)',
      borderColor: '#b8862d',
      headerBarBg: 'linear-gradient(180deg, #590e18 0%, #36070d 100%)',
      screenBg: 'linear-gradient(180deg, #1a0306 0%, #240509 50%, #140204 100%)',
      cornerStyle: 'oriental-fret',
      cornerColor: '#f3c65f',
    },
    accent: {
      hi: '#fbbf24',
      main: '#d97706',
      lo: '#92400e',
      ledge: '#451a03',
      glow: 'rgba(245, 180, 50, 0.52)',
      badgeText: '#fde68a',
      hoverText: '#fef3c7',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ffe082 0%, #e6a117 48%, #b45309 100%)',
      ledge: '#5c2804',
      glow: 'rgba(245, 184, 60, 0.58)',
      textColor: '#290507',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 75% 65% at 50% 28%, rgba(245, 184, 60, 0.28) 0%, rgba(185, 28, 28, 0.34) 48%, rgba(26, 3, 6, 0.94) 80%), linear-gradient(180deg, #240307 0%, #33060c 70%, #400810 100%)',
      wellGlowPrimary: 'rgba(251, 191, 36, 0.5)',
      wellGlowSecondary: 'rgba(220, 38, 38, 0.32)',
      bottomBeam: 'rgba(253, 224, 71, 0.6)',
      redlineTick: '#fde047',
      bezelOuterStops: ['#fff0b3', '#d99b26', '#7c2d12', '#b45309', '#fde68a'],
      bezelDishStops: ['#450a0a', '#7f1d1d', '#991b1b'],
      flangeStops: ['#fef08a', '#f59e0b', '#92400e'],
      bobbinStops: ['#fffbeb', '#fbbf24', '#b45309', '#451a03'],
      shiftLeds: ['#fde047', '#ff4d4d', '#fffbeb'],
      caliperLeft: '#fde047',
      caliperRight: '#b45309',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(245,180,50,0.46) 0%, rgba(185,28,28,0.32) 46%, transparent 75%)',
      standardRim:
        'linear-gradient(145deg, #fff3c4 0%, #d97706 34%, #b91c1c 68%, #fde68a 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(245,180,50,0.28) 0%, rgba(185,28,28,0.24) 48%, transparent 78%), linear-gradient(175deg, #3d0910 0%, #240408 52%, #170205 100%)',
      confettiStandard: ['#fde047', '#dc2626', '#fef3c7', '#f59e0b'],
      confettiJackpot: ['#fde047', '#fffbeb', '#dc2626', '#f59e0b', '#fef08a'],
    },
    copy: {
      headerTagline: 'RIDERSITY // 新春賀歲 · 週年慶開運盛典',
      lobbyGhost: 'FORTUNE',
      lobbyBadge: '新春賀歲 · 鴻運開抽',
      stageGhost: 'FORTUNE',
      ribbonSuffix: '賀歲開運賞',
      wheelHudLeft: ['PALACE // 金鼓迎春', 'MOTIF // 祥雲瑞氣'],
      wheelHudRight: ['AUSPICIOUS // 吉時', '鴻運當頭'],
      tickerBadge: '賀歲金榜',
      tickerTitle: '新春開運得獎榜',
      tickerEmptyTitle: '新春賀歲獎池一覽',
      tickerLiveLabel: '吉時開獎',
      spinLeftDeco: '瑞氣 // 盈門',
      spinVerb: '開運',
      spinLabel: '點擊敲響金鼓抽獎',
      spinRightDeco: '大吉',
      modalRewardKicker: '/// 鴻運當頭 · 賀歲喜獲好禮 ///',
      modalJackpotKicker: '/// 金鼓齊鳴 · 狂賀新春頭獎降臨 ///',
      modalVoucherLabel: 'AUSPICIOUS GIFT · 門市現場即刻領賞',
    },
    recommendedSlices: [
      { bg: '#b91c1c', text: '#fef3c7' },
      { bg: '#f59e0b', text: '#260406' },
      { bg: '#fff8e7', text: '#7f1d1d' },
      { bg: '#7f1d1d', text: '#fde68a' },
      { bg: '#d97706', text: '#ffffff' },
      { bg: '#450a0a', text: '#fde68a' },
    ],
  },

  'cyber-neon': {
    id: 'cyber-neon',
    badge: '03 雙11／黑五',
    name: '電馭霓虹 · 全息反應爐',
    occasion: '雙 11 · 黑五購物節 · 夜跑快閃',
    previewSwatches: ['#06b6d4', '#d946ef', '#0f172a'],
    stage: {
      bgTop: '#0b1033',
      bgMid: '#050718',
      bgBot: '#120729',
      spotPrimary: 'rgba(34, 211, 238, 0.28)',
      spotSecondary: 'rgba(217, 70, 239, 0.22)',
      headerBg: 'linear-gradient(180deg, #0b132e 0%, #060919 100%)',
      headerBorder: '#0e7490',
      switcherBarBg: '#080d22',
      lobbyOverlayBg: 'rgba(5, 8, 24, 0.92)',
    },
    panel: {
      bgGradient:
        'linear-gradient(180deg, rgba(14, 27, 58, 0.94) 0%, rgba(9, 15, 36, 0.96) 55%, rgba(13, 10, 34, 0.98) 100%)',
      borderColor: '#06b6d4',
      headerBarBg: 'linear-gradient(90deg, #0e2547 0%, #1e1342 100%)',
      screenBg: 'linear-gradient(180deg, #040816 0%, #081026 50%, #060717 100%)',
      cornerStyle: 'cyber-hud',
      cornerColor: '#22d3ee',
    },
    accent: {
      hi: '#22d3ee',
      main: '#0891b2',
      lo: '#4f46e5',
      ledge: '#1e1b4b',
      glow: 'rgba(34, 211, 238, 0.55)',
      badgeText: '#67e8f9',
      hoverText: '#e0f2fe',
    },
    button: {
      gradient: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 50%, #c026d3 100%)',
      ledge: '#1e1b4b',
      glow: 'rgba(34, 211, 238, 0.58)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 75% 65% at 50% 26%, rgba(34, 211, 238, 0.28) 0%, rgba(192, 38, 211, 0.2) 48%, rgba(5, 7, 24, 0.94) 80%), linear-gradient(180deg, #040614 0%, #090e26 70%, #12092b 100%)',
      wellGlowPrimary: 'rgba(34, 211, 238, 0.52)',
      wellGlowSecondary: 'rgba(217, 70, 239, 0.34)',
      bottomBeam: 'rgba(34, 211, 238, 0.68)',
      redlineTick: '#22d3ee',
      bezelOuterStops: ['#67e8f9', '#1e293b', '#090d1f', '#312e81', '#e879f9'],
      bezelDishStops: ['#050817', '#0f172a', '#1e1b4b'],
      flangeStops: ['#67e8f9', '#06b6d4', '#7e22ce'],
      bobbinStops: ['#f5d0fe', '#d946ef', '#6b21a8', '#1e1b4b'],
      shiftLeds: ['#22d3ee', '#e879f9', '#e0f2fe'],
      caliperLeft: '#22d3ee',
      caliperRight: '#c026d3',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(34,211,238,0.45) 0%, rgba(217,70,239,0.28) 46%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #67e8f9 0%, #3b82f6 35%, #d946ef 72%, #a5f3fc 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(34,211,238,0.26) 0%, rgba(192,38,211,0.18) 48%, transparent 76%), linear-gradient(175deg, #0f1b3d 0%, #090e24 52%, #050714 100%)',
      confettiStandard: ['#22d3ee', '#e879f9', '#38bdf8', '#ffffff'],
      confettiJackpot: ['#22d3ee', '#fde047', '#e879f9', '#ffffff', '#818cf8'],
    },
    copy: {
      headerTagline: 'RIDERSITY // CYBER OVERDRIVE · 11.11 & BLACK FRIDAY',
      lobbyGhost: 'CYBER 11',
      lobbyBadge: 'NEON OVERDRIVE // 狂歡檔',
      stageGhost: 'CYBER CORE',
      ribbonSuffix: 'NEON DROP',
      wheelHudLeft: ['REACTOR // ARC-MK4', 'GRID // HOLOGRAPHIC'],
      wheelHudRight: ['VECTOR // LOCK-ON', 'PLASMA ONLINE'],
      tickerBadge: 'CYBER FEED',
      tickerTitle: '電馭連線得獎動態',
      tickerEmptyTitle: '全息核心獎池連線中',
      tickerLiveLabel: 'SYNC LIVE',
      spinLeftDeco: 'CORE // CHARGED',
      spinVerb: 'LAUNCH',
      spinLabel: '點擊啟動反應爐',
      spinRightDeco: '// 11.11',
      modalRewardKicker: '/// CYBER REWARD · 電馭好禮解鎖 ///',
      modalJackpotKicker: '/// OVERDRIVE JACKPOT · 核心頭獎降臨 ///',
      modalVoucherLabel: 'HOLOGRAM PASS · 門市櫃檯即刻核銷',
    },
    recommendedSlices: [
      { bg: '#0891b2', text: '#ffffff' },
      { bg: '#f0f9ff', text: '#0f172a' },
      { bg: '#111836', text: '#67e8f9' },
      { bg: '#a21caf', text: '#ffffff' },
      { bg: '#22d3ee', text: '#061224' },
      { bg: '#312e81', text: '#f5d0fe' },
    ],
  },

  'summer-apex': {
    id: 'summer-apex',
    badge: '04 夏日跑山季',
    name: '海岸晴空 · 烈日羅盤',
    occasion: '暑假環島季 · 夏季透氣裝備 · 父親節',
    previewSwatches: ['#ff5500', '#0284c7', '#f8fafc'],
    stage: {
      bgTop: '#164e78',
      bgMid: '#0d2a45',
      bgBot: '#152232',
      spotPrimary: 'rgba(255, 138, 0, 0.3)',
      spotSecondary: 'rgba(56, 189, 248, 0.22)',
      headerBg: 'linear-gradient(180deg, #163854 0%, #0d2338 100%)',
      headerBorder: '#2f6690',
      switcherBarBg: '#102b44',
      lobbyOverlayBg: 'rgba(11, 32, 52, 0.92)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #1c3a57 0%, #13283d 50%, #0e1e2f 100%)',
      borderColor: '#3b82a6',
      headerBarBg: 'linear-gradient(180deg, #23496d 0%, #17324c 100%)',
      screenBg: 'linear-gradient(180deg, #091724 0%, #0e2235 50%, #08131f 100%)',
      cornerStyle: 'aero-slash',
      cornerColor: '#ff7b29',
    },
    accent: {
      hi: '#ff8533',
      main: '#ff5500',
      lo: '#c2410c',
      ledge: '#691e03',
      glow: 'rgba(255, 94, 0, 0.52)',
      badgeText: '#ffb366',
      hoverText: '#ffedd5',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ff9838 0%, #ff5500 52%, #c2410c 100%)',
      ledge: '#691e03',
      glow: 'rgba(255, 94, 0, 0.55)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 80% 65% at 50% 22%, rgba(255, 165, 36, 0.3) 0%, rgba(14, 165, 233, 0.24) 48%, rgba(10, 28, 46, 0.94) 82%), linear-gradient(180deg, #0c263e 0%, #11304d 72%, #173a5c 100%)',
      wellGlowPrimary: 'rgba(255, 145, 0, 0.5)',
      wellGlowSecondary: 'rgba(56, 189, 248, 0.3)',
      bottomBeam: 'rgba(255, 136, 0, 0.62)',
      redlineTick: '#ff7b29',
      bezelOuterStops: ['#ffffff', '#cbd5e1', '#64748b', '#94a3b8', '#f8fafc'],
      bezelDishStops: ['#0f2942', '#163a5c', '#1e4973'],
      flangeStops: ['#ffb74d', '#ff5500', '#9a3412'],
      bobbinStops: ['#fef08a', '#f97316', '#c2410c', '#431407'],
      shiftLeds: ['#ff7b29', '#fde047', '#ffffff'],
      caliperLeft: '#ff8533',
      caliperRight: '#c2410c',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(255,115,0,0.42) 0%, rgba(14,165,233,0.26) 46%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #ffffff 0%, #38bdf8 36%, #ff5500 72%, #fde68a 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(255,125,0,0.26) 0%, rgba(56,189,248,0.18) 46%, transparent 76%), linear-gradient(175deg, #1b3954 0%, #102438 52%, #0a1724 100%)',
      confettiStandard: ['#ff5500', '#38bdf8', '#fde047', '#ffffff'],
      confettiJackpot: ['#fde047', '#ff5500', '#38bdf8', '#ffffff', '#fb923c'],
    },
    copy: {
      headerTagline: 'RIDERSITY // SUMMER COASTAL & MOUNTAIN TOUR',
      lobbyGhost: 'SUMMER',
      lobbyBadge: 'COASTAL APEX // 夏日跑山季',
      stageGhost: 'APEX TOUR',
      ribbonSuffix: 'SUMMER RIDE',
      wheelHudLeft: ['COMPASS // 360-COAST', 'ALTITUDE // MOUNTAIN'],
      wheelHudRight: ['WEATHER // CLEAR SKY', 'FULL SUNSHINE'],
      tickerBadge: '跑山動態',
      tickerTitle: '夏日環島得獎動態',
      tickerEmptyTitle: '夏日跑山裝備獎池',
      tickerLiveLabel: 'COAST LIVE',
      spinLeftDeco: 'COAST // BREEZE',
      spinVerb: 'GO RIDE',
      spinLabel: '點擊熱血開跑抽獎',
      spinRightDeco: '/// SUN',
      modalRewardKicker: '/// SUMMER TOUR · 夏日跑山驚喜獲獎 ///',
      modalJackpotKicker: '/// APEX CHAMPION · 夏日跑山頭獎降臨 ///',
      modalVoucherLabel: 'TOURING VOUCHER · 門市現場清涼兌換',
    },
    recommendedSlices: [
      { bg: '#ff5500', text: '#ffffff' },
      { bg: '#f8fafc', text: '#0f2942' },
      { bg: '#0284c7', text: '#ffffff' },
      { bg: '#fbbf24', text: '#111827' },
      { bg: '#13314f', text: '#f8fafc' },
      { bg: '#38bdf8', text: '#082036' },
    ],
  },

  'winter-alpine': {
    id: 'winter-alpine',
    badge: '05 聖誕／跨年',
    name: '皇家松綠 · 雪夜星芒',
    occasion: '聖誕交換禮 · 跨年派對 · 冬季防寒檔',
    previewSwatches: ['#0f6e4b', '#c81e32', '#f5d076'],
    stage: {
      bgTop: '#0f3828',
      bgMid: '#071f16',
      bgBot: '#0b291d',
      spotPrimary: 'rgba(245, 208, 118, 0.25)',
      spotSecondary: 'rgba(200, 30, 50, 0.2)',
      headerBg: 'linear-gradient(180deg, #103325 0%, #071c14 100%)',
      headerBorder: '#8c7335',
      switcherBarBg: '#0a261b',
      lobbyOverlayBg: 'rgba(6, 26, 18, 0.92)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #133b2b 0%, #0b261b 50%, #081c14 100%)',
      borderColor: '#b89747',
      headerBarBg: 'linear-gradient(180deg, #194a36 0%, #0f2f22 100%)',
      screenBg: 'linear-gradient(180deg, #05140e 0%, #091f16 50%, #04100b 100%)',
      cornerStyle: 'star-brass',
      cornerColor: '#f5d076',
    },
    accent: {
      hi: '#f5d076',
      main: '#c81e32',
      lo: '#8f1120',
      ledge: '#4a060e',
      glow: 'rgba(200, 30, 50, 0.48)',
      badgeText: '#fde68a',
      hoverText: '#fef3c7',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ef3b4f 0%, #c81e32 52%, #8c101f 100%)',
      ledge: '#47060e',
      glow: 'rgba(220, 38, 56, 0.52)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 75% 65% at 50% 25%, rgba(245, 208, 118, 0.25) 0%, rgba(16, 185, 129, 0.22) 46%, rgba(6, 24, 17, 0.94) 80%), linear-gradient(180deg, #061c13 0%, #0b2b1e 72%, #103828 100%)',
      wellGlowPrimary: 'rgba(245, 208, 118, 0.45)',
      wellGlowSecondary: 'rgba(200, 30, 50, 0.26)',
      bottomBeam: 'rgba(253, 230, 138, 0.55)',
      redlineTick: '#fde68a',
      bezelOuterStops: ['#fff6d6', '#d4af37', '#064e3b', '#0f6e4b', '#fde68a'],
      bezelDishStops: ['#052418', '#0a3b28', '#115239'],
      flangeStops: ['#fde68a', '#c81e32', '#7f1d1d'],
      bobbinStops: ['#ffffff', '#fde68a', '#b4861e', '#422c03'],
      shiftLeds: ['#fde68a', '#ff4d5e', '#ffffff'],
      caliperLeft: '#fde68a',
      caliperRight: '#c81e32',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(245,208,118,0.4) 0%, rgba(16,185,129,0.28) 45%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #ffffff 0%, #d4af37 35%, #c81e32 68%, #6ee7b7 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(245,208,118,0.24) 0%, rgba(200,30,50,0.18) 46%, transparent 76%), linear-gradient(175deg, #143d2c 0%, #0b241a 52%, #06140f 100%)',
      confettiStandard: ['#fde68a', '#ffffff', '#ef4444', '#10b981'],
      confettiJackpot: ['#fde68a', '#ffffff', '#c81e32', '#10b981', '#fef3c7'],
    },
    copy: {
      headerTagline: 'RIDERSITY // WINTER HOLIDAY & NEW YEAR GALA',
      lobbyGhost: 'HOLIDAY',
      lobbyBadge: 'WINTER GALA // 聖誕跨年季',
      stageGhost: 'STARLIGHT',
      ribbonSuffix: 'HOLIDAY GIFT',
      wheelHudLeft: ['SNOWFLAKE // CRYSTAL', 'SEASON // WINTER GALA'],
      wheelHudRight: ['NORTH STAR // LIT', 'MERRY & BRIGHT'],
      tickerBadge: '聖誕喜訊',
      tickerTitle: '聖誕跨年得獎喜訊',
      tickerEmptyTitle: '聖誕跨年驚喜禮物池',
      tickerLiveLabel: 'SNOW LIVE',
      spinLeftDeco: 'HOLIDAY // WISH',
      spinVerb: 'MERRY',
      spinLabel: '點擊拆開聖誕驚喜',
      spinRightDeco: '/// XMAS',
      modalRewardKicker: '/// HOLIDAY GIFT · 聖誕跨年溫馨獲獎 ///',
      modalJackpotKicker: '/// STARLIGHT JACKPOT · 聖誕頭獎奇蹟降臨 ///',
      modalVoucherLabel: 'HOLIDAY PRESENT · 門市現場即刻拆禮',
    },
    recommendedSlices: [
      { bg: '#0f5c3e', text: '#fef3c7' },
      { bg: '#fffdf9', text: '#0b2e20' },
      { bg: '#b91c1c', text: '#ffffff' },
      { bg: '#e6be5a', text: '#171717' },
      { bg: '#133829', text: '#ffffff' },
      { bg: '#881337', text: '#fde68a' },
    ],
  },

  'phantom-halloween': {
    id: 'phantom-halloween',
    badge: '06 萬聖暗夜祭',
    name: '哥德詭月 · 熔岩南瓜',
    occasion: '萬聖節特企 · 暗夜車聚 · 搞怪派對',
    previewSwatches: ['#ff6b00', '#7c3aed', '#1e0b36'],
    stage: {
      bgTop: '#290d47',
      bgMid: '#130624',
      bgBot: '#1d0936',
      spotPrimary: 'rgba(255, 107, 0, 0.26)',
      spotSecondary: 'rgba(168, 85, 247, 0.26)',
      headerBg: 'linear-gradient(180deg, #220b3b 0%, #120521 100%)',
      headerBorder: '#6d28d9',
      switcherBarBg: '#18072b',
      lobbyOverlayBg: 'rgba(17, 5, 32, 0.93)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #2b124c 0%, #1a0b30 50%, #120722 100%)',
      borderColor: '#7c3aed',
      headerBarBg: 'linear-gradient(180deg, #381763 0%, #220d3d 100%)',
      screenBg: 'linear-gradient(180deg, #0d041a 0%, #150829 50%, #0a0314 100%)',
      cornerStyle: 'gothic-spike',
      cornerColor: '#ff8533',
    },
    accent: {
      hi: '#ff8c38',
      main: '#ff6b00',
      lo: '#b43e00',
      ledge: '#521900',
      glow: 'rgba(255, 107, 0, 0.52)',
      badgeText: '#ffa352',
      hoverText: '#ffedd5',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ff943d 0%, #ff6200 50%, #b53500 100%)',
      ledge: '#4d1400',
      glow: 'rgba(255, 107, 0, 0.56)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 76% 65% at 50% 25%, rgba(255, 115, 0, 0.28) 0%, rgba(147, 51, 234, 0.28) 48%, rgba(16, 5, 30, 0.95) 80%), linear-gradient(180deg, #110421 0%, #1c0836 72%, #280c4a 100%)',
      wellGlowPrimary: 'rgba(255, 107, 0, 0.48)',
      wellGlowSecondary: 'rgba(168, 85, 247, 0.36)',
      bottomBeam: 'rgba(255, 115, 0, 0.62)',
      redlineTick: '#ff7b29',
      bezelOuterStops: ['#9ca3af', '#3b1c5e', '#140824', '#4c1d95', '#fdba74'],
      bezelDishStops: ['#120521', '#240c40', '#3b0764'],
      flangeStops: ['#ffb366', '#ff6b00', '#6d28d9'],
      bobbinStops: ['#fde047', '#ff6b00', '#9a3412', '#2e1065'],
      shiftLeds: ['#ff6b00', '#c084fc', '#fde047'],
      caliperLeft: '#ff8533',
      caliperRight: '#7c3aed',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(255,107,0,0.42) 0%, rgba(147,51,234,0.34) 46%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #fdba74 0%, #ff6b00 35%, #7c3aed 70%, #fde047 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(255,107,0,0.24) 0%, rgba(147,51,234,0.26) 46%, transparent 76%), linear-gradient(175deg, #2b114a 0%, #170929 52%, #0d041a 100%)',
      confettiStandard: ['#ff6b00', '#a855f7', '#fde047', '#f3e8ff'],
      confettiJackpot: ['#fde047', '#ff6b00', '#c084fc', '#ffffff', '#fb923c'],
    },
    copy: {
      headerTagline: 'RIDERSITY // PHANTOM MOON · HALLOWEEN NIGHT',
      lobbyGhost: 'PHANTOM',
      lobbyBadge: 'SPOOKY FEST // 萬聖暗夜祭',
      stageGhost: 'HALLOWEEN',
      ribbonSuffix: 'PHANTOM TREAT',
      wheelHudLeft: ['GRIMOIRE // IRON-RUNE', 'MOON // HARVEST'],
      wheelHudRight: ['LANTERN // AFLAME', 'PHANTOM AWAKE'],
      tickerBadge: '暗夜祭榜',
      tickerTitle: '萬聖暗夜得獎紀錄',
      tickerEmptyTitle: '萬聖暗夜搗蛋糖果池',
      tickerLiveLabel: 'HAUNT LIVE',
      spinLeftDeco: 'TRICK // TREAT',
      spinVerb: 'SUMMON',
      spinLabel: '點擊召喚暗夜驚喜',
      spinRightDeco: '/// BOO',
      modalRewardKicker: '/// HAPPY HALLOWEEN · 暗夜祭典驚喜獲獎 ///',
      modalJackpotKicker: '/// PHANTOM JACKPOT · 詭月頭獎震撼降臨 ///',
      modalVoucherLabel: 'MYSTIC TREAT · 門市現場即刻領賞',
    },
    recommendedSlices: [
      { bg: '#6d28d9', text: '#ffffff' },
      { bg: '#ff6b00', text: '#160726' },
      { bg: '#1b0b2e', text: '#fde047' },
      { bg: '#f3e8ff', text: '#2e1065' },
      { bg: '#a855f7', text: '#ffffff' },
      { bg: '#f59e0b', text: '#160726' },
    ],
  },

  'mid-autumn': {
    id: 'mid-autumn',
    badge: '07 中秋月夜檔',
    name: '滿月星河 · 金桂玉兔',
    occasion: '中秋團圓抽 · 秋夜賞月 · 滿月特企',
    previewSwatches: ['#f59e0b', '#162d59', '#fef3c7'],
    stage: {
      bgTop: '#132a54',
      bgMid: '#09152e',
      bgBot: '#0f2042',
      spotPrimary: 'rgba(251, 191, 36, 0.3)',
      spotSecondary: 'rgba(96, 165, 250, 0.2)',
      headerBg: 'linear-gradient(180deg, #12264a 0%, #09152b 100%)',
      headerBorder: '#a17424',
      switcherBarBg: '#0c1c38',
      lobbyOverlayBg: 'rgba(8, 20, 44, 0.92)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #162e59 0%, #0e1e3d 50%, #0a162e 100%)',
      borderColor: '#c99636',
      headerBarBg: 'linear-gradient(180deg, #1d3b70 0%, #12264a 100%)',
      screenBg: 'linear-gradient(180deg, #060f21 0%, #0b1833 50%, #050c1c 100%)',
      cornerStyle: 'cloud-inlay',
      cornerColor: '#fcd34d',
    },
    accent: {
      hi: '#fcd34d',
      main: '#e59400',
      lo: '#a15c04',
      ledge: '#4d2702',
      glow: 'rgba(251, 191, 36, 0.5)',
      badgeText: '#fde68a',
      hoverText: '#fef3c7',
    },
    button: {
      gradient: 'linear-gradient(180deg, #ffe07d 0%, #eba015 50%, #b46909 100%)',
      ledge: '#572f03',
      glow: 'rgba(251, 191, 36, 0.55)',
      textColor: '#0d1b36',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 78% 66% at 50% 24%, rgba(253, 224, 71, 0.3) 0%, rgba(59, 130, 246, 0.22) 48%, rgba(8, 20, 44, 0.94) 80%), linear-gradient(180deg, #08152e 0%, #0e2247 72%, #152f5e 100%)',
      wellGlowPrimary: 'rgba(253, 224, 71, 0.52)',
      wellGlowSecondary: 'rgba(96, 165, 250, 0.28)',
      bottomBeam: 'rgba(253, 224, 71, 0.6)',
      redlineTick: '#fde047',
      bezelOuterStops: ['#fef3c7', '#d99b26', '#1e3a8a', '#2563eb', '#fde68a'],
      bezelDishStops: ['#091630', '#122954', '#1d3e78'],
      flangeStops: ['#fef9c3', '#f59e0b', '#92400e'],
      bobbinStops: ['#ffffff', '#fde68a', '#d97706', '#451a03'],
      shiftLeds: ['#fef08a', '#fb923c', '#ffffff'],
      caliperLeft: '#fde68a',
      caliperRight: '#b46909',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(37,99,235,0.28) 46%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #fffbeb 0%, #f59e0b 36%, #1d4ed8 70%, #fde68a 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(251,191,36,0.28) 0%, rgba(59,130,246,0.2) 48%, transparent 76%), linear-gradient(175deg, #162e59 0%, #0c1b38 52%, #071024 100%)',
      confettiStandard: ['#fde047', '#fef3c7', '#60a5fa', '#f59e0b'],
      confettiJackpot: ['#fde047', '#fffbeb', '#f59e0b', '#93c5fd', '#fb923c'],
    },
    copy: {
      headerTagline: 'RIDERSITY // MID-AUTUMN MOONLIGHT · 花好月圓桂月賞',
      lobbyGhost: 'MOONLIGHT',
      lobbyBadge: '花好月圓 // 中秋團圓賞',
      stageGhost: 'FULL MOON',
      ribbonSuffix: '桂月團圓賞',
      wheelHudLeft: ['ASTROLABE // 滿月星盤', 'BLOSSOM // 金桂飄香'],
      wheelHudRight: ['JADE RABBIT // 玉兔', '花好月圓'],
      tickerBadge: '月夜金榜',
      tickerTitle: '中秋團圓得獎動態',
      tickerEmptyTitle: '中秋滿月好禮獎池',
      tickerLiveLabel: '桂月開獎',
      spinLeftDeco: '金桂 // 滿月',
      spinVerb: '賞月抽',
      spinLabel: '點擊轉動月華星盤',
      spinRightDeco: '團圓',
      modalRewardKicker: '/// 花好月圓 · 中秋佳節喜獲好禮 ///',
      modalJackpotKicker: '/// 皓月當空 · 狂賀中秋頭獎降臨 ///',
      modalVoucherLabel: 'MOONLIGHT GIFT · 門市現場即刻兌禮',
    },
    recommendedSlices: [
      { bg: '#e59400', text: '#0b1730' },
      { bg: '#fff8dc', text: '#0f2347' },
      { bg: '#152c59', text: '#fde68a' },
      { bg: '#fbbf24', text: '#0b1730' },
      { bg: '#1e3f7a', text: '#ffffff' },
      { bg: '#b45309', text: '#fffbeb' },
    ],
  },

  'valentine-rose': {
    id: 'valentine-rose',
    badge: '08 情人節限定',
    name: '絲絨玫瑰 · 高訂珠寶',
    occasion: '西洋／七夕情人節 · 雙載情侶帽檔',
    previewSwatches: ['#e11d48', '#fbcfe8', '#e2b1a0'],
    stage: {
      bgTop: '#471029',
      bgMid: '#240714',
      bgBot: '#330b1d',
      spotPrimary: 'rgba(251, 113, 133, 0.3)',
      spotSecondary: 'rgba(249, 168, 212, 0.2)',
      headerBg: 'linear-gradient(180deg, #3b0e22 0%, #210612 100%)',
      headerBorder: '#b87684',
      switcherBarBg: '#2b0918',
      lobbyOverlayBg: 'rgba(33, 6, 18, 0.92)',
    },
    panel: {
      bgGradient: 'linear-gradient(180deg, #451229 0%, #2b0a19 50%, #1f0612 100%)',
      borderColor: '#d48c9a',
      headerBarBg: 'linear-gradient(180deg, #591835 0%, #380e21 100%)',
      screenBg: 'linear-gradient(180deg, #17040d 0%, #240815 50%, #12030a 100%)',
      cornerStyle: 'rose-filigree',
      cornerColor: '#fecdd3',
    },
    accent: {
      hi: '#fda4af',
      main: '#e11d48',
      lo: '#9f1239',
      ledge: '#4c0519',
      glow: 'rgba(244, 63, 94, 0.52)',
      badgeText: '#fecdd3',
      hoverText: '#fff1f2',
    },
    button: {
      gradient: 'linear-gradient(180deg, #fb7185 0%, #e11d48 52%, #9f1239 100%)',
      ledge: '#4c0519',
      glow: 'rgba(244, 63, 94, 0.55)',
      textColor: '#ffffff',
    },
    wheel: {
      wellBg:
        'radial-gradient(ellipse 76% 65% at 50% 25%, rgba(251, 113, 133, 0.3) 0%, rgba(244, 114, 182, 0.2) 48%, rgba(30, 6, 17, 0.94) 80%), linear-gradient(180deg, #1f0511 0%, #300a1c 72%, #400e25 100%)',
      wellGlowPrimary: 'rgba(251, 113, 133, 0.5)',
      wellGlowSecondary: 'rgba(251, 207, 232, 0.3)',
      bottomBeam: 'rgba(253, 164, 175, 0.62)',
      redlineTick: '#fda4af',
      bezelOuterStops: ['#fff1f2', '#e8b4b8', '#881337', '#be185d', '#ffe4e6'],
      bezelDishStops: ['#2b0716', '#4c0d26', '#701337'],
      flangeStops: ['#ffe4e6', '#fb7185', '#9f1239'],
      bobbinStops: ['#ffffff', '#fecdd3', '#e11d48', '#4c0519'],
      shiftLeds: ['#fecdd3', '#fb7185', '#ffffff'],
      caliperLeft: '#fecdd3',
      caliperRight: '#be123c',
    },
    modal: {
      standardAura:
        'radial-gradient(circle, rgba(244,63,94,0.44) 0%, rgba(251,207,232,0.25) 46%, transparent 74%)',
      standardRim:
        'linear-gradient(145deg, #fff1f2 0%, #f43f5e 36%, #9f1239 70%, #fbcfe8 100%)',
      cardSurface:
        'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(251,113,133,0.28) 0%, rgba(251,207,232,0.16) 46%, transparent 76%), linear-gradient(175deg, #451228 0%, #260916 52%, #17040c 100%)',
      confettiStandard: ['#fb7185', '#ffe4e6', '#e11d48', '#ffffff'],
      confettiJackpot: ['#fde68a', '#fb7185', '#ffe4e6', '#e11d48', '#ffffff'],
    },
    copy: {
      headerTagline: 'RIDERSITY // VALENTINE ROMANCE · 情人節甜蜜限定',
      lobbyGhost: 'ROMANCE',
      lobbyBadge: 'SWEET EDITION // 情人節限定',
      stageGhost: 'SWEET LOVE',
      ribbonSuffix: 'ROMANCE GIFT',
      wheelHudLeft: ['JOAILLERIE // 18K-ROSE', 'HEART // RUBY CUT'],
      wheelHudRight: ['CUPID // LOCKED', 'SWEET ROMANCE'],
      tickerBadge: '心動喜訊',
      tickerTitle: '情人節甜蜜得獎榜',
      tickerEmptyTitle: '情人節心動獻禮獎池',
      tickerLiveLabel: 'SWEET LIVE',
      spinLeftDeco: 'CUPID // ARROW',
      spinVerb: 'LOVE',
      spinLabel: '點擊開啟心動獻禮',
      spinRightDeco: '/// 520',
      modalRewardKicker: '/// SWEET ROMANCE · 心動好禮甜蜜降臨 ///',
      modalJackpotKicker: '/// CROWN OF LOVE · 狂賀情人節頭獎降臨 ///',
      modalVoucherLabel: 'ROMANCE GIFT · 門市現場甜蜜兌換',
    },
    recommendedSlices: [
      { bg: '#e11d48', text: '#ffffff' },
      { bg: '#fff1f2', text: '#4c0519' },
      { bg: '#881337', text: '#ffe4e6' },
      { bg: '#f9a8d4', text: '#3b0718' },
      { bg: '#3b0a1e', text: '#fecdd3' },
      { bg: '#e8b4a6', text: '#2e0815' },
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
