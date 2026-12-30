import { requireApiSession } from '@/lib/auth/guards';
import { jsonOk } from '@/lib/http';

export async function GET() {
  const auth = await requireApiSession();
  if (!auth.ok) {
    return auth.response;
  }
  return jsonOk({ user: auth.user });
}
