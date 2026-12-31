'use client';

import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { RoleBadge } from '@/components/ui/StatusBadge';
import type { SessionUser } from '@/lib/auth/guards';

export function ChangePasswordForm({ user }: { user: SessionUser }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Không thể đổi mật khẩu.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(data.message || 'Đổi mật khẩu thành công.');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-cms-ink">Đổi mật khẩu</h1>
        <p className="mt-0.5 text-xs text-cms-muted">
          Cập nhật mật khẩu cá nhân. Các phiên đăng nhập cũ trên thiết bị khác sẽ tự động hết hiệu lực.
        </p>
      </div>

      <div className="rounded-lg border border-cms-border bg-cms-sidebar px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-cms-ink">{user.name}</p>
            <p className="text-xs text-cms-muted">{user.email}</p>
          </div>
          <RoleBadge role={user.role} />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-cms-border bg-cms-surface p-5"
      >
        <div className="flex items-center gap-2 border-b border-cms-border pb-2.5">
          <KeyRound className="h-3.5 w-3.5 text-cms-accent" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cms-muted">
            Mật khẩu mới
          </h2>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-red-200 bg-cms-danger-soft px-3 py-2 text-xs text-cms-danger"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-md border border-emerald-200 bg-cms-success-soft px-3 py-2 text-xs text-cms-success"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="pwd-current" className="block text-xs font-medium text-cms-ink">
            Mật khẩu hiện tại <span className="text-cms-danger">*</span>
          </label>
          <input
            id="pwd-current"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-cms-border px-3 py-2 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
        </div>

        <div>
          <label htmlFor="pwd-new" className="block text-xs font-medium text-cms-ink">
            Mật khẩu mới (tối thiểu 8 ký tự) <span className="text-cms-danger">*</span>
          </label>
          <input
            id="pwd-new"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-cms-border px-3 py-2 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
        </div>

        <div>
          <label htmlFor="pwd-confirm" className="block text-xs font-medium text-cms-ink">
            Nhập lại mật khẩu mới <span className="text-cms-danger">*</span>
          </label>
          <input
            id="pwd-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-cms-border px-3 py-2 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !currentPassword || newPassword.length < 8 || !confirmPassword}
          className="rounded-md bg-cms-primary px-4 py-2 text-xs font-medium text-white hover:bg-cms-primary-hover disabled:opacity-50"
        >
          {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
        </button>
      </form>
    </div>
  );
}
