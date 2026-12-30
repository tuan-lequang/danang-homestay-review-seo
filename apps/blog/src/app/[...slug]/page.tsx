import { getDb } from '@danang/db';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { hasDatabaseConfig } from '@/lib/blog-data';
import { resolveSafeRedirectTarget } from '@/lib/redirects';

interface CatchAllRedirectPageProps {
  params: Promise<{ slug: string[] }>;
}

export default async function CatchAllRedirectPage({
  params,
}: CatchAllRedirectPageProps) {
  const { slug } = await params;

  if (!hasDatabaseConfig() || slug.length === 0) {
    notFound();
  }

  const candidatePath = `/${slug.join('/')}`;
  const redirectMatch = await resolveSafeRedirectTarget(getDb(), candidatePath);

  if (redirectMatch) {
    if (redirectMatch.statusCode === 302 || redirectMatch.statusCode === 307) {
      redirect(redirectMatch.toPath);
    }
    permanentRedirect(redirectMatch.toPath);
  }

  notFound();
}
