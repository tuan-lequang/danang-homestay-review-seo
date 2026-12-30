import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Lora } from 'next/font/google';
import type { ReactNode } from 'react';
import { GoogleAnalytics } from '@/components/analytics/google-analytics';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { getNavCategories } from '@/lib/blog-data';
import {
  getGscVerification,
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
} from '@/lib/site-config';
import './globals.css';

const lora = Lora({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  variable: '--font-lora',
  display: 'swap',
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

export function generateMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  const gscVerification = getGscVerification();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: SITE_NAME,
      template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    ...(gscVerification
      ? {
          verification: {
            google: gscVerification,
          },
        }
      : {}),
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      siteName: SITE_NAME,
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const categories = await getNavCategories();

  return (
    <html lang="vi" className={`${lora.variable} ${beVietnamPro.variable}`}>
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-ocean focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Bỏ qua đến nội dung chính
        </a>

        <SiteHeader categories={categories} />
        <main id="main-content" className="min-h-[65vh]">
          {children}
        </main>
        <SiteFooter categories={categories} />

        <GoogleAnalytics />
      </body>
    </html>
  );
}
