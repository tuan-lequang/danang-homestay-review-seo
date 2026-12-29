import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Review Homestay Đà Nẵng',
  description: 'Cẩm nang đánh giá homestay Đà Nẵng theo khu vực, giá cả và nhu cầu lưu trú.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="vi">
      <body className="antialiased">{children}</body>
    </html>
  );
}
