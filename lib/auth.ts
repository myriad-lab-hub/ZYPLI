import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import type { Sql } from 'postgres'
import { UserError } from './validate.ts'

export type User = { id: number; username: string }

export const SESSION_SECONDS = 60 * 60 * 24 * 30
const PAIR_LIMIT = 10 // failed sign-ins per 15 minutes for one username from one address
const IP_LIMIT = 30 // and for one address across all usernames

const LETTERS = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ'
export const generatePassword = () => Array.from({ length: 16 }, () => LETTERS[randomInt(LETTERS.length)]).join('')

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key))
  })

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString('base64')}:${(await derive(password, salt)).toString('base64')}`
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':').map((part) => Buffer.from(part, 'base64'))
  return timingSafeEqual(await derive(password, salt), hash)
}

// Checked when the username is unknown, so timing doesn't reveal which names exist.
const decoy = hashPassword(randomBytes(16).toString('hex'))

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')
const cleanName = (name: string) => name.trim().toLowerCase()

export async function addUser(sql: Sql, name: string) {
  const username = cleanName(name)
  if (!/^[a-z0-9_.-]{2,32}$/.test(username)) throw new UserError('Username must be 2–32 letters, numbers, ".", "-" or "_".')
  const password = generatePassword()
  const rows = await sql`
    insert into users (username, password_hash) values (${username}, ${await hashPassword(password)})
    on conflict (username) do nothing returning id`
  if (!rows.length) throw new UserError(`${username} already exists.`)
  return { username, password }
}

export async function resetPassword(sql: Sql, name: string) {
  const username = cleanName(name)
  const password = generatePassword()
  const [user] = await sql`
    update users set password_hash = ${await hashPassword(password)} where username = ${username} returning id`
  if (!user) throw new UserError(`No user called ${username}.`)
  await sql`delete from sessions where user_id = ${user.id}`
  await sql`delete from login_attempts where username = ${username}`
  return { username, password }
}

/** Their links are left in place and keep redirecting; their sessions go with them. */
export async function removeUser(sql: Sql, name: string) {
  const username = cleanName(name)
  const rows = await sql`delete from users where username = ${username} returning id`
  if (!rows.length) throw new UserError(`No user called ${username}.`)
  return username
}

export async function listUsers(sql: Sql): Promise<string[]> {
  return (await sql<User[]>`select username from users order by username`).map((user) => user.username)
}

/** Returns a new session token. */
export async function signIn(sql: Sql, name: string, password: string, ip: string) {
  const username = cleanName(name).slice(0, 32)
  await sql`delete from login_attempts where at < now() - interval '15 minutes'`
  // Recorded before checking, so parallel guesses can't all slip under the limit.
  await sql`insert into login_attempts (username, ip) values (${username}, ${ip})`
  const [count] = await sql`
    select count(*)::int as address, count(*) filter (where username = ${username})::int as pair
    from login_attempts where ip = ${ip}`
  if (count.pair > PAIR_LIMIT || count.address > IP_LIMIT) {
    throw new UserError('Too many attempts. Try again in 15 minutes.')
  }

  const [user] = await sql`select id, password_hash from users where username = ${username}`
  const matches = await verifyPassword(password, user?.password_hash ?? (await decoy))
  if (!user || !matches) throw new UserError('Wrong username or password.')

  await sql`delete from login_attempts where ip = ${ip} and username = ${username}`
  await sql`delete from sessions where expires_at < now()`
  const token = randomBytes(32).toString('base64url')
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${sha256(token)}, ${user.id}, now() + ${SESSION_SECONDS} * interval '1 second')`
  return token
}

export async function sessionUser(sql: Sql, token: string): Promise<User | null> {
  const [user] = await sql<User[]>`
    select users.id, users.username from sessions join users on users.id = sessions.user_id
    where token_hash = ${sha256(token)} and expires_at > now()`
  return user ?? null
}

export async function signOut(sql: Sql, token: string) {
  await sql`delete from sessions where token_hash = ${sha256(token)}`
}
