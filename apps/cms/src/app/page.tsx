import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function CmsHomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/posts');
  }
  redirect('/login');
}
