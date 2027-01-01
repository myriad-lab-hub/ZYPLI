import { readFileSync } from 'node:fs'
import postgres from 'postgres'
import { addUser, listUsers, removeUser, resetPassword } from '../lib/auth.ts'
import { databaseUrl } from '../lib/url.ts'
import { UserError } from '../lib/validate.ts'

const USAGE = `Usage:
  npm run user add <name>      create a user and print their password
  npm run user reset <name>    new password, and sign them out everywhere
  npm run user remove <name>   remove a user (their short links keep working)
  npm run user list`

const [command, name] = process.argv.slice(2)
if (!['add', 'reset', 'remove', 'list'].includes(command) || (command !== 'list' && !name)) {
  console.error(USAGE)
  process.exit(1)
}

const sql = postgres(databaseUrl(), { prepare: false, onnotice: () => {} })
try {
  // Creates any missing tables, so there is no separate setup step.
  await sql.unsafe(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))

  if (command === 'list') {
    console.log((await listUsers(sql)).join('\n') || 'No users yet.')
  } else if (command === 'remove') {
    console.log(`Removed ${await removeUser(sql, name)}. Their short links still work.`)
  } else {
    const { username, password } = await (command === 'add' ? addUser : resetPassword)(sql, name)
    console.log(`Username: ${username}\nPassword: ${password}\n\nSend it to them privately. It is not shown again.`)
  }
} catch (error) {
  if (!(error instanceof UserError)) throw error
  console.error(error.message)
  process.exitCode = 1
} finally {
  await sql.end()
}
