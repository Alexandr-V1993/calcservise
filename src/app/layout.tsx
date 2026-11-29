import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/onest';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { SearchPalette } from '@/components/SearchPalette';
import { Analytics } from '@/components/Analytics';
import { PwaRegister } from '@/components/PwaRegister';
import { SITE } from '@/lib/site';
import { GOOGLE_VERIFICATION, YANDEX_VERIFICATION } from '@/lib/analytics';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  authors: [{ name: SITE.name, url: SITE.url }],
  creator: SITE.name,
  publisher: SITE.name,
  formatDetection: { telephone: false },
  applicationName: SITE.name,
  appleWebApp: { capable: true, title: 'CalcService', statusBarStyle: 'default' },
  verification: { google: GOOGLE_VERIFICATION || undefined, yandex: YANDEX_VERIFICATION || undefined },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf9' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0a09' },
  ],
};

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <meta httpEquiv="content-language" content="ru" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(16,185,129,0.14),transparent)] dark:bg-[radial-gradient(60%_60%_at_50%_0%,rgba(16,185,129,0.10),transparent)]" />
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-clip px-4 py-4 sm:py-10">{children}</main>
        <Footer />
        <SearchPalette />
        <Analytics />
        <PwaRegister />
      </body>
    </html>
  );
}
