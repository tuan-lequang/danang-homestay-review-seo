import type { Metadata } from 'next';
import { Newsreader, Plus_Jakarta_Sans } from 'next/font/google';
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

const newsreader = Newsreader({
  subsets: ['latin', 'vietnamese'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-plus-jakarta-sans',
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
    <html lang="vi" className={`${newsreader.variable} ${plusJakartaSans.variable}`}>
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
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
