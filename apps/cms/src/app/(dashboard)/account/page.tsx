import type { Metadata } from 'next';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { requirePageSession } from '@/lib/auth/guards';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tài khoản & Mật khẩu',
};

export default async function AccountPage() {
  const user = await requirePageSession('/account');

  return <ChangePasswordForm user={user} />;
}
