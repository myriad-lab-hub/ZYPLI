import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import postgres from 'postgres'
import { createLink, deleteLink, findUrl, listLinks, updateLink } from '../lib/links.ts'

// Needs a throwaway database: it drops every table.
const sql = postgres(process.env.TEST_DATABASE_URL!, { onnotice: () => {} })
const HOST = 'zypli.test'
const make = (url: string, alias = '', owner = 'a', ip = '1') => createLink(sql, owner, ip, { url, alias }, HOST)

before(async () => {
  await sql`drop table if exists links, sessions, login_attempts, users`
  await sql.unsafe(readFileSync('schema.sql', 'utf8'))
})
after(() => sql.end())

test('shortens and resolves', async () => {
  const code = await make('example.com/page')
  assert.match(code, /^[a-z0-9]{6}$/)
  assert.equal(await findUrl(sql, code.toUpperCase()), 'https://example.com/page')
})

test('rejects unsafe URLs and bad aliases', async () => {
  for (const url of ['', 'javascript:alert(1)', 'ftp://example.com', 'http://localhost', 'https://u:p@example.com', `https://${HOST}/x`])
    await assert.rejects(make(url), url)
  for (const alias of ['ab', 'has space', 'a/b', 'dashboard'])
    await assert.rejects(make('example.com', alias), alias)
})

test('aliases are unique regardless of case', async () => {
  await make('example.com', 'Promo')
  await assert.rejects(make('example.org', 'promo'), /taken/)
})

test('edits destination and alias; the old alias stays reserved', async () => {
  await make('example.com', 'first')
  await updateLink(sql, 'a', '1', 'first', { url: 'example.org', alias: 'first' }, HOST)
  assert.equal(await findUrl(sql, 'first'), 'https://example.org/')
  await updateLink(sql, 'a', '1', 'first', { url: 'example.org', alias: 'second' }, HOST)
  assert.equal(await findUrl(sql, 'first'), null)
  assert.equal(await findUrl(sql, 'second'), 'https://example.org/')
  await assert.rejects(make('example.net', 'first'), /taken/)
})

test('a rename to a taken alias changes nothing', async () => {
  await make('example.com', 'keep')
  await make('example.com', 'busy')
  await assert.rejects(updateLink(sql, 'a', '1', 'keep', { url: 'example.org', alias: 'busy' }, HOST), /taken/)
  assert.equal(await findUrl(sql, 'keep'), 'https://example.com/')
})

test("one visitor cannot see, edit or delete another's links", async () => {
  await make('example.com', 'mine', 'owner1')
  await assert.rejects(updateLink(sql, 'other', '1', 'mine', { url: 'evil.com', alias: 'mine' }, HOST))
  await assert.rejects(updateLink(sql, 'other', '1', 'mine', { url: 'evil.com', alias: 'stolen' }, HOST))
  await deleteLink(sql, 'other', 'mine')
  assert.equal(await findUrl(sql, 'mine'), 'https://example.com/')
  assert.deepEqual(await listLinks(sql, 'other'), [])
})

test('deleting stops the link', async () => {
  await make('example.com', 'gone', 'd')
  await deleteLink(sql, 'd', 'gone')
  assert.equal(await findUrl(sql, 'gone'), null)
  assert.deepEqual(await listLinks(sql, 'd'), [])
  await assert.rejects(make('example.com', 'gone'), /taken/)
})

test('limits how fast one address can create links', async () => {
  for (let i = 0; i < 30; i++) await make('example.com', '', 'r', '9')
  await assert.rejects(make('example.com', '', 'fresh-cookie', '9'), /Too many/)
})
