'use client';

import type { UserRole } from '@danang/shared';
import { AlertCircle, CheckCircle2, KeyRound, Shield, UserPlus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { RoleBadge } from '@/components/ui/StatusBadge';
import type { SafeUserRecord } from '@/lib/services/users';

interface UsersClientProps {
  initialUsers: SafeUserRecord[];
  currentUserId: string;
}

export function UsersClient({ initialUsers, currentUserId }: UsersClientProps) {
  const [users, setUsers] = useState(initialUsers);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('EDITOR');
  const [creating, setCreating] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<SafeUserRecord | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function reloadUsers() {
    const res = await fetch('/api/users');
    if (res.ok) {
      const data = (await res.json()) as { users?: SafeUserRecord[] };
      if (data.users) setUsers(data.users);
    }
  }

  async function handleCreateUser(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setCreating(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Không thể tạo tài khoản.');
        return;
      }
      setName('');
      setEmail('');
      setPassword('');
      setRole('EDITOR');
      setSuccess('Đã tạo tài khoản người dùng mới.');
      await reloadUsers();
    } catch {
      setError('Lỗi kết nối khi tạo tài khoản.');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateUser(
    target: SafeUserRecord,
    patch: { role?: UserRole; isActive?: boolean; newPassword?: string },
  ) {
    setUpdatingId(target.id);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/users/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Không thể cập nhật người dùng.');
        return;
      }
      setSuccess(
        patch.newPassword
          ? `Đã đặt lại mật khẩu cho ${target.email}. Các phiên đăng nhập cũ của tài khoản này đã bị thu hồi.`
          : `Đã cập nhật tài khoản ${target.email}.`,
      );
      if (patch.newPassword) {
        setResetTarget(null);
        setNewPassword('');
      }
      await reloadUsers();
    } catch {
      setError('Lỗi kết nối khi cập nhật người dùng.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-cms-ink">Người dùng</h1>
        <p className="mt-0.5 text-xs text-cms-muted">
          Tạo tài khoản cho đội ngũ biên tập, phân quyền ADMIN / EDITOR và đặt lại mật khẩu.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-cms-danger-soft px-3.5 py-2.5 text-xs text-cms-danger"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-cms-success-soft px-3.5 py-2.5 text-xs text-cms-success"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Create User Form */}
        <form
          onSubmit={handleCreateUser}
          className="space-y-3.5 rounded-lg border border-cms-border bg-cms-surface p-4 lg:col-span-4 lg:self-start"
        >
          <div className="flex items-center gap-2 border-b border-cms-border pb-2.5">
            <UserPlus className="h-3.5 w-3.5 text-cms-accent" aria-hidden="true" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cms-muted">
              Tạo tài khoản mới
            </h2>
          </div>

          <div>
            <label htmlFor="new-user-name" className="block text-xs font-medium text-cms-ink">
              Họ và tên <span className="text-cms-danger">*</span>
            </label>
            <input
              id="new-user-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nguyễn Minh Anh"
              className="mt-1 w-full rounded-md border border-cms-border px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
            />
          </div>

          <div>
            <label htmlFor="new-user-email" className="block text-xs font-medium text-cms-ink">
              Email đăng nhập <span className="text-cms-danger">*</span>
            </label>
            <input
              id="new-user-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="editor@dananghomestay.vn"
              className="mt-1 w-full rounded-md border border-cms-border px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
            />
          </div>

          <div>
            <label htmlFor="new-user-password" className="block text-xs font-medium text-cms-ink">
              Mật khẩu ban đầu (≥ 8 ký tự) <span className="text-cms-danger">*</span>
            </label>
            <input
              id="new-user-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className="mt-1 w-full rounded-md border border-cms-border px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
            />
          </div>

          <div>
            <label htmlFor="new-user-role" className="block text-xs font-medium text-cms-ink">
              Vai trò
            </label>
            <select
              id="new-user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-md border border-cms-border px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
            >
              <option value="EDITOR">Biên tập viên (EDITOR)</option>
              <option value="ADMIN">Quản trị viên (ADMIN)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={creating || !name.trim() || !email.trim() || password.length < 8}
            className="w-full rounded-md bg-cms-primary px-3.5 py-2 text-xs font-medium text-white hover:bg-cms-primary-hover disabled:opacity-50"
          >
            {creating ? 'Đang tạo...' : 'Tạo tài khoản'}
          </button>
        </form>

        {/* Users List */}
        <div className="overflow-hidden rounded-lg border border-cms-border bg-cms-surface lg:col-span-8">
          <div className="divide-y divide-cms-border">
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              const busy = updatingId === u.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-2.5 px-4 py-3 transition hover:bg-cms-surface-hover/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-semibold text-cms-ink">{u.name}</p>
                      {isSelf ? (
                        <span className="rounded bg-cms-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-cms-accent">
                          Bạn
                        </span>
                      ) : null}
                      <RoleBadge role={u.role} />
                      {!u.isActive ? (
                        <span className="rounded-md bg-cms-danger-soft px-1.5 py-0.5 text-[11px] font-medium text-cms-danger">
                          Đã khóa
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 tabular-nums text-xs text-cms-muted">
                      {u.email} · {u.postCount} bài viết
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Đổi vai trò của ${u.name}`}
                      value={u.role}
                      disabled={busy}
                      onChange={(e) =>
                        void handleUpdateUser(u, { role: e.target.value as UserRole })
                      }
                      className="h-7 rounded-md border border-cms-border bg-cms-surface px-2 text-xs font-medium text-cms-ink focus:border-cms-accent focus:outline-none"
                    >
                      <option value="EDITOR">EDITOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setResetTarget(u);
                        setNewPassword('');
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-cms-border px-2.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
                    >
                      <KeyRound className="h-3 w-3 text-cms-muted" aria-hidden="true" />
                      <span>Đổi MK</span>
                    </button>

                    {!isSelf ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleUpdateUser(u, { isActive: !u.isActive })}
                        className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs font-medium ${
                          u.isActive
                            ? 'border-red-200 text-cms-danger hover:bg-cms-danger-soft'
                            : 'border-emerald-200 text-cms-success hover:bg-cms-success-soft'
                        }`}
                      >
                        <Shield className="h-3 w-3" aria-hidden="true" />
                        <span>{u.isActive ? 'Khóa' : 'Mở khóa'}</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reset Password Modal */}
      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-pwd-title"
        >
          <div className="w-full max-w-md rounded-lg border border-cms-border bg-cms-surface p-5 shadow-[var(--cms-shadow-md)]">
            <div className="flex items-center justify-between">
              <h2 id="reset-pwd-title" className="text-sm font-semibold text-cms-ink">
                Đặt lại mật khẩu
              </h2>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label="Đóng"
                className="rounded-md p-1 text-cms-soft hover:bg-cms-surface-hover"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-cms-muted">
              Tài khoản: <strong className="text-cms-ink">{resetTarget.email}</strong>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleUpdateUser(resetTarget, { newPassword });
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-reset-password"
                  className="block text-xs font-medium text-cms-ink"
                >
                  Mật khẩu mới (tối thiểu 8 ký tự)
                </label>
                <input
                  id="admin-reset-password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-cms-border px-3 py-1.5 text-xs focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-md border border-cms-border px-3.5 py-1.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={updatingId !== null || newPassword.length < 8}
                  className="rounded-md bg-cms-primary px-3.5 py-1.5 text-xs font-medium text-white hover:bg-cms-primary-hover disabled:opacity-50"
                >
                  {updatingId ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
