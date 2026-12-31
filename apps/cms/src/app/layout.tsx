import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Admin CMS — Review Homestay Đà Nẵng',
    template: '%s | Admin CMS',
  },
  description: 'Hệ thống quản trị nội dung và SEO cho website Review Homestay Đà Nẵng.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="min-h-screen bg-cms-bg text-cms-ink antialiased">{children}</body>
    </html>
  );
}
