import { randomInt } from 'node:crypto'
import type { Sql } from 'postgres'
import { cleanAlias, cleanUrl, UserError } from './validate.ts'

export type Link = { code: string; url: string }

const HOURLY_LIMIT = 30
// No 0/o or 1/l/i, so codes survive being read aloud or retyped.
const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz'
const randomCode = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('')

async function insert(sql: Sql, owner: string, ip: string, url: string, alias: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = alias || randomCode()
    const rows = await sql`
      insert into links (code, owner, url, ip) values (${code}, ${owner}, ${url}, ${ip})
      on conflict (code) do nothing returning code`
    if (rows.length) return code
    if (alias) throw new UserError('That alias is taken.')
  }
  throw new Error('Could not generate a free code')
}

async function checkLimit(sql: Sql, ip: string) {
  const [{ count }] = await sql`
    select count(*)::int as count from links
    where ip = ${ip} and created_at > now() - interval '1 hour'`
  if (count >= HOURLY_LIMIT) throw new UserError('Too many links this hour. Try again later.')
}

export async function createLink(sql: Sql, owner: string, ip: string, input: { url: string; alias: string }, host: string) {
  const url = cleanUrl(input.url, host)
  const alias = input.alias.trim() ? cleanAlias(input.alias) : ''
  await checkLimit(sql, ip)
  return insert(sql, owner, ip, url, alias)
}

export async function updateLink(
  sql: Sql, owner: string, ip: string, code: string, input: { url: string; alias: string }, host: string,
) {
  const url = cleanUrl(input.url, host)
  const alias = input.alias.trim().toLowerCase() === code ? code : cleanAlias(input.alias)
  const missing = new UserError('That link no longer exists.')

  if (alias === code) {
    const rows = await sql`
      update links set url = ${url} where code = ${code} and owner = ${owner} and url is not null returning code`
    if (!rows.length) throw missing
    return code
  }
  await checkLimit(sql, ip) // a rename reserves another code
  return sql.begin(async (tx) => {
    const rows = await tx`
      update links set url = null where code = ${code} and owner = ${owner} and url is not null returning code`
    if (!rows.length) throw missing
    // A taken alias throws here, which rolls back the line above.
    return insert(tx as unknown as Sql, owner, ip, url, alias)
  })
}

export async function deleteLink(sql: Sql, owner: string, code: string) {
  await sql`update links set url = null where code = ${code} and owner = ${owner}`
}

export async function listLinks(sql: Sql, owner: string): Promise<Link[]> {
  const rows = await sql<Link[]>`
    select code, url from links where owner = ${owner} and url is not null order by created_at desc`
  return [...rows]
}

export async function findUrl(sql: Sql, code: string): Promise<string | null> {
  const [row] = await sql<{ url: string | null }[]>`select url from links where code = ${code.toLowerCase()}`
  return row?.url ?? null
}
