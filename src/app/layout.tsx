import type { Metadata, Viewport } from 'next';
import {
  Barlow_Condensed,
  Chakra_Petch,
  JetBrains_Mono,
  Noto_Sans_TC,
} from 'next/font/google';
import './globals.css';

const notoSansTc = Noto_Sans_TC({
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
  variable: '--font-noto-sans-tc',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

const chakraPetch = Chakra_Petch({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-chakra-petch',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'RiderSity 騎域 — 門市幸運轉盤',
  description: 'RiderSity 騎域人身部品／安全帽專賣店 門市幸運抽獎轉盤系統',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'RiderSity 轉盤',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#090908',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hant"
      className={`${notoSansTc.variable} ${barlowCondensed.variable} ${chakraPetch.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh antialiased selection:bg-[#e60012] selection:text-white">
        {children}
      </body>
    </html>
  );
}
