'use client';

import type { PostStatus, UserRole } from '@danang/shared';

const POST_STATUS_STYLES: Record<PostStatus, { label: string; className: string }> = {
  PUBLISHED: {
    label: 'Đã xuất bản',
    className: 'bg-cms-success-soft text-cms-success border-emerald-200',
  },
  DRAFT: {
    label: 'Bản nháp',
    className: 'bg-cms-warning-soft text-cms-warning border-amber-200',
  },
  ARCHIVED: {
    label: 'Lưu trữ',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function PostStatusBadge({ status }: { status: PostStatus }) {
  const style = POST_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const isAdmin = role === 'ADMIN';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isAdmin
          ? 'border-cms-brand-border bg-cms-brand-soft text-cms-brand'
          : 'border-cms-border bg-cms-surface-subtle text-cms-muted'
      }`}
    >
      {isAdmin ? 'Quản trị viên (ADMIN)' : 'Biên tập viên (EDITOR)'}
    </span>
  );
}
