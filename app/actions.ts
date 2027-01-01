'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { signOut } from '@/lib/auth'
import { db } from '@/lib/db'
import * as links from '@/lib/links'
import { COOKIE, currentUser, requestInfo } from '@/lib/session'
import { UserError } from '@/lib/validate'

export type Result = { ok: true; code: string } | { ok: false; error: string; signedOut?: true }

type Context = { owner: string; ip: string; host: string }

// Every action is a public endpoint, so each one checks the session itself.
async function run(work: (context: Context) => Promise<string>): Promise<Result> {
  try {
    const user = await currentUser()
    // Returned rather than redirected, so the page can tell this apart from a network failure.
    if (!user) return { ok: false, error: 'Please sign in again.', signedOut: true }
    const code = await work({ owner: String(user.id), ...(await requestInfo()) })
    revalidatePath('/')
    return { ok: true, code }
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message }
    console.error(error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}

export async function create(input: { url: string; alias: string }) {
  return run(({ owner, ip, host }) => links.createLink(db(), owner, ip, input, host))
}

export async function update(code: string, input: { url: string; alias: string }) {
  return run(({ owner, ip, host }) => links.updateLink(db(), owner, ip, code, input, host))
}

export async function remove(code: string) {
  return run(async ({ owner }) => {
    await links.deleteLink(db(), owner, code)
    return code
  })
}

export async function logout() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await signOut(db(), token)
  jar.delete(COOKIE)
  redirect('/login')
}
