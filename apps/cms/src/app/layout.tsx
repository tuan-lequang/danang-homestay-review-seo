import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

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
    <html lang="vi">
      <body className="min-h-screen bg-cms-bg text-cms-ink antialiased">{children}</body>
    </html>
  );
}
