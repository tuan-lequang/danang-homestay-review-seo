'use client';

import type { PostStatus, UserRole } from '@danang/shared';

const POST_STATUS_STYLES: Record<
  PostStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  PUBLISHED: {
    label: 'Đã xuất bản',
    dotClass: 'bg-cms-success-dot',
    textClass: 'text-cms-ink',
  },
  DRAFT: {
    label: 'Bản nháp',
    dotClass: 'bg-cms-warning-dot',
    textClass: 'text-cms-warning',
  },
  ARCHIVED: {
    label: 'Lưu trữ',
    dotClass: 'bg-zinc-400',
    textClass: 'text-cms-muted',
  },
};

export function PostStatusBadge({ status }: { status: PostStatus }) {
  const style = POST_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${style.textClass}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dotClass}`}
        aria-hidden="true"
      />
      <span>{style.label}</span>
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const isAdmin = role === 'ADMIN';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        isAdmin
          ? 'border-cms-accent-border bg-cms-accent-soft text-cms-accent'
          : 'border-cms-border bg-cms-surface-subtle text-cms-muted'
      }`}
    >
      {isAdmin ? 'ADMIN' : 'EDITOR'}
    </span>
  );
}
