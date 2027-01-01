import postgres, { type Sql } from 'postgres'

const globalForDb = globalThis as unknown as { sql?: Sql }

export function db(): Sql {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
  // prepare: false keeps Neon's pooled connection string working
  return (globalForDb.sql ??= postgres(process.env.DATABASE_URL, { prepare: false }))
}
