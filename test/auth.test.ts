import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import postgres from 'postgres'
import { addUser, listUsers, removeUser, resetPassword, sessionUser, signIn, signOut } from '../lib/auth.ts'
import { createLink, findUrl, listLinks } from '../lib/links.ts'

// Needs a throwaway database: it drops every table.
const sql = postgres(process.env.TEST_DATABASE_URL!, { onnotice: () => {} })

before(async () => {
  await sql`drop table if exists links, sessions, login_attempts, users`
  await sql.unsafe(readFileSync('schema.sql', 'utf8'))
})
after(() => sql.end())

test('stores a hash, never the password', async () => {
  const { password } = await addUser(sql, 'Alice')
  const [row] = await sql`select username, password_hash from users`
  assert.equal(row.username, 'alice')
  assert.ok(!row.password_hash.includes(password))
  await assert.rejects(addUser(sql, 'alice'), /already exists/)
})

test('signs in and out', async () => {
  const { password } = await addUser(sql, 'bob')
  await assert.rejects(signIn(sql, 'bob', 'nope', '1'), /Wrong username or password/)
  await assert.rejects(signIn(sql, 'nobody', password, '1'), /Wrong username or password/)
  const token = await signIn(sql, 'BOB', password, '1')
  assert.equal((await sessionUser(sql, token))?.username, 'bob')
  assert.equal(await sessionUser(sql, 'made-up'), null)
  await signOut(sql, token)
  assert.equal(await sessionUser(sql, token), null)
})

test('a reset replaces the password and ends sessions', async () => {
  const old = await addUser(sql, 'carol')
  const token = await signIn(sql, 'carol', old.password, '2')
  const next = await resetPassword(sql, 'carol')
  assert.equal(await sessionUser(sql, token), null)
  await assert.rejects(signIn(sql, 'carol', old.password, '2'))
  await signIn(sql, 'carol', next.password, '2')
})

test('removing a user ends access but keeps their links; a new namesake gets none', async () => {
  const first = await addUser(sql, 'dave')
  const token = await signIn(sql, 'dave', first.password, '3')
  const { id } = (await sessionUser(sql, token))!
  const code = await createLink(sql, String(id), '3', { url: 'example.com', alias: '' }, 'z.test')
  await removeUser(sql, 'dave')
  assert.equal(await sessionUser(sql, token), null)
  assert.equal(await findUrl(sql, code), 'https://example.com/')
  assert.ok(!(await listUsers(sql)).includes('dave'))
  const again = await addUser(sql, 'dave')
  const user = (await sessionUser(sql, await signIn(sql, 'dave', again.password, '3')))!
  assert.deepEqual(await listLinks(sql, String(user.id)), [])
})

test('throttles guessing, even in parallel, without locking out other addresses', async () => {
  const { password } = await addUser(sql, 'erin')
  const results = await Promise.allSettled(Array.from({ length: 25 }, () => signIn(sql, 'erin', 'guess', '4')))
  const checked = results.filter((r) => r.status === 'rejected' && /Wrong/.test(r.reason.message))
  assert.ok(checked.length <= 10, `${checked.length} guesses were checked`)
  await assert.rejects(signIn(sql, 'erin', password, '4'), /Too many/)
  await signIn(sql, 'erin', password, '5')
})
