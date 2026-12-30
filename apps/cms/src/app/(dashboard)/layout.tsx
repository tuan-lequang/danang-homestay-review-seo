import type { ReactNode } from 'react';
import { CmsShell } from '@/components/layout/CmsShell';
import { requirePageSession } from '@/lib/auth/guards';
import { getBlogUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const user = await requirePageSession('/posts');
  const blogUrl = getBlogUrl();

  return (
    <CmsShell user={user} blogUrl={blogUrl}>
      {children}
    </CmsShell>
  );
}
