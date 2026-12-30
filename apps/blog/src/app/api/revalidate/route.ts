import { revalidatePayloadSchema } from '@danang/shared';
import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { buildRevalidatePaths, verifyRevalidateSecret } from '@/lib/revalidate';

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.REVALIDATE_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'Revalidate secret is not configured.' },
      { status: 500 },
    );
  }

  const providedSecret = request.headers.get('x-revalidate-secret');
  if (!verifyRevalidateSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = revalidatePayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid revalidation payload.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const paths = buildRevalidatePaths(parsed.data);
  for (const path of paths) {
    revalidatePath(path);
  }

  return NextResponse.json(
    {
      revalidated: true,
      paths,
      revalidatedAt: new Date().toISOString(),
    },
    { status: 200 },
  );
}
