import { db } from '@/lib/db'
import { findUrl } from '@/lib/links'

export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const url = await findUrl(db(), (await params).code)
  if (!url) return new Response('This short link does not exist or was deleted.', { status: 404 })
  // 302 so an edited or deleted link takes effect at once
  return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'no-store' } })
}
