import postgres, { type Sql } from 'postgres'
import { databaseUrl } from './url.ts'

const globalForDb = globalThis as unknown as { sql?: Sql }

export function db(): Sql {
  // prepare: false keeps Neon's pooled connection string working
  return (globalForDb.sql ??= postgres(databaseUrl(), { prepare: false }))
}
