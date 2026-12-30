'use client';

import {
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Menu,
  Palmtree,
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
    <div className="flex h-full flex-col justify-between bg-cms-surface">
      <div>
        <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
          <Link
            href="/posts"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-cms-brand"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cms-brand text-white shadow-sm">
              <Palmtree className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-cms-ink">Đà Nẵng Homestay</p>
              <p className="text-xs text-cms-muted">Admin CMS</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu điều hướng"
            className="rounded-lg p-1.5 text-cms-muted hover:bg-cms-surface-subtle lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Điều hướng quản trị" className="space-y-1 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-cms-brand ${
                  active
                    ? 'bg-cms-brand-soft text-cms-brand'
                    : 'text-cms-muted hover:bg-cms-surface-subtle hover:text-cms-ink'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-cms-border p-4">
        <a
          href={blogUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-xl border border-cms-border bg-cms-surface-subtle px-3.5 py-2.5 text-xs font-medium text-cms-ink transition hover:border-cms-brand hover:text-cms-brand"
        >
          <span>Mở Website Blog</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>

        <div className="rounded-xl border border-cms-border bg-cms-bg p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-cms-ink">{user.name}</p>
              <p className="truncate text-xs text-cms-muted">{user.email}</p>
            </div>
            <span className="shrink-0 rounded-md bg-cms-surface px-2 py-0.5 text-[11px] font-semibold text-cms-brand ring-1 ring-cms-brand-border">
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-cms-border bg-cms-surface px-3 py-1.5 text-xs font-medium text-cms-muted transition hover:border-red-200 hover:bg-cms-danger-soft hover:text-cms-danger disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cms-bg lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-cms-border">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] border-r border-cms-border shadow-xl">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cms-border bg-cms-surface/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="rounded-lg border border-cms-border p-2 text-cms-ink hover:bg-cms-surface-subtle"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-sm font-bold text-cms-ink">Đà Nẵng Homestay CMS</span>
          </div>
          <span className="rounded-full bg-cms-brand-soft px-2.5 py-0.5 text-xs font-semibold text-cms-brand">
            {user.role}
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
