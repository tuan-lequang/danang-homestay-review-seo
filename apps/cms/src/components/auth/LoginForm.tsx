'use client';

import { AlertCircle, Eye, EyeOff, Lock, Mail, Palmtree } from 'lucide-react';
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
    <div className="flex min-h-screen items-center justify-center bg-cms-bg px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-cms-border bg-cms-surface p-7 shadow-[var(--cms-shadow-md)] sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cms-brand text-white shadow-sm">
            <Palmtree className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-cms-ink">
            Đăng nhập Admin CMS
          </h1>
          <p className="mt-1.5 text-balance text-sm text-cms-muted">
            Hệ thống quản trị bài viết &amp; SEO — Review Homestay Đà Nẵng
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-cms-danger-soft px-3.5 py-3 text-sm text-cms-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-cms-ink">
              Email tài khoản
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cms-soft"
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
                className="w-full rounded-xl border border-cms-border bg-cms-surface py-2.5 pl-10 pr-3.5 text-sm text-cms-ink placeholder:text-cms-soft focus:border-cms-brand focus:outline-none focus:ring-2 focus:ring-cms-brand/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-cms-ink">
              Mật khẩu
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cms-soft"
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
                className="w-full rounded-xl border border-cms-border bg-cms-surface py-2.5 pl-10 pr-11 text-sm text-cms-ink placeholder:text-cms-soft focus:border-cms-brand focus:outline-none focus:ring-2 focus:ring-cms-brand/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-cms-soft hover:bg-cms-surface-subtle hover:text-cms-ink"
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
            className="mt-2 flex w-full items-center justify-center rounded-xl bg-cms-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cms-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-brand disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-cms-soft">
          Dành riêng cho đội ngũ biên tập &amp; quản trị nội dung.
        </p>
      </div>
    </div>
  );
}
