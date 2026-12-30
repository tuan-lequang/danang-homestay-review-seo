import type { Metadata } from 'next';
import { MediaLibraryClient } from '@/components/media/MediaLibraryClient';
import { requirePageSession } from '@/lib/auth/guards';
import { listCmsMedia } from '@/lib/services/media';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Thư viện ảnh',
};

export default async function MediaPage() {
  const user = await requirePageSession('/media');
  const initialData = await listCmsMedia({ page: 1, pageSize: 36 });

  return <MediaLibraryClient initialData={initialData} userRole={user.role} />;
}
