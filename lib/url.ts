export function databaseUrl(): string {
  const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (!raw) throw new Error('DATABASE_URL is not set')
  // postgres.js would forward this libpq-only option to the server, which rejects it
  const url = new URL(raw)
  url.searchParams.delete('channel_binding')
  return url.toString()
}
