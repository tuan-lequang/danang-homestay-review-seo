'use client';

import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

interface LoginFormProps {
  nextPath?: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, next: nextPath }),
      });

      const payload = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setError(payload.error || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
        setSubmitting(false);
        return;
      }

      router.push(payload.redirectTo || '/posts');
      router.refresh();
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cms-sidebar px-4 py-12">
      <div className="w-full max-w-[400px] rounded-lg border border-cms-border bg-cms-surface p-6 shadow-[var(--cms-shadow-sm)] sm:p-7">
        <div className="border-b border-cms-border pb-5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-cms-ink">
              Đà Nẵng Homestay
            </span>
            <span className="rounded border border-cms-border bg-cms-sidebar px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cms-muted">
              CMS
            </span>
          </div>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-cms-ink">
            Đăng nhập quản trị
          </h1>
          <p className="mt-1 text-balance text-xs leading-relaxed text-cms-muted">
            Hệ thống quản trị bài viết &amp; SEO — Review Homestay Đà Nẵng
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-cms-danger-soft px-3 py-2.5 text-xs text-cms-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-cms-ink">
              Email tài khoản
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cms-soft"
                aria-hidden="true"
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@dananghomestay.vn"
                className="h-10 w-full rounded-md border border-cms-border bg-cms-surface pl-9 pr-3 text-sm text-cms-ink placeholder:text-cms-soft focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-cms-ink">
              Mật khẩu
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cms-soft"
                aria-hidden="true"
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="h-10 w-full rounded-md border border-cms-border bg-cms-surface pl-9 pr-11 text-sm text-cms-ink placeholder:text-cms-soft focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-cms-soft transition hover:text-cms-ink focus-visible:outline-2 focus-visible:outline-cms-accent"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !email.trim() || !password}
            className="mt-1 flex h-10 w-full items-center justify-center rounded-md bg-cms-primary px-4 text-sm font-medium text-white transition hover:bg-cms-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] text-cms-soft">
          Dành riêng cho đội ngũ biên tập &amp; quản trị nội dung.
        </p>
      </div>
    </div>
  );
}
