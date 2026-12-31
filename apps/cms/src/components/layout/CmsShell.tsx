'use client';

import {
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import type { SessionUser } from '@/lib/auth/guards';

interface CmsShellProps {
  user: SessionUser;
  blogUrl: string;
  children: ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof FileText;
  adminOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: '/posts', label: 'Bài viết', icon: FileText },
  { href: '/taxonomies', label: 'Danh mục & Tags', icon: FolderTree },
  { href: '/media', label: 'Thư viện ảnh', icon: ImageIcon },
  { href: '/users', label: 'Người dùng', icon: Users, adminOnly: true },
  { href: '/account', label: 'Đổi mật khẩu', icon: KeyRound },
];

export function CmsShell({ user, blogUrl, children }: CmsShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'ADMIN');

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-cms-sidebar">
      <div>
        {/* Minimal Brand Header */}
        <div className="flex items-center justify-between border-b border-cms-border px-4 py-3.5">
          <Link
            href="/posts"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-accent"
          >
            <span className="truncate text-[13px] font-semibold tracking-tight text-cms-ink">
              Đà Nẵng Homestay
            </span>
            <span className="shrink-0 rounded border border-cms-border bg-cms-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cms-muted">
              CMS
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu điều hướng"
            className="rounded-md p-1 text-cms-muted hover:bg-cms-surface-hover hover:text-cms-ink lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Điều hướng quản trị" className="space-y-0.5 p-2.5">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cms-accent ${
                  active
                    ? 'bg-cms-surface-hover font-semibold text-cms-ink'
                    : 'font-medium text-cms-muted hover:bg-cms-surface-hover/70 hover:text-cms-ink'
                }`}
              >
                {active ? (
                  <span
                    className="absolute inset-y-1.5 left-0 w-0.5 rounded-r bg-cms-accent"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-cms-accent' : 'text-cms-soft'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Compact Flat Account Footer */}
      <div className="border-t border-cms-border px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-cms-ink" title={user.email}>
            {user.name}
          </p>
          <span className="shrink-0 rounded bg-cms-surface-hover px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cms-muted">
            {user.role}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-cms-soft">{user.email}</p>

        <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-cms-border pt-2.5">
          <a
            href={blogUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-cms-muted transition hover:bg-cms-surface-hover hover:text-cms-ink"
          >
            <span>Xem Blog</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-cms-muted transition hover:bg-cms-danger-soft hover:text-cms-danger disabled:opacity-60"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            <span>{loggingOut ? 'Đang thoát...' : 'Đăng xuất'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cms-bg lg:flex">
      {/* Compact Desktop Sidebar (216px) */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[216px] lg:shrink-0 lg:border-r lg:border-cms-border">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/35"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[248px] max-w-[85vw] border-r border-cms-border shadow-lg">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cms-border bg-cms-surface/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="rounded-md border border-cms-border p-1.5 text-cms-ink hover:bg-cms-surface-hover"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold tracking-tight text-cms-ink">
              Đà Nẵng Homestay
            </span>
            <span className="rounded border border-cms-border bg-cms-sidebar px-1.5 py-0.5 text-[10px] font-semibold uppercase text-cms-muted">
              CMS
            </span>
          </div>
          <span className="rounded bg-cms-surface-hover px-2 py-0.5 text-[11px] font-semibold text-cms-muted">
            {user.role}
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-6 lg:px-7">
          {children}
        </main>
      </div>
    </div>
  );
}
