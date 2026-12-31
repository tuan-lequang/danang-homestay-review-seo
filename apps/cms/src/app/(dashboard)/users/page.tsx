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
      <div className="mx-auto max-w-md rounded-lg border border-red-200 bg-cms-surface p-6 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-cms-danger-soft text-cms-danger">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-3.5 text-base font-semibold text-cms-ink">Không đủ quyền truy cập</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-cms-muted">
          Chỉ tài khoản <strong>ADMIN</strong> mới được phép quản lý người dùng và phân quyền hệ thống.
        </p>
        <Link
          href="/posts"
          className="mt-4 inline-flex rounded-md bg-cms-primary px-3.5 py-2 text-xs font-medium text-white hover:bg-cms-primary-hover"
        >
          Quay lại danh sách bài viết
        </Link>
      </div>
    );
  }

  const users = await listUsersWithStats();

  return <UsersClient initialUsers={users} currentUserId={admin.id} />;
}
