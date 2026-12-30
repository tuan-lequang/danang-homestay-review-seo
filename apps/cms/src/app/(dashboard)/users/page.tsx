import type { Metadata } from 'next';
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { UsersClient } from '@/components/users/UsersClient';
import { requirePageAdmin } from '@/lib/auth/guards';
import { listUsersWithStats } from '@/lib/services/users';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản lý người dùng',
};

export default async function UsersPage() {
  const admin = await requirePageAdmin();

  if (!admin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-cms-surface p-8 text-center shadow-[var(--cms-shadow-sm)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cms-danger-soft text-cms-danger">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-cms-ink">Không đủ quyền truy cập</h1>
        <p className="mt-2 text-sm text-cms-muted">
          Chỉ tài khoản <strong>ADMIN</strong> mới được phép quản lý người dùng và phân quyền hệ thống.
        </p>
        <Link
          href="/posts"
          className="mt-5 inline-flex rounded-xl bg-cms-brand px-4 py-2 text-sm font-semibold text-white hover:bg-cms-brand-hover"
        >
          Quay lại danh sách bài viết
        </Link>
      </div>
    );
  }

  const users = await listUsersWithStats();

  return <UsersClient initialUsers={users} currentUserId={admin.id} />;
}
